import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ConfigService } from '../core/config.service';
import { SessionService } from '../core/session.service';
import { UiService } from '../core/ui.service';
import { StepperComponent } from '../shared/stepper.component';
import { maskMobile } from '../core/utils';

@Component({
  selector: 'app-otp',
  standalone: true,
  imports: [CommonModule, FormsModule, StepperComponent],
  template: `
  <div class="al-page"><div class="al-container al-compact">
    <div class="al-qhead">
      <div><span class="al-eyebrow">Motor Third Party quote</span><h1>Verify your mobile number</h1></div>
      <app-stepper [current]="2" />
    </div>
    <div class="al-center">
      <section class="al-card">
        <div class="al-card-hd"><span class="al-card-num">3</span><h3>One-time password</h3></div>
        <div class="al-card-bd">
          <p style="margin:0 0 14px">We sent a one-time password (OTP) to <b>{{ masked }}</b>. Enter it below to continue with your purchase.</p>
          <div class="al-field"><label class="al-label" for="otp">OTP code<span class="al-req">*</span></label>
            <input id="otp" class="al-input al-code" [(ngModel)]="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="••••••" (keyup.enter)="verify()" /></div>

          

          <p class="al-help" style="margin:12px 0 0">Not received?
            <button class="al-btn-link" [disabled]="!!timer" (click)="send()">Resend OTP @if (timer) {({{ timer }}s)}</button></p>
          <div class="al-actions" style="margin-top:20px">
            <button class="al-btn al-btn-ghost" (click)="router.navigate(['/quote/premium'])">← Back</button>
            <button class="al-btn al-btn-primary" [disabled]="!token" (click)="verify()">Verify &amp; continue</button>
          </div>
        </div>
      </section>
    </div>
  </div></div>
  <div class="al-mbar"><div><span class="lbl">Verify your mobile</span><b style="font-size:16px">{{ masked }}</b></div><button class="al-btn al-btn-primary" [disabled]="!token" (click)="verify()">Verify</button></div>`,
})
export class OtpComponent implements OnInit, OnDestroy {
  otp = ''; token = ''; shown: string | null = null; timer = 0; private h: any;
  contact: any;
  constructor(private auth: AuthService, public cfg: ConfigService, private s: SessionService, private ui: UiService, public router: Router) {}

  get masked() { return maskMobile(this.contact?.codeDesc, this.contact?.mobile); }

  ngOnInit() {
    this.contact = this.s.getJson('riskContact');
    if (!this.contact?.mobile) { this.ui.warn('Add your mobile number first'); this.router.navigate(['/quote/risk']); return; }
    this.send();
  }
  ngOnDestroy() { clearInterval(this.h); }

  send() {
    this.auth.generateOtp(this.contact.codeDesc, this.contact.mobile, { name: this.contact.name, email: this.contact.email }).subscribe((d: any) => {
      if (d?.Errors?.length || !d?.OtpToken) { this.ui.error('Could not send OTP', (d?.Errors ?? []).map((e: any) => e.Message).join('\n')); return; }
      this.token = d.OtpToken; this.shown = d.OTP ?? null; this.otp = '';
      this.timer = this.cfg.cfg.OtpResendSeconds || 30; clearInterval(this.h);
      this.h = setInterval(() => { this.timer--; if (this.timer <= 0) clearInterval(this.h); }, 1000);
    });
  }

  verify() {
    if (!this.otp.trim()) { this.ui.warn('Please enter the OTP'); return; }
    this.auth.validateOtp(this.token, this.otp, true).subscribe((d: any) => {
      if (d?.Errors?.length) { this.ui.error('Invalid OTP', d.Errors.map((e: any) => e.Message).join('\n')); return; }
      if (this.auth.adoptLogin(d, 'B2CFlow')) this.router.navigate(['/quote/payment']);
      else this.ui.error('Verification failed', 'No session was returned. Please request a new OTP.');
    });
  }
}
