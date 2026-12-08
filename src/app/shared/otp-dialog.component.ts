import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import { ConfigService } from '../core/config.service';
import { UiService } from '../core/ui.service';
import { maskMobile } from '../core/utils';

export interface OtpContact { codeDesc: string; mobile: string; name?: string | null; email?: string | null; }

/** Mobile OTP verification shown as a popup. Emits `verified` once the OTP is validated and the member session is adopted. */
@Component({
  selector: 'app-otp-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="al-modal-bg" (click)="cancel()"></div>
  <div class="al-modal" role="dialog" aria-modal="true" aria-labelledby="otp-title">
    <div class="al-modal-hd"><h3 id="otp-title">Verify your mobile number</h3><button class="al-modal-x" aria-label="Close" (click)="cancel()">×</button></div>
    <div class="al-modal-bd">
      <p style="margin:0 0 14px">We sent a one-time password (OTP) to <b>{{ masked }}</b>. Enter it to continue to payment.</p>
      <div class="al-field"><label class="al-label" for="dlg-otp">OTP code<span class="al-req">*</span></label>
        <input id="dlg-otp" class="al-input al-code" [(ngModel)]="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="••••••" (keyup.enter)="verify()" autofocus /></div>
      
      <p class="al-help" style="margin:12px 0 0">Not received?
        <button class="al-btn-link" [disabled]="!!timer || sending" (click)="send()">Resend OTP @if (timer) {({{ timer }}s)}</button></p>
      <div class="al-actions" style="margin-top:20px">
        <button class="al-btn al-btn-ghost" (click)="cancel()">Cancel</button>
        <button class="al-btn al-btn-primary" [disabled]="!token || busy" (click)="verify()">@if (busy) { <span class="spinner"></span> } Verify &amp; continue</button>
      </div>
    </div>
  </div>`,
  styles: [`
  .al-modal-bg{position:fixed;inset:0;background:rgba(10,20,60,.55);z-index:1000}
  .al-modal{position:fixed;z-index:1001;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:#fff;border-radius:var(--radius-lg,14px);box-shadow:0 20px 60px rgba(0,0,0,.35)}
  .al-modal-hd{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid var(--line)}
  .al-modal-hd h3{margin:0;font-size:18px}
  .al-modal-x{border:0;background:transparent;font-size:28px;line-height:1;cursor:pointer;color:var(--ink-muted)}
  .al-modal-bd{padding:20px}
  @media(max-width:640px){.al-modal{top:auto;bottom:0;left:0;transform:none;width:100%;border-radius:16px 16px 0 0}}
  /* the compact-page rule that hides in-card primary buttons on phones must not hide this one */
  :host ::ng-deep .al-actions .al-btn-primary{display:inline-flex!important}
  `],
})
export class OtpDialogComponent implements OnInit, OnDestroy {
  @Input() contact!: OtpContact;
  @Output() verified = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();
  otp = ''; token = ''; shown: string | null = null; timer = 0; busy = false; sending = false; private h: any;
  constructor(private auth: AuthService, public cfg: ConfigService, private ui: UiService) {}
  get masked() { return maskMobile(this.contact?.codeDesc, this.contact?.mobile); }
  ngOnInit() { this.send(); }
  ngOnDestroy() { clearInterval(this.h); }
  cancel() { this.closed.emit(); }

  send() {
    this.sending = true;
    this.auth.generateOtp(this.contact.codeDesc, this.contact.mobile, { name: this.contact.name, email: this.contact.email }).subscribe({
      next: (d: any) => {
        this.sending = false;
        if (d?.Errors?.length || !d?.OtpToken) { this.ui.error('Could not send OTP', (d?.Errors ?? []).map((e: any) => e.Message).join('\n')); return; }
        this.token = d.OtpToken; this.shown = d.OTP ?? null; this.otp = '';
        this.timer = this.cfg.cfg.OtpResendSeconds || 30; clearInterval(this.h);
        this.h = setInterval(() => { this.timer--; if (this.timer <= 0) clearInterval(this.h); }, 1000);
      },
      error: () => this.sending = false,
    });
  }

  verify() {
    if (!this.otp.trim()) { this.ui.warn('Please enter the OTP'); return; }
    this.busy = true;
    this.auth.validateOtp(this.token, this.otp, true).subscribe({
      next: (d: any) => {
        this.busy = false;
        if (d?.Errors?.length) { this.ui.error('Invalid OTP', d.Errors.map((e: any) => e.Message).join('\n')); return; }
        if (this.auth.adoptLogin(d, 'B2CFlow')) this.verified.emit();
        else this.ui.error('Verification failed', 'No session was returned. Please request a new OTP.');
      },
      error: () => this.busy = false,
    });
  }
}
