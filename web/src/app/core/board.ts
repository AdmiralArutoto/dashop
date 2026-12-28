import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { LiveConnection, SystemMessage } from './live-connection';

// What the message board shows. It is a service, so the messages stay when the page changes.
@Service()
export class Board {
  private readonly http = inject(HttpClient);

  readonly visible = signal(true);
  // null until they are loaded for the first time
  readonly messages = signal<SystemMessage[] | null>(null);
  readonly loadFailed = signal(false);

  constructor() {
    const liveConnection = inject(LiveConnection);

    // After every connect and not only the first one, because messages can be missed in between.
    liveConnection.connected.subscribe(() => this.load());

    liveConnection.systemMessages.subscribe((message) => {
      this.add([message]);
      // A new message means that Redis works again, so the older ones can be loaded too.
      if (this.loadFailed()) {
        this.load();
      }
    });
  }

  private async load() {
    try {
      this.add(await firstValueFrom(this.http.get<SystemMessage[]>('/api/system-messages')));
      this.loadFailed.set(false);
    } catch {
      this.loadFailed.set(true);
    }
  }

  // Each message once, the newest first, and at most 20. A message can come twice:
  // in the loaded list, and over the live connection while the list is loading.
  private add(messages: SystemMessage[]) {
    this.messages.update((old) => {
      const byId = new Map([...(old ?? []), ...messages].map((message) => [message.id, message]));
      return [...byId.values()]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, 20);
    });
  }
}
