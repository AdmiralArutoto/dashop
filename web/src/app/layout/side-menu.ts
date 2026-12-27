import { NgOptimizedImage } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Session } from '../core/session';
import { Icon } from './icon';

@Component({
  selector: 'app-side-menu',
  imports: [Icon, NgOptimizedImage, RouterLink, RouterLinkActive],
  template: `
    <nav aria-label="Main menu">
      <img ngSrc="/art/logo-color.svg" width="46" height="43" alt="DASHOP" priority />
      <button type="button" disabled aria-label="Home"><app-icon name="home" /></button>
      <a
        routerLink="/stations"
        routerLinkActive="active"
        ariaCurrentWhenActive="page"
        aria-label="Stations"
      >
        <app-icon name="laptop" />
      </a>
      <button type="button" disabled aria-label="Checks"><app-icon name="check-circle" /></button>
      @if (session.isAdmin()) {
        <a
          routerLink="/admin"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
          aria-label="Admin settings"
        >
          <app-icon name="gear" />
        </a>
      }
    </nav>
  `,
  styles: `
    :host {
      flex: none;
      width: var(--sidebar-width);
      padding-top: 19px;
      background: var(--color-surface);
      box-shadow: var(--shadow-card);
    }

    nav {
      display: grid;
      justify-items: center;
      gap: 8px;
    }

    img {
      margin-bottom: 18px;
    }

    a,
    button {
      display: grid;
      place-items: center;
      width: 42px;
      height: 42px;
      padding: 0;
      border-radius: var(--radius-tile);
      color: inherit;
    }

    .active {
      background: var(--gradient-primary);
      color: var(--color-surface);
    }
  `,
})
export class SideMenu {
  protected readonly session = inject(Session);
}
