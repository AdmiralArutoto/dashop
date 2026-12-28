import { Routes } from '@angular/router';
import { requireAdmin, requireLogin, requireVisitor } from './core/guards';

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
      { path: '', pathMatch: 'full', redirectTo: 'stations' },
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
          { path: '', pathMatch: 'full', redirectTo: 'users' },
          {
            path: 'users',
            title: 'Users - DASHOP',
            loadComponent: () => import('./pages/users/users').then((m) => m.Users),
          },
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
