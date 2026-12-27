import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './header';
import { SideMenu } from './side-menu';

// Surrounds every page after login.
@Component({
  selector: 'app-frame',
  imports: [Header, RouterOutlet, SideMenu],
  template: `
    <app-side-menu />
    <div class="content">
      <app-header />
      <main>
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      height: 100dvh;
    }

    .content {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
      padding: 28px;
      overflow: auto;
    }

    main {
      flex: 1;
      margin-top: 32px;
    }
  `,
})
export class Frame {}
