import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { getToken } from './session';

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  const auth = inject(AuthService);

  if (getToken() || auth.isLoggedIn()) {
    return true;
  }
  return router.createUrlTree(['/login']);
};

export const managerGuard: CanActivateFn = () => {
  const router = inject(Router);
  const auth = inject(AuthService);

  if (!getToken() && !auth.isLoggedIn()) {
    return router.createUrlTree(['/login']);
  }
  if (auth.meta() && !auth.isManager()) {
    return router.createUrlTree(['/app/home']);
  }
  return true;
};

export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  if (getToken()) {
    return router.createUrlTree(['/app/home']);
  }
  return true;
};
