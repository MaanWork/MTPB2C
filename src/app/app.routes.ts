import { Routes } from '@angular/router';
import { memberGuard, quoteGuard, tokenGuard } from './core/guards';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/company-home.component').then(m => m.CompanyHomeComponent) },
  { path: 'mtp', loadComponent: () => import('./pages/landing.component').then(m => m.LandingComponent) },
  { path: 'login', loadComponent: () => import('./pages/login.component').then(m => m.LoginComponent) },
  { path: 'records', canActivate: [memberGuard], loadComponent: () => import('./pages/records.component').then(m => m.RecordsComponent) },
  {
    path: 'quote',
    children: [
      { path: '', redirectTo: 'risk', pathMatch: 'full' },
      { path: 'risk', canActivate: [tokenGuard], loadComponent: () => import('./pages/risk.component').then(m => m.RiskComponent) },
      { path: 'payment', canActivate: [quoteGuard], loadComponent: () => import('./pages/payment.component').then(m => m.PaymentComponent) },
      { path: 'policy', loadComponent: () => import('./pages/policy.component').then(m => m.PolicyComponent) },
    ],
  },
  { path: '**', redirectTo: '' },
];
