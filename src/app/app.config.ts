import { APP_INITIALIZER, ApplicationConfig } from '@angular/core';
import { provideRouter, withHashLocation, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { routes } from './app.routes';
import { httpInterceptor } from './core/interceptor';
import { ConfigService } from './core/config.service';

export const appConfig: ApplicationConfig = {
  providers: [
    // Hash routing, same as the existing B2C portal, so it works on any static host / IIS without rewrites.
    provideRouter(routes, withHashLocation(), withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' })),
    provideAnimations(),
    provideHttpClient(withInterceptors([httpInterceptor])),
    { provide: APP_INITIALIZER, multi: true, deps: [ConfigService], useFactory: (c: ConfigService) => () => c.load() },
  ],
};
