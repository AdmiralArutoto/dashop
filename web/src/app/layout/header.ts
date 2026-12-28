import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Board } from '../core/board';
import { Session } from '../core/session';
import { Icon } from './icon';

@Component({
  selector: 'app-header',
  imports: [Icon],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  private readonly router = inject(Router);
  protected readonly session = inject(Session);
  protected readonly board = inject(Board);
  protected readonly logOutFailed = signal(false);

  protected toggleBoard() {
    this.board.visible.update((visible) => !visible);
  }

  protected async logOut() {
    this.logOutFailed.set(false);
    try {
      await this.session.logOut();
      await this.router.navigateByUrl('/login');
    } catch {
      this.logOutFailed.set(true);
    }
  }
}
