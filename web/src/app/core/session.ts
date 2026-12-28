import { HttpClient } from '@angular/common/http';
import { Service, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface User {
  id: string;
  userName: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'Admin' | 'User';
}

// Who is logged in. The login token itself is in a cookie that scripts can't read.
@Service()
export class Session {
  private readonly http = inject(HttpClient);
  private readonly currentUser = signal<User | null>(null);

  readonly user = this.currentUser.asReadonly();
  readonly isAdmin = computed(() => this.user()?.role === 'Admin');

  // Asks the API who is logged in. Runs when the app starts, which is how a reload keeps the session,
  // when the live connection is lost, and when an account was changed.
  async load() {
    const wasLoggedIn = this.user() !== null;
    try {
      const user = await firstValueFrom(this.http.get<User>('/api/auth/me'));
      // Someone who logged out during this call must not be logged in again.
      const loggedOut = wasLoggedIn && !this.user();
      if (!loggedOut) {
        this.currentUser.set(user);
      }
    } catch {
      // If the session ended, the interceptor opens the Login page. If the API is away, nothing changes.
    }
  }

  async logIn(email: string, password: string) {
    const user = this.http.post<User>('/api/auth/login', { email, password });
    this.currentUser.set(await firstValueFrom(user));
  }

  async logOut() {
    await firstValueFrom(this.http.post('/api/auth/logout', null));
    this.clear();
  }

  clear() {
    this.currentUser.set(null);
  }
}
