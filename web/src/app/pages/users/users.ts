import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LiveConnection } from '../../core/live-connection';
import { Session, User } from '../../core/session';
import { UsersApi, whyRefused } from '../../core/users-api';
import { Icon } from '../../layout/icon';
import { Modal } from '../../layout/modal';
import { UserForm } from './user-form';

@Component({
  selector: 'app-users',
  imports: [Icon, Modal, UserForm],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users {
  private readonly api = inject(UsersApi);
  protected readonly session = inject(Session);

  // null until the list is loaded for the first time
  protected readonly users = signal<User[] | null>(null);
  protected readonly loadFailed = signal(false);
  protected readonly search = signal('');

  // Which pop-up is open: "new" for Add user, or the user to edit
  protected readonly editing = signal<User | 'new' | null>(null);
  protected readonly removing = signal<User | null>(null);
  protected readonly waiting = signal(false);
  protected readonly removeFailure = signal('');

  protected readonly visible = computed(() => {
    const search = this.search().trim().toLowerCase();
    return (this.users() ?? []).filter((user) =>
      [user.userName, user.firstName, user.lastName].some((text) =>
        text.toLowerCase().includes(search),
      ),
    );
  });

  private readonly question = viewChild(Modal);
  private readonly searchField = viewChild.required<ElementRef<HTMLInputElement>>('text');

  constructor() {
    this.load();
    // "Success" means that an account was changed, perhaps by another admin. With an old list,
    // the Edit form would start with old values and save them again.
    inject(LiveConnection)
      .systemMessages.pipe(takeUntilDestroyed())
      .subscribe((message) => {
        if (message.kind === 'Success') {
          this.load();
        }
      });
  }

  protected async load() {
    try {
      this.users.set(await this.api.getAll());
      this.loadFailed.set(false);
    } catch {
      this.loadFailed.set(true);
    }
  }

  protected askToRemove(user: User) {
    this.removeFailure.set('');
    this.removing.set(user);
  }

  protected async remove(user: User) {
    if (this.waiting()) {
      return;
    }
    this.waiting.set(true);
    try {
      await this.api.remove(user.id);
      this.question()?.close();
      // The button that had the focus disappears together with its row.
      this.searchField().nativeElement.focus();
    } catch (error) {
      this.removeFailure.set(whyRefused(error) ?? 'Removing failed. Try again in a moment.');
    } finally {
      this.waiting.set(false);
    }
  }
}
