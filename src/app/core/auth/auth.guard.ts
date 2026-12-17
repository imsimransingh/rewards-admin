import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionService } from './session.service';

/** Shell routes require a signed-in staff user; otherwise go to the sign-in page. */
export const authGuard: CanActivateFn = (_route, state) => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (session.isSignedIn()) {
    return true;
  }
  return router.createUrlTree(['/login'], { queryParams: { next: state.url } });
};

/** The sign-in page bounces already signed-in users to the dashboard. */
export const anonymousGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  return session.isSignedIn() ? router.createUrlTree(['/']) : true;
};
