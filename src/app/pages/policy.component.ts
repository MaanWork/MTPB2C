import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MtpService } from '../core/mtp.service';
import { SessionService } from '../core/session.service';
import { UiService } from '../core/ui.service';
import { StepperComponent } from '../shared/stepper.component';
import { downloadBase64, money, openUrl } from '../core/utils';

const FAIL = (r: any) => r === 'FAIL' || r === '' || r === null || r === undefined || r === 'null';

@Component({
  selector: 'app-policy',
  standalone: true,
  imports: [CommonModule, StepperComponent],
  template: `
  <div class="al-page"><div class="al-container al-compact">
    <div class="al-qhead">
      <div>
        <span class="al-eyebrow">Motor Third Party@if (info.quoteNo) { &middot; Quote {{ info.quoteNo }} }</span>
        <h1>{{ state === 'done' ? 'Your policy is ready' : 'Policy & sticker' }}</h1>
      </div>
      <app-stepper [current]="state === 'done' ? 2 : 1" />
    </div>

    <div class="al-center" style="max-width:720px">
    @if (state === 'checking') {
      <div class="al-card al-paycard"><div class="al-card-bd" style="text-align:center">
        <span class="al-spin" style="width:32px;height:32px;border-width:4px;display:inline-block"></span>
        <h3 style="margin:8px 0 4px;font-size:17px">Confirming your payment…</h3>
        <p class="al-help" style="margin:0">Please don't close this page.</p>
        @if (tries >= max) { <div class="al-alert warn">We could not confirm the payment yet.</div><div style="margin-top:12px"><button class="al-btn al-btn-secondary" style="min-width:220px;justify-content:center" (click)="check(true)">Check Sticker Status</button></div> }
      </div></div>
    } @else if (state === 'done') {
      <section class="al-card al-paycard">
        <div class="al-card-bd">
          <div class="al-done"><span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24" style="stroke-width:2.5"><path d="M20 6 9 17l-5-5"/></svg></span><div><h3>Payment received</h3><p>Thank you. Keep your policy number and download your documents below.</p></div></div>
          <dl class="al-facts" style="margin-top:16px">
            <div><dt>Policy no</dt><dd>{{ info.policyNo }}</dd></div>
            <div><dt>Quote no</dt><dd>{{ info.quoteNo }}</dd></div>
            @if (info.vehicle) { <div><dt>Vehicle</dt><dd>{{ info.vehicle }}</dd></div> }
            @if (info.premium) { <div><dt>Premium paid</dt><dd>{{ info.currency }} {{ fmt(info.premium) }}</dd></div> }
            @if (info.merchantRef) { <div><dt>Payment ref</dt><dd>{{ info.merchantRef }}</dd></div> }
            @if (info.debitNo) { <div><dt>Debit note</dt><dd>{{ info.debitNo }}</dd></div> }
          </dl>
          <div class="al-done-btns" style="margin-top:16px">
            <button class="al-btn al-btn-secondary al-btn-sm" (click)="schedule()">Policy PDF</button>
            <button class="al-btn al-btn-secondary al-btn-sm" (click)="stickerPdf()">Sticker PDF</button>
            <button class="al-btn al-btn-outline al-btn-sm" (click)="invoice()">Tax invoice</button>
          </div>
          <div class="al-actions" style="margin-top:24px;justify-content:center;flex-wrap:wrap">
            @if (s.isMember && !s.isGuestLogin) { <button class="al-btn al-btn-outline" (click)="router.navigate(['/records'])">My policies</button> }
            <button class="al-btn al-btn-primary" (click)="again()">Insure another vehicle</button>
          </div>
        </div>
      </section>
    } @else if (state === 'pending') {
      <div class="al-card al-paycard"><div class="al-card-bd" style="text-align:center">
        <h3 style="margin:0 0 6px;font-size:17px">Policy not ready yet</h3>
        <p class="al-help" style="margin:0">Your payment is received but the policy number has not been generated yet.</p>
        <div style="display:flex;justify-content:center;margin-top:16px"><button class="al-btn al-btn-secondary" style="min-width:220px;justify-content:center" (click)="check(true)">Check Sticker Status</button></div>
      </div></div>
    } @else {
      <section class="al-card"><div class="al-card-bd">
        <h3 style="margin:0 0 6px">Policy not available</h3><p class="al-help" style="margin:0 0 16px">We could not find a completed payment for this quote.</p>
        <button class="al-btn al-btn-secondary" (click)="router.navigate(['/quote/payment'])">Go to payment</button>
      </div></section>
    }
    </div>
  </div></div>`,
})
export class PolicyComponent implements OnInit, OnDestroy {
  state: 'checking' | 'done' | 'none' | 'pending' = 'checking';
  tries = 0; max = 20; private t: any; quoteNo = '';
  info: any = {};

  constructor(private mtp: MtpService, public s: SessionService, private ui: UiService, public router: Router) {}

  ngOnInit() {
    // returning from an online gateway: session was mirrored to localStorage before leaving
    if (!this.s.restoreFromLocal() || !this.s.quoteNo) { this.state = 'none'; return; }
    this.quoteNo = this.s.quoteNo!;
    this.check();
  }
  ngOnDestroy() { clearTimeout(this.t); }
  fmt(v: any) { return money(v); }

  check(reset = false) {
    if (reset) this.tries = 0;
    clearTimeout(this.t); this.state = 'checking';
    this.mtp.orderStatus(this.quoteNo).subscribe((d: any) => {
      this.tries++;
      const gen = this.s.getJson('generationDetails');
      // payments that complete in-page (cash/on-account) have no gateway order, but already carry the policy number
      if (!FAIL(d?.result) || gen?.PolicyNo) this.load();
      else if (this.tries < this.max) this.t = setTimeout(() => this.check(), 3000);
    });
  }

  private load() {
    this.mtp.viewQuote(this.quoteNo).subscribe((d: any) => {
      const q = d?.Result?.QuoteDetails ?? {}; const gen = this.s.getJson('generationDetails') ?? {};
      const r = d?.Result?.RiskDetails?.[0];
      this.info = {
        quoteNo: this.quoteNo, policyNo: q.policyNo ?? q.PolicyNo ?? gen.PolicyNo, merchantRef: q.MerchantReference ?? gen.MerchantReference,
        debitNo: q.DebitNoteNo ?? gen.DebitNoteNo,
        vehicle: [r?.Registrationnumber, r?.Vehiclemake, r?.Vehcilemodel].filter(Boolean).join(' · '),
        premium: q.OverallPremiumFc ?? q.OverallPremiumLc, currency: q.Currency,
      };
      if (!this.info.policyNo) { this.state = 'pending'; return; }
      this.state = 'done';
    });
  }

  private pdf(call: any, name: string) {
    call.subscribe((d: any) => d?.Result?.PdfOutFile ? openUrl(d.Result.PdfOutFile, name) : this.ui.warn('Document not available yet'));
  }
  schedule() { this.pdf(this.mtp.policyForm(this.quoteNo), 'Policy'); }
  invoice() { this.pdf(this.mtp.taxInvoice(this.quoteNo), 'TaxInvoice'); }
  stickerPdf() {
    this.mtp.sticker(this.quoteNo).subscribe((d: any) => d?.result === 'SUCCESS' && d?.base64Url
      ? downloadBase64(d.base64Url, `Sticker_${d.vehicleRegNo || this.quoteNo}.pdf`, d.contentType || 'application/pdf')
      : this.ui.warn('Sticker not available for this quote'));
  }
  again() { this.s.resetQuote(); this.router.navigate(['/quote/risk']); }
}
