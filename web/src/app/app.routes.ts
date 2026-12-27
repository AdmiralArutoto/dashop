import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { requireAdmin, requireLogin, requireVisitor } from './core/guards';
import { Session } from './core/session';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Log in - DASHOP',
    canActivate: [requireVisitor],
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [requireLogin],
    loadComponent: () => import('./layout/frame').then((m) => m.Frame),
    children: [
      {
        path: '',
        pathMatch: 'full',
        // Until the Stations page is built (task 11), an Admin starts on Notifications.
        redirectTo: () => (inject(Session).isAdmin() ? '/admin/notifications' : '/stations'),
      },
      {
        path: 'stations',
        title: 'Stations - DASHOP',
        loadComponent: () => import('./pages/stations/stations').then((m) => m.Stations),
      },
      {
        path: 'admin',
        canActivate: [requireAdmin],
        loadComponent: () => import('./layout/admin-settings').then((m) => m.AdminSettings),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'notifications' },
          {
            path: 'notifications',
            title: 'Notifications - DASHOP',
            loadComponent: () =>
              import('./pages/notifications/notifications').then((m) => m.Notifications),
          },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
