import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Session } from './session';

// Every API call passes through here. A 401 for someone who was logged in means that the session ended.
// A wrong password is also a 401, but then nobody is logged in yet.
// A 403 means that this person is no longer an Admin, so the app asks again who is logged in.
export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(Session);
  const router = inject(Router);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && session.user()) {
        session.clear();
        router.navigateByUrl('/login');
      }
      if (error instanceof HttpErrorResponse && error.status === 403) {
        session.load();
      }
      return throwError(() => error);
    }),
  );
};
