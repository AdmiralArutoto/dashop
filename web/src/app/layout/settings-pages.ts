import { Type } from '@angular/core';

export interface SettingsPage {
  path: string;
  name: string;
  icon: string;
  // Both roles may open the page. Without this, it is only for admins.
  forUsers?: boolean;
  // Loads the page. Without this, the page is empty.
  load?: () => Promise<Type<unknown>>;
}

// The pages of the settings, in the order of the menu. The menu and the routes both come from this list.
export const SETTINGS_PAGES: SettingsPage[] = [
  { path: 'preferences', name: 'Preferences', icon: 'gear', forUsers: true },
  {
    path: 'users',
    name: 'Users',
    icon: 'users',
    load: () => import('../pages/users/users').then((m) => m.Users),
  },
  {
    path: 'notifications',
    name: 'Notifications',
    icon: 'message',
    load: () => import('../pages/notifications/notifications').then((m) => m.Notifications),
  },
  { path: 'roles', name: 'Roles', icon: 'shield' },
  { path: 'maintenance', name: 'Maintenance', icon: 'maintenance' },
  { path: 'forescout', name: 'ForeScout', icon: 'forescout' },
  { path: 'policies', name: 'Policies - ForeScout', icon: 'policies' },
  { path: 'segments', name: 'Segments', icon: 'segments' },
  { path: 'keycloak', name: 'Keycloak', icon: 'keycloak' },
  { path: 'cache', name: 'Cache', icon: 'cache' },
  { path: 'logs', name: 'Logs', icon: 'logs', forUsers: true },
];
