import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export type Severity = 'Info' | 'Warning' | 'Critical';

export interface Notification {
  id: string;
  title: string;
  body: string;
  severity: Severity;
  createdAt: string;
  sentBy: string;
}

@Service()
export class NotificationsApi {
  private readonly http = inject(HttpClient);

  send(notification: Pick<Notification, 'title' | 'body' | 'severity'>) {
    return firstValueFrom(this.http.post<Notification>('/api/notifications', notification));
  }

  // The last 20, newest first.
  getLatest() {
    return firstValueFrom(this.http.get<Notification[]>('/api/notifications'));
  }
}
