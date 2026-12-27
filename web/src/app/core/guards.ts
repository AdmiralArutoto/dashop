import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Session } from './session';

// Guards decide which page opens. They are not the protection: the API checks every call itself.

export const requireLogin: CanActivateFn = () =>
  inject(Session).user() ? true : inject(Router).parseUrl('/login');

export const requireAdmin: CanActivateFn = () =>
  inject(Session).isAdmin() ? true : inject(Router).parseUrl('/stations');

// Someone who is logged in doesn't need the Login page.
export const requireVisitor: CanActivateFn = () =>
  inject(Session).user() ? inject(Router).parseUrl('/') : true;
