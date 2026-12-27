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

  // Runs once, when the app starts. This is how a reload keeps the session.
  async load() {
    try {
      this.currentUser.set(await firstValueFrom(this.http.get<User>('/api/auth/me')));
    } catch {
      // Not logged in, or the API is away. Both lead to the Login page.
      this.clear();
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
