import { Routes } from '@angular/router';
import { requireAdmin, requireLogin, requireVisitor } from './core/guards';
import { SETTINGS_PAGES } from './layout/settings-pages';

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
        path: 'home',
        title: 'Home - DASHOP',
        data: { name: 'Home' },
        loadComponent: () => import('./pages/empty/empty-page').then((m) => m.EmptyPage),
      },
      {
        path: 'checks',
        title: 'Checks - DASHOP',
        data: { name: 'Checks' },
        loadComponent: () => import('./pages/empty/empty-page').then((m) => m.EmptyPage),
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
          // All other settings pages are empty. Angular takes the first route that fits,
          // so to build one of them, add its own route above.
          ...SETTINGS_PAGES.map(({ path, name }) => ({
            path,
            title: `${name} - DASHOP`,
            loadComponent: () => import('./layout/empty-card').then((m) => m.EmptyCard),
          })),
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
