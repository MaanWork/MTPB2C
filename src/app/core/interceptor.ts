import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, throwError } from 'rxjs';
import { UiService } from './ui.service';
import { SessionService } from './session.service';

export const httpInterceptor: HttpInterceptorFn = (req, next) => {
  const ui = inject(UiService);
  const router = inject(Router);
  const session = inject(SessionService);
  ui.begin();
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if ([401, 403].includes(err.status)) {
        session.clear();
        ui.warn('Session expired', 'Please start again.');
        router.navigate(['/']);
      } else if (err.status === 0) {
        ui.error('Network error', 'Could not reach the server. Check your connection and try again.');
      } else if (err.status >= 500) {
        ui.error('Server error', 'Something went wrong on our side. Please try again.');
      } else if (err.status === 400) {
        ui.error('Request rejected', 'The server could not process this request.');
      }
      return throwError(() => err);
    }),
    finalize(() => ui.end()),
  );
};
