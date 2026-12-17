import { Routes } from '@angular/router';

import { anonymousGuard, authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in',
    canActivate: [anonymousGuard],
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./features/shell/shell').then((m) => m.Shell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Overview',
        loadComponent: () => import('./features/overview/overview').then((m) => m.Overview),
      },
      {
        path: 'at-risk',
        title: 'At-risk members',
        loadComponent: () => import('./features/at-risk/at-risk').then((m) => m.AtRisk),
      },
      {
        path: 'members',
        title: 'Members',
        loadComponent: () => import('./features/members/members-list').then((m) => m.MembersList),
      },
      {
        path: 'members/:id',
        title: 'Member',
        loadComponent: () => import('./features/members/member-detail').then((m) => m.MemberDetail),
      },
      {
        path: 'points',
        title: 'Points',
        loadComponent: () => import('./features/points/points').then((m) => m.Points),
      },
      {
        path: 'rewards',
        title: 'Rewards',
        loadComponent: () => import('./features/rewards/rewards').then((m) => m.Rewards),
      },
      {
        path: 'offers',
        title: 'Offers',
        loadComponent: () => import('./features/coming-soon/coming-soon').then((m) => m.ComingSoon),
      },
      {
        path: 'settings',
        title: 'Settings',
        loadComponent: () => import('./features/coming-soon/coming-soon').then((m) => m.ComingSoon),
      },
      { path: 'dashboard', redirectTo: '' },
      { path: 'desk', redirectTo: 'rewards' },
      { path: 'programs', redirectTo: 'points' },
      { path: 'rules', redirectTo: 'points' },
      { path: 'organisation', redirectTo: 'settings' },
      { path: 'activity', redirectTo: 'members' },
    ],
  },
  { path: '**', redirectTo: '' },
];
