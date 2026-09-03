import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    title: 'Dashboard | Rewards Admin',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'members',
    title: 'Members | Rewards Admin',
    loadComponent: () => import('./features/placeholder/placeholder').then((m) => m.Placeholder),
    data: { featureName: 'Members' },
  },
  {
    path: 'rewards',
    title: 'Rewards | Rewards Admin',
    loadComponent: () => import('./features/placeholder/placeholder').then((m) => m.Placeholder),
    data: { featureName: 'Rewards' },
  },
  {
    path: 'redemptions',
    title: 'Redemptions | Rewards Admin',
    loadComponent: () => import('./features/placeholder/placeholder').then((m) => m.Placeholder),
    data: { featureName: 'Redemptions' },
  },
  { path: '**', redirectTo: 'dashboard' },
];
