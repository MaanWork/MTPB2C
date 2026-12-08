import { SelectComponent } from '../shared/select.component';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DigitsDirective, PlateDirective } from '../shared/input.directives';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ConfigService } from '../core/config.service';
import { UiService } from '../core/ui.service';
import { SessionService } from '../core/session.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [SelectComponent, CommonModule, FormsModule, DigitsDirective, PlateDirective, RouterLink],
  template: `
  <div class="al-page"><div class="al-container" style="padding-top:32px;padding-bottom:48px">
    <div class="al-center">
      <section class="al-card al-paycard">
        <div class="al-card-hd"><span class="al-card-num"><svg class="al-i" viewBox="0 0 24 24" style="width:16px;height:16px"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg></span><h3>Sign in with your mobile number</h3></div>
        <div class="al-card-bd">
          <p class="al-help" style="margin:0 0 16px">See your saved quotes and active policies. We will send a one-time password (OTP) to your mobile.</p>

          @if (!sent) {
            <div class="al-field">
              <label class="al-label" for="mob">Mobile number<span class="al-req">*</span></label>
              <div class="al-combo">
                <app-select ariaLabel="Country code" [(ngModel)]="code" [options]="codeOptions" label="label" placeholder="+" [error]="tried && !code" />
                <input id="mob" class="al-input" [class.is-error]="tried && mobile.length < 7" [(ngModel)]="mobile" inputmode="numeric" maxlength="10" digits placeholder="7XX XXX XXX" (keyup.enter)="send()" />
              </div>
              @if (tried && !code) { <span class="al-err">Select a country code</span> }
              @if (tried && mobile.length < 7) { <span class="al-err">Enter a valid mobile number</span> }
            </div>
            <div class="al-actions" style="margin-top:20px">
              <a class="al-btn al-btn-ghost" routerLink="/">Cancel</a>
              <button class="al-btn al-btn-primary" [disabled]="loading" (click)="send()">@if (loading) { <span class="spinner"></span> } Get OTP</button>
            </div>
          } @else {
            <p style="margin:0 0 12px">Enter the OTP sent to <b>{{ masked }}</b></p>
            <div class="al-field"><label class="al-label" for="otp">OTP code<span class="al-req">*</span></label>
              <input id="otp" class="al-input al-code" [(ngModel)]="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="••••••" (keyup.enter)="verify()" /></div>
            @if (cfg.cfg.ShowOtpOnScreen && shownOtp) {
              <div class="al-otpbox"><span>Your OTP</span><b>{{ shownOtp }}</b></div>
            }
            <p class="al-help" style="margin:12px 0 0">Didn't get it?
              <button class="al-btn-link" [disabled]="!!timer" (click)="send()">Resend OTP @if (timer) {({{ timer }}s)}</button></p>
            <div class="al-actions" style="margin-top:20px">
              <button class="al-btn al-btn-ghost" (click)="sent=false;otp=''">Back</button>
              <button class="al-btn al-btn-primary" (click)="verify()">Verify &amp; sign in</button>
            </div>
          }
        </div>
      </section>
    </div>
  </div></div>`,
})
export class LoginComponent implements OnInit, OnDestroy {
  codes: any[] = [];
  get codeOptions() { return this.codes.map((c: any) => ({ Code: c.Code, label: '+' + c.CodeDesc })); }
  code = ''; mobile = ''; otp = '';
  sent = false; tried = false; loading = false;
  otpToken = ''; shownOtp: string | null = null; timer = 0; private h: any;

  constructor(private auth: AuthService, public cfg: ConfigService, private ui: UiService, private router: Router, private s: SessionService) {}

  async ngOnInit() {
    // the OTP / dropdown APIs need a bearer token, so a guest token is fetched first if there is none
    if (this.s.isMember) { this.router.navigate(['/records']); return; }
    if (!(await this.auth.ensureToken())) return;
    this.auth.mobileCodes().subscribe((d: any) => {
      this.codes = d?.Result ?? [];
      this.code = this.codes.find(c => c.CodeDesc == this.cfg.cfg.DefaultMobileCode)?.Code ?? '';
    });
  }
  ngOnDestroy() { clearInterval(this.h); }

  get codeDesc() { return this.codes.find(c => c.Code == this.code)?.CodeDesc ?? ''; }
  get masked() { return '+' + this.codeDesc + ' ' + this.mobile.replace(/.(?=.{3})/g, 'x'); }

  send() {
    this.tried = true;
    if (!this.code || this.mobile.length < 7) return;
    this.loading = true;
    this.auth.generateOtp(this.codeDesc, this.mobile).subscribe({
      next: (d: any) => {
        this.loading = false;
        if (d?.Errors?.length || !d?.OtpToken) { this.ui.error('Could not send OTP', (d?.Errors ?? []).map((e: any) => e.Message).join('\n')); return; }
        this.otpToken = d.OtpToken; this.shownOtp = d.OTP ?? null; this.sent = true; this.startTimer();
      },
      error: () => this.loading = false,
    });
  }
  startTimer() {
    this.timer = this.cfg.cfg.OtpResendSeconds || 30; clearInterval(this.h);
    this.h = setInterval(() => { this.timer--; if (this.timer <= 0) clearInterval(this.h); }, 1000);
  }
  verify() {
    if (!this.otp.trim()) { this.ui.warn('Enter the OTP'); return; }
    this.auth.validateOtp(this.otpToken, this.otp, false).subscribe((d: any) => {
      if (d?.Errors?.length) { this.ui.error('Invalid OTP', d.Errors.map((e: any) => e.Message).join('\n')); return; }
      if (this.auth.adoptLogin(d, 'B2CFlow2')) { this.s.resetQuote(); this.router.navigate(['/records']); }
      else this.ui.error('Sign in failed', 'No session was returned. Please try again.');
    });
  }
}
