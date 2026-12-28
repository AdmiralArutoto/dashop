import { Service, inject } from '@angular/core';
import { HubConnection, HubConnectionBuilder } from '@microsoft/signalr';
import { Subject } from 'rxjs';
import { Notification } from './notifications-api';
import { Session } from './session';

// Something that the system did. The message board shows it.
export interface SystemMessage {
  id: string;
  kind: 'Released' | 'Success' | 'Error';
  text: string;
  createdAt: string;
}

// How long to wait after the first and the second failure. After that, it is always 10 seconds.
const RETRY_DELAYS = [2_000, 5_000];

// The connection on which the API can send to this page at any time. There is one per open page.
@Service()
export class LiveConnection {
  private readonly session = inject(Session);
  private connection: HubConnection | null = null;

  // Streams and not signals. A signal holds only its last value, so if two messages
  // arrive together, the first one would never show.
  readonly notifications = new Subject<Notification>();
  readonly systemMessages = new Subject<SystemMessage>();
  readonly connected = new Subject<void>();

  start() {
    const connection = new HubConnectionBuilder().withUrl('/hubs/messages').build();
    connection.on('Notification', (notification: Notification) =>
      this.notifications.next(notification),
    );
    connection.on('SystemMessage', (message: SystemMessage) => this.systemMessages.next(message));
    // Runs whenever the connection is lost, and also after stop().
    connection.onclose(() => this.keepTrying(connection));

    this.connection = connection;
    this.keepTrying(connection);
  }

  stop() {
    const connection = this.connection;
    this.connection = null;
    connection?.stop();
  }

  // Tries until it is connected, or until stop() was called.
  private async keepTrying(connection: HubConnection) {
    for (let failures = 0; connection === this.connection; failures++) {
      try {
        await connection.start();
        this.connected.next();
        return;
      } catch {
        // Finds out why. If the session ended, this leads to the Login page. If the API is away, we go on.
        await this.session.load();
        await new Promise((done) => setTimeout(done, RETRY_DELAYS[failures] ?? 10_000));
      }
    }
  }
}
