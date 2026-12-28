import { Component, effect, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Session } from '../core/session';
import { Icon } from './icon';
import { MessageBoard } from './message-board';
import { SETTINGS_PAGES } from './settings-pages';
import { TitleBar } from './title-bar';

// Surrounds every page of Admin settings: the title and the menu on the left.
@Component({
  selector: 'app-admin-settings',
  imports: [Icon, MessageBoard, RouterLink, RouterLinkActive, RouterOutlet, TitleBar],
  template: `
    <app-title-bar heading="Admin settings" [page]="openPage()" />
    <div class="columns">
      <nav aria-label="Admin settings">
        @for (page of pages; track page.path) {
          <a
            [routerLink]="page.path"
            routerLinkActive="active"
            ariaCurrentWhenActive="page"
            (isActiveChange)="$event && openPage.set(page.name)"
          >
            <app-icon [name]="page.icon" />{{ page.name }}
          </a>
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

    a {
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
  protected readonly pages = SETTINGS_PAGES;
  // The name of the open page, for the breadcrumb. Each link of the menu reports when it becomes active.
  protected readonly openPage = signal('');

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
