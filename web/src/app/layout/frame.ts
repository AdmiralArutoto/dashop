import { Component, DestroyRef, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LiveConnection } from '../core/live-connection';
import { Header } from './header';
import { PopUps } from './pop-ups';
import { SideMenu } from './side-menu';

// Surrounds every page after login.
@Component({
  selector: 'app-frame',
  imports: [Header, PopUps, RouterOutlet, SideMenu],
  template: `
    <app-side-menu />
    <div class="content">
      <app-header />
      <main>
        <router-outlet />
      </main>
    </div>
    <app-pop-ups />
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
export class Frame {
  // The frame is on screen exactly as long as someone is logged in, and so is the live connection.
  constructor() {
    const liveConnection = inject(LiveConnection);
    liveConnection.start();
    inject(DestroyRef).onDestroy(() => liveConnection.stop());
  }
}
