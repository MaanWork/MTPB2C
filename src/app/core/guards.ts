import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from './session.service';

/** Needs any token (guest or member). */
export const tokenGuard: CanActivateFn = () => {
  const s = inject(SessionService);
  return s.hasToken ? true : inject(Router).createUrlTree(['/']);
};
/** Needs a mobile-verified member. */
export const memberGuard: CanActivateFn = () => {
  const s = inject(SessionService);
  return s.isMember ? true : inject(Router).createUrlTree(['/login']);
};
/** Needs a saved quote (QuoteNo) to continue past the premium page. */
export const quoteGuard: CanActivateFn = () => {
  const s = inject(SessionService);
  if (!s.hasToken) return inject(Router).createUrlTree(['/']);
  return s.quoteNo ? true : inject(Router).createUrlTree(['/quote/risk']);
};
