import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { SessionService } from '../core/session.service';
import { AuthService } from '../core/auth.service';
import { ConfigService } from '../core/config.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
  @if (isHome) {
    <div class="al-topbar"><div class="al-container">
      <span>Regulated by the Insurance Regulatory Authority of Uganda</span>
      <span class="al-push">Need help? <a href="tel:+256392177281">+256 39 2177281</a></span>
      <span>WhatsApp <a href="https://wa.me/256759478181" target="_blank" rel="noopener">+256 759 478 181</a></span>
    </div></div>
  }
  <header class="al-header"><div class="al-container al-header-in">
    <a routerLink="/" aria-label="Home"><img class="al-logo" src="assets/alliance-logo.png" [alt]="cfg.cfg.BrandName || 'Alliance Africa General Insurance'"></a>
    <nav class="al-nav">
      <a routerLink="/mtp" routerLinkActive="is-active">Motor Third Party</a>
      @if (showUser) {
        <a routerLink="/records" class="al-btn al-btn-outline al-btn-sm">My policies</a>
        <span class="al-user"><span class="al-avatar">{{ initials }}</span><span class="nm">{{ userLabel }}</span></span>
        <button class="al-btn al-btn-ghost al-btn-sm" (click)="auth.logout()">Sign out</button>
      } @else {
        <a routerLink="/login" class="al-btn al-btn-outline al-btn-sm">Sign in</a>
      }
    </nav>
  </div></header>`,
})
export class HeaderComponent {
  constructor(public s: SessionService, public auth: AuthService, public cfg: ConfigService, public router: Router) {}

  get isHome() { return ['/','/mtp'].includes(this.router.url.split(/[?#]/)[0]); }
  /** Signed-in user shown only for a real login — never for the guest login. */
  get showUser(): boolean { return this.s.hasToken && !this.s.isGuestLogin && !!this.userLabel; }

  /** "Name(mobileno)" when the login id is a mobile number, otherwise the login id. */
  get userLabel(): string {
    const id = String(this.s.ctx.loginId ?? '').trim();
    if (!id || id.toLowerCase() === 'guest_africauganda') return '';
    const r = this.s.user?.Result ?? {};
    const rc = this.s.getJson('riskContact');
    const name = String(r.UserName ?? r.Username ?? r.CustomerName ?? rc?.name ?? '').trim();
    return /^\+?\d{7,15}$/.test(id) && name ? `${name}(${id})` : id;
  }
  get initials(): string {
    const l = this.userLabel; const base = l.includes('(') ? l.slice(0, l.indexOf('(')) : l;
    const p = base.trim().split(/\s+/).filter(Boolean);
    return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase() || '•';
  }
}
