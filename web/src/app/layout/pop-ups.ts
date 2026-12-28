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
        <span class="tile"><app-icon [name]="icons[popUp.severity]" [size]="22" /></span>
        <div class="text">
          <span class="label">{{ popUp.severity }}</span>
          <h2 dir="auto">{{ popUp.title }}</h2>
          <p dir="auto">{{ popUp.body }}</p>
        </div>
        <button type="button" aria-label="Close" (click)="close(popUp)">
          <app-icon name="close" />
        </button>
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
      width: 448px;
      max-height: 100dvh;
      padding: 28px;
      /* Not sideways, because a new pop-up slides in from there. */
      overflow: hidden auto;
      pointer-events: none;
    }

    article {
      display: flex;
      flex: none;
      align-items: flex-start;
      gap: 12px;
      padding: 14px;
      border-radius: var(--radius-card);
      background: var(--color-pop-up);
      color: var(--color-surface);
      box-shadow: var(--shadow-pop-up);
      /* Blurs what shines through, so that the text stays easy to read. */
      backdrop-filter: blur(16px);
      overflow-wrap: anywhere;
      pointer-events: auto;
      animation: slide-in 0.3s ease-out;
    }

    @keyframes slide-in {
      from {
        opacity: 0;
        transform: translateX(60px);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      article {
        animation: none;
      }
    }

    .tile {
      display: grid;
      flex: none;
      place-items: center;
      width: 42px;
      height: 42px;
      border-radius: var(--radius-tile);
      background: var(--color-pop-up-tile);
      color: var(--severity-on-dark);
    }

    .text {
      flex: 1;
      min-width: 0;
    }

    .label {
      display: block;
      color: var(--severity-on-dark);
      font: var(--font-pop-up-label);
    }

    h2 {
      font: var(--font-pop-up-title);
    }

    p {
      margin-top: 2px;
      white-space: pre-line;
    }

    button {
      display: grid;
      flex: none;
      margin: -4px -4px 0 0;
      padding: 5px;
      border-radius: var(--radius-input);
      outline-color: currentColor;
    }

    button:hover {
      background: var(--color-pop-up-hover);
    }
  `,
  // A screen reader reads each new pop-up without moving there.
  host: { role: 'region', 'aria-label': 'New notifications', 'aria-live': 'polite' },
})
export class PopUps {
  protected readonly popUps = signal<Notification[]>([]);
  protected readonly icons = {
    Info: 'info',
    Warning: 'alert-triangle',
    Critical: 'alert-octagon',
  };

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
