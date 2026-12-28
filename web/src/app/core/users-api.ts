import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { User } from './session';

export type UserFields = Omit<User, 'id'>;

@Service()
export class UsersApi {
  private readonly http = inject(HttpClient);

  getAll() {
    return firstValueFrom(this.http.get<User[]>('/api/users'));
  }

  add(user: UserFields & { password: string }) {
    return firstValueFrom(this.http.post<User>('/api/users', user));
  }

  update(id: string, user: UserFields) {
    return firstValueFrom(this.http.put<User>(`/api/users/${id}`, user));
  }

  remove(id: string) {
    return firstValueFrom(this.http.delete<void>(`/api/users/${id}`));
  }
}

// The API explains why it refuses a change, such as "This user no longer exists".
export function whyRefused(error: unknown): string | null {
  const refused = error instanceof HttpErrorResponse && [404, 409].includes(error.status);
  return refused ? error.error.detail : null;
}
