import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LiveConnection } from '../core/live-connection';
import { Notification } from '../core/notifications-api';
import { Icon } from './icon';

// In milliseconds. A Critical pop-up stays until someone closes it.
const CLOSE_AFTER = { Info: 5_000, Warning: 10_000, Critical: null };

// Shows each new notification in the corner, on every page.
@Component({
  selector: 'app-pop-ups',
  imports: [Icon],
  template: `
    @for (popUp of popUps(); track popUp) {
      <article [class]="popUp.severity">
        <div class="top">
          <span class="severity" [class]="popUp.severity">{{ popUp.severity }}</span>
          <button type="button" aria-label="Close" (click)="close(popUp)">
            <app-icon name="close" />
          </button>
        </div>
        <h2 dir="auto">{{ popUp.title }}</h2>
        <p dir="auto">{{ popUp.body }}</p>
      </article>
    }
  `,
  styles: `
    /* Reversed: the newest is first in the list, and at the bottom of the pile. */
    :host {
      position: fixed;
      right: 0;
      bottom: 0;
      z-index: 1;
      display: flex;
      flex-direction: column-reverse;
      gap: 12px;
      width: 420px;
      max-height: 100dvh;
      padding: 28px;
      overflow: auto;
      pointer-events: none;
    }

    article {
      flex: none;
      padding: 14px 16px 16px;
      border-left: 4px solid var(--severity);
      border-radius: var(--radius-card);
      background: var(--color-surface);
      box-shadow: var(--shadow-navbar);
      overflow-wrap: anywhere;
      pointer-events: auto;
    }

    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }

    button {
      display: grid;
      padding: 4px;
    }

    h2 {
      font: var(--font-card-title);
    }

    p {
      margin-top: 4px;
      white-space: pre-line;
    }
  `,
  // A screen reader reads each new pop-up without moving there.
  host: { role: 'region', 'aria-label': 'New notifications', 'aria-live': 'polite' },
})
export class PopUps {
  protected readonly popUps = signal<Notification[]>([]);

  constructor() {
    inject(LiveConnection)
      .notifications.pipe(takeUntilDestroyed())
      .subscribe((notification) => this.show(notification));
  }

  private show(notification: Notification) {
    this.popUps.update((popUps) => [notification, ...popUps]);
    const time = CLOSE_AFTER[notification.severity];
    if (time) {
      setTimeout(() => this.close(notification), time);
    }
  }

  protected close(notification: Notification) {
    this.popUps.update((popUps) => popUps.filter((popUp) => popUp !== notification));
  }
}
