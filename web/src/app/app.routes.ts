import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { requireAdmin, requireLogin, requireVisitor } from './core/guards';
import { Session } from './core/session';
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
        path: 'settings',
        loadComponent: () => import('./layout/settings').then((m) => m.Settings),
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: () => (inject(Session).isAdmin() ? 'users' : 'preferences'),
          },
          ...SETTINGS_PAGES.map(({ path, name, forUsers, load }) => ({
            path,
            title: `${name} - DASHOP`,
            canActivate: forUsers ? [] : [requireAdmin],
            loadComponent: load ?? (() => import('./layout/empty-card').then((m) => m.EmptyCard)),
          })),
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
