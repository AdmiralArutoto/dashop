import { Component, computed, effect, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Session } from '../core/session';
import { Icon } from './icon';
import { MessageBoard } from './message-board';
import { SETTINGS_PAGES } from './settings-pages';
import { TitleBar } from './title-bar';

// Surrounds every settings page: the title and the menu on the left. Both depend on the role.
@Component({
  selector: 'app-settings',
  imports: [Icon, MessageBoard, RouterLink, RouterLinkActive, RouterOutlet, TitleBar],
  template: `
    <app-title-bar [heading]="heading()" [page]="openPage()?.name ?? ''" />
    <div class="columns">
      <nav [attr.aria-label]="heading()">
        @for (page of pages(); track page.path) {
          <a [routerLink]="page.path" routerLinkActive="active" ariaCurrentWhenActive="page">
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
export class Settings {
  private readonly session = inject(Session);
  private readonly router = inject(Router);

  protected readonly heading = computed(() =>
    this.session.isAdmin() ? 'Admin settings' : 'Settings',
  );
  protected readonly pages = computed(() =>
    SETTINGS_PAGES.filter((page) => page.forUsers || this.session.isAdmin()),
  );
  // The page that belongs to the address. Runs again after every navigation.
  protected readonly openPage = computed(() => {
    const url = this.router.lastSuccessfulNavigation()?.finalUrl?.toString();
    // Without what can follow the path, such as "?a=1" or "#top"
    const path = url?.split(/[?#;]/)[0];
    return SETTINGS_PAGES.find((page) => path === '/settings/' + page.path);
  });

  constructor() {
    // The role can change while a page is open. Then a page that is only for admins has to be left.
    effect(() => {
      const page = this.openPage();
      if (this.session.user() && page && !this.pages().includes(page)) {
        this.router.navigateByUrl('/settings');
      }
    });
  }
}
