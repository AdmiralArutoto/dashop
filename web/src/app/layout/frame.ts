import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { LiveConnection } from '../core/live-connection';
import { Session } from '../core/session';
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
  constructor() {
    const session = inject(Session);
    const liveConnection = inject(LiveConnection);

    // The frame is on screen exactly as long as someone is logged in, and so is the live connection.
    liveConnection.start();
    inject(DestroyRef).onDestroy(() => liveConnection.stop());

    // "Success" means that an account was changed. It can be the one on this screen,
    // with a new role or name, or removed.
    liveConnection.systemMessages.pipe(takeUntilDestroyed()).subscribe((message) => {
      if (message.kind === 'Success') {
        session.load();
      }
    });
  }
}
