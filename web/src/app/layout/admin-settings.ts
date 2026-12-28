import { Component, effect, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Session } from '../core/session';
import { Icon } from './icon';
import { MessageBoard } from './message-board';
import { TitleBar } from './title-bar';

// Surrounds every page of Admin settings: the title and the menu on the left.
@Component({
  selector: 'app-admin-settings',
  imports: [Icon, MessageBoard, RouterLink, RouterLinkActive, RouterOutlet, TitleBar],
  template: `
    <app-title-bar heading="Admin settings" />
    <div class="columns">
      <nav aria-label="Admin settings">
        @for (item of items; track item.label) {
          @if (item.link) {
            <a [routerLink]="item.link" routerLinkActive="active" ariaCurrentWhenActive="page">
              <app-icon [name]="item.icon" />{{ item.label }}
            </a>
          } @else {
            <button type="button" disabled><app-icon [name]="item.icon" />{{ item.label }}</button>
          }
        }
      </nav>
      <div class="page">
        <router-outlet />
      </div>
      <app-message-board />
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
    }

    .columns {
      display: flex;
      flex: 1;
      min-height: 0;
      margin-top: 35px;
    }

    nav {
      display: grid;
      flex: none;
      align-content: start;
      gap: 10px;
      width: 260px;
      margin-right: 28px;
    }

    a,
    button {
      display: flex;
      align-items: center;
      gap: 12px;
      height: 38px;
      padding: 0 20px;
      border-radius: var(--radius-input);
      background: var(--color-surface);
      color: inherit;
      font: var(--font-button);
      letter-spacing: 0.4px;
      text-decoration: none;
    }

    .active {
      background: var(--gradient-primary);
      color: var(--color-surface);
    }

    /* In a very small window, everything scrolls sideways. */
    .page {
      flex: 1;
      min-width: 400px;
    }
  `,
})
export class AdminSettings {
  // Items without a link are in the design, but not built.
  protected readonly items: { label: string; icon: string; link?: string }[] = [
    { label: 'Preferences', icon: 'gear' },
    { label: 'Users', icon: 'users', link: '/admin/users' },
    { label: 'Notifications', icon: 'message', link: '/admin/notifications' },
    { label: 'Roles', icon: 'shield' },
    { label: 'Maintenance', icon: 'maintenance' },
    { label: 'ForeScout', icon: 'forescout' },
    { label: 'Policies - ForeScout', icon: 'policies' },
    { label: 'Segments', icon: 'segments' },
    { label: 'Keycloak', icon: 'keycloak' },
    { label: 'Cache', icon: 'cache' },
    { label: 'Logs', icon: 'logs' },
  ];

  constructor() {
    const session = inject(Session);
    const router = inject(Router);

    // Runs again whenever the session changes. Someone who is no longer an Admin has to leave.
    effect(() => {
      if (session.user() && !session.isAdmin()) {
        router.navigateByUrl('/stations');
      }
    });
  }
}
