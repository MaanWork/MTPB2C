import { SelectComponent } from '../shared/select.component';
import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DigitsDirective, PlateDirective } from '../shared/input.directives';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MtpService } from '../core/mtp.service';
import { SessionService } from '../core/session.service';
import { UiService } from '../core/ui.service';
import { StepperComponent } from '../shared/stepper.component';
import { money } from '../core/utils';

const FAIL = (r: any) => r === 'FAIL' || r === '' || r === null || r === undefined || r === 'null';

@Component({
  selector: 'app-payment',
  standalone: true,
  imports: [SelectComponent, CommonModule, FormsModule, DigitsDirective, PlateDirective, StepperComponent],
  template: `
  <div class="al-page"><div class="al-container al-compact">
    <div class="al-qhead">
      <div>
        <span class="al-eyebrow">Motor Third Party &middot; Quote {{ quoteNo }}</span>
        <h1>Premium details &amp; payment</h1>
        @if (plate) { <span class="al-plate-chip sm">{{ plate }}</span> }
      </div>
      <app-stepper [current]="1" />
    </div>

    <div class="al-quote-grid al-pay-grid">
      <section class="al-card pg-a">
        <div class="al-card-hd"><span class="al-card-num">1</span><h3>Premium breakdown</h3><span class="al-badge" style="margin-left:auto">{{ currency }}</span></div>
        <div class="al-card-bd">
          <table class="al-table">
            <thead><tr><th>Cover</th><th class="num">Excl. tax</th><th class="num">Incl. tax</th></tr></thead>
            <tbody>
              @for (c of covers; track $index) {
                <tr><td data-l="Cover"><b>{{ c.CoverName }}</b></td><td data-l="Excl. tax" class="num">{{ fmt(c.PremiumExcluedTax) }}</td><td data-l="Incl. tax" class="num"><b>{{ fmt(c.PremiumIncludedTax) }}</b></td></tr>
              }
              @if (!covers.length) { <tr><td colspan="3" class="al-help">Loading…</td></tr> }
            </tbody>
          </table>
          <div class="al-grand"><span>Total premium (incl. tax)</span><b>{{ currency }} {{ fmt(total) }}</b></div>
        </div>
      </section>

      <section class="al-card pg-c">
        <div class="al-card-hd"><span class="al-card-num">2</span><h3>Policy details</h3><a class="al-link" style="margin-left:auto;cursor:pointer" (click)="router.navigate(['/quote/risk'])">Edit details</a></div>
        <div class="al-card-bd">
          <dl class="al-facts">
            <div><dt>Vehicle</dt><dd>{{ plate || '-' }}</dd></div>
            <div><dt>Make / model</dt><dd>{{ vehicle || '-' }}</dd></div>
            <div><dt>Plan</dt><dd>Motor Third Party</dd></div>
            <div><dt>Customer</dt><dd>{{ payeeName || '-' }}</dd></div>
            <div><dt>Mobile</dt><dd>{{ mobileLabel || '-' }}</dd></div>
            <div><dt>Email</dt><dd>{{ email || '-' }}</dd></div>
          </dl>
          <p class="al-foot" style="margin-top:8px;padding:0">Terms, conditions and exclusions apply. Cover dates are set when the policy is issued after payment.</p>
        </div>
      </section>

      <aside class="al-sticky pg-b">
        @if (!acked) {
          <div class="al-card al-paycard">
            <div class="al-card-hd"><span class="al-card-num">3</span><h3>Confirm before you pay</h3></div>
            <div class="al-card-bd">
              <div class="al-dueline" style="display:flex;justify-content:space-between;gap:12px;margin-bottom:14px"><span class="al-help" style="margin:0">Amount to pay</span><b>{{ currency }} {{ fmt(total) }}</b></div>
              <label class="al-opt-row" [class.on]="ack" style="align-items:flex-start;font-weight:500">
                <input type="checkbox" [(ngModel)]="ack" style="margin-top:3px" />
                <span>I confirm that the vehicle and customer details above are correct, and I accept the terms, conditions and exclusions of this Motor Third Party policy.</span>
              </label>
              @if (ackTried && !ack) { <span class="al-err">Please tick the box to continue</span> }
              <button class="al-btn al-btn-primary al-btn-block al-ack-btn" style="margin-top:16px" (click)="accept()">Accept &amp; continue to payment</button>
              <button class="al-btn al-btn-ghost al-btn-block" style="margin-top:8px" (click)="router.navigate(['/quote/risk'])">← Edit details</button>
            </div>
          </div>
        } @else {
        @if (waiting) {
          <div class="al-card al-paycard">
            <div class="al-card-bd" style="text-align:center">
              <span class="al-spin" style="width:32px;height:32px;border-width:4px;display:inline-block"></span>
              <h3 style="margin:8px 0 4px;font-size:17px">Check your phone</h3>
              <p class="al-help" style="margin:0">Enter your Mobile Money PIN to approve <b>{{ currency }} {{ fmt(total) }}</b> sent to <b>+{{ mmCodeDesc }} {{ mmNo }}</b>.</p>
              @if (tries >= max) {
                <div class="al-alert warn">Your policy is not ready yet. If you have approved the payment, check the status again in a moment.</div>
                <div style="display:flex;justify-content:center;margin-top:16px"><button class="al-btn al-btn-secondary" style="min-width:220px;justify-content:center" (click)="poll(true)" [disabled]="checking">@if (checking) { <span class="al-spin" style="width:14px;height:14px;border-width:2px;display:inline-block;margin-right:8px"></span> }Check Sticker Status</button></div>
              }
            </div>
          </div>
        } @else {
          <div class="al-card al-paycard">
            <div class="al-card-bd">
              @if (!types.length) { <p class="al-help" style="margin:0">Loading payment methods…</p> }
              @if (types.length > 1) {
              <div class="al-opts">
                @for (t of types; track t.Code) {
                  <label class="al-opt-row" [class.on]="method === t.Code">
                    <input type="radio" name="pm" [value]="t.Code" [(ngModel)]="method" (ngModelChange)="onSelect($event)" /> <span>{{ t.CodeDesc }}</span>
                  </label>
                }
              </div>
              }

              @if (method === '4') {
                <div class="al-paymethod" [style.margin-top.px]="types.length > 1 ? 16 : 0"><span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg></span><div><b>Pay online</b><span>You will be taken to the secure payment page.</span></div></div>
              }
              @if (method === '5') {
                <div class="al-paymethod" [style.margin-top.px]="types.length > 1 ? 16 : 0" style="margin-top:16px"><span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg></span><div><b>Pay by Mobile Money</b><span>A payment request is sent to your phone.</span></div></div>
                <div class="al-field" style="margin-top:16px"><label class="al-label" for="p-mob">Mobile Money number<span class="al-req">*</span></label>
                  <div class="al-combo">
                    <app-select ariaLabel="Country code" [(ngModel)]="mmCode" [options]="codeOptions" label="label" placeholder="+" />
                    <input id="p-mob" class="al-input" [class.is-error]="mmTried && !validMm" [(ngModel)]="mmNo" inputmode="numeric" maxlength="9" digits placeholder="7XX XXX XXX" />
                  </div>
                  @if (mmTried && !validMm) { <span class="al-err">Enter 9 digits, starting with 7</span> }
                </div>
              }

              <div class="al-field" style="margin-top:16px"><label class="al-label" for="p-name">Payer name</label><input id="p-name" class="al-input" [(ngModel)]="payeeName" /></div>

              <div class="al-paytotal"><span>Amount to pay</span><b>{{ currency }} {{ fmt(total) }}</b></div>
              <button class="al-btn al-btn-primary al-btn-block" [disabled]="paying || !method" (click)="pay()">@if (paying) { <span class="spinner"></span> } Make payment</button>
              <button class="al-btn al-btn-ghost al-btn-block" style="margin-top:8px" (click)="router.navigate(['/quote/risk'])">← Edit details</button>
              <div class="al-secure" style="margin-top:12px"><svg class="al-i" viewBox="0 0 24 24" style="width:16px;height:16px"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Approve only on your own phone. Alliance never asks for your PIN.</div>
            </div>
          </div>
        }
        }
        <p class="al-foot">Need help? Call +256 39 2177281 or WhatsApp +256 759 478 181.</p>
      </aside>
    </div>
  </div></div>

  @if (!waiting) {
    <div class="al-mbar">
      <div>@if (plate) { <span class="al-plate-chip sm">{{ plate }}</span> }<span class="lbl">Total to pay</span><b>{{ currency }} {{ fmt(total) }}</b></div>
      @if (!acked) { <button class="al-btn al-btn-primary" (click)="accept()">Accept &amp; continue</button> }
      @else { <button class="al-btn al-btn-primary" [disabled]="paying || !method" (click)="pay()">@if (paying) { <span class="spinner"></span> } Make payment</button> }
    </div>
  }`,
})
export class PaymentComponent implements OnInit, OnDestroy {
  quoteNo = ''; currency = ''; total: any = 0; vehicle = ''; plate = ''; email = ''; payeeName = ''; covers: any[] = []; mmTried = false; ack = false; acked = false; ackTried = false;
  types: any[] = []; codes: any[] = [];
  method = ''; mmCode = ''; mmNo = '';
  paying = false; waiting = false; checking = false; tries = 0; max = 3; private t: any; private merchantRef: string | null = null;

  constructor(private mtp: MtpService, private s: SessionService, private ui: UiService, public router: Router) {}

  ngOnInit() {
    this.quoteNo = this.s.quoteNo!;
    this.mtp.viewQuote(this.quoteNo).subscribe((d: any) => {
      const q = d?.Result?.QuoteDetails;
      this.total = q?.OverallPremiumFc ?? q?.OverallPremiumLc ?? this.s.get('totalPremium') ?? 0;
      this.currency = q?.Currency ?? this.s.get('currencyCode') ?? '';
      const r = d?.Result?.RiskDetails?.[0]; this.plate = r?.Registrationnumber ?? ''; this.vehicle = [r?.Vehiclemake, r?.Vehcilemodel].filter(Boolean).join(' ');
      this.covers = (d?.Result?.LocationDetails ?? []).flatMap((l: any) => (l.SectionDetails ?? []).flatMap((x: any) => x.Covers ?? []));
      this.email = d?.Result?.CustomerDetails?.Email1 ?? this.s.getJson('riskContact')?.email ?? '';
      this.payeeName = d?.Result?.CustomerDetails?.ClientName ?? this.payeeName;
      this.s.set('totalPremium', this.total);
      this.createPaymentId();
    });
    this.mtp.paymentTypes().subscribe((d: any) => { this.types = d?.Result ?? []; if (this.types.length === 1) this.method = this.types[0].Code; });
    this.mtp.mobileCodes().subscribe((d: any) => {
      this.codes = d?.Result ?? [];
      const rc = this.s.getJson('riskContact'); this.mmCode = rc?.code ?? ''; this.mmNo = String(rc?.mobile ?? '').replace(/\D/g, '').slice(-9);
    });
  }
  ngOnDestroy() { clearTimeout(this.t); }
  /** Browser back from payment returns to the Risk page (never straight to the home page). */
  @HostListener('window:popstate')
  onPop() { setTimeout(() => { if (!location.hash.includes('/quote/')) this.router.navigate(['/quote/risk'], { replaceUrl: true }); }); }
  fmt(v: any) { return money(v); }
  /** The payment options stay hidden until the customer acknowledges the details. */
  accept() {
    this.ackTried = true;
    if (!this.ack) { this.ui.warn('Please tick the acknowledgement to continue'); return; }
    this.acked = true;
  }
  get codeOptions() { return this.codes.map((c: any) => ({ Code: c.Code, label: '+' + c.CodeDesc })); }
  get validMm() { return /^7\d{8}$/.test(this.mmNo); }
  get mmCodeDesc() { return this.codes.find(c => c.Code === this.mmCode)?.CodeDesc ?? ''; }
  get mobileLabel() { const rc = this.s.getJson('riskContact'); return rc?.mobile ? `+${rc.codeDesc ?? ''} ${rc.mobile}` : ''; }

  /** Same as TanzB2C onRedirect(): online payment ('4') goes straight to the gateway; others wait for Pay now. */
  onSelect(code: string) { this.method = code; if (code === '4') this.pay(); }

  /** makepayment on arrival (TanzB2C getPayment) – creates the PaymentId used by insertpaymentdetails. */
  private createPaymentId() {
    if (this.s.get('quotePaymentId')) return;
    this.mtp.makePayment(this.quoteNo, String(this.total).replace(/,/g, '')).subscribe((m: any) => {
      if (m?.Result?.PaymentId) this.s.set('quotePaymentId', m.Result.PaymentId);
    });
  }

  pay() {
    if (this.paying) return;
    if (this.method === '5') this.mmTried = true;
    if (this.method === '5' && !this.validMm) { this.ui.warn('Enter a valid mobile money number', '9 digits, starting with 7'); return; }
    const amount = String(this.total).replace(/,/g, '');
    const c = this.s.ctx;
    const send = () => {
      this.paying = true;
      this.mtp.insertPayment({
        CreatedBy: c.loginId, InsuranceId: c.insuranceId, EmiYn: 'N', Premium: amount, QuoteNo: this.quoteNo, Remarks: 'None',
        PayeeName: this.payeeName, SubUserType: 'b2c', UserType: c.userType, MICRNo: null, BankName: null, ChequeNo: null, ChequeDate: '',
        PaymentType: this.method, Payments: 'CHARGE', PaymentId: this.s.get('quotePaymentId'), AccountNumber: null, IbanNumber: null,
        WhatsappNo: null, WhatsappCode: null,
        MobileCode1: this.method === '5' ? this.mmCode : null, MobileNo1: this.method === '5' ? this.mmNo : null,
      }).subscribe({ next: (d: any) => { this.paying = false; this.after(d); }, error: () => this.paying = false });
    };
    if (this.s.get('quotePaymentId')) { send(); return; }
    // PaymentId not created yet (slow arrival) – create it now, then send
    this.paying = true;
    this.mtp.makePayment(this.quoteNo, amount).subscribe({
      next: (m: any) => { if (m?.Result?.PaymentId) this.s.set('quotePaymentId', m.Result.PaymentId); send(); },
      error: () => this.paying = false,
    });
  }

  private after(d: any) {
    const r = d?.Result;
    if (!r) { this.ui.showErrors(d, 'Payment could not be started') || this.ui.error('Payment could not be started'); return; }
    if (this.method === '4' && r.paymentUrl && r.paymentUrl !== 'url not available') {
      this.s.backupToLocal();                                   // we leave the SPA for the gateway page
      window.location.href = new URL(r.paymentUrl, window.location.href).href;
      return;
    }
    if (this.method === '5') {
      this.merchantRef = r.MerchantReference ?? null;
      this.waiting = true; this.tries = 0;
      if (this.merchantRef) this.mtp.createOrder(this.merchantRef).subscribe(() => this.poll(), () => this.poll());
      else this.poll();
      return;
    }
    this.finish(r);
  }

  poll(reset = false) {
    if (reset) this.tries = 0;
    clearTimeout(this.t); this.checking = true;
    this.mtp.orderStatus(this.quoteNo).subscribe({ error: () => { this.checking = false; this.tries = this.max; }, next: (d: any) => {
      this.checking = false;
      this.tries++;
      const pn = [d?.policyNo, d?.PolicyNo, d?.Result?.PolicyNo].find(v => v !== undefined);
      const pending = FAIL(d?.result) || (pn !== undefined && (pn === null || pn === '' || pn === 'null'));
      if (!pending) { this.finish({ QuoteNo: this.quoteNo }); return; }
      if (this.tries < this.max) this.t = setTimeout(() => this.poll(), 5000);
    } });
  }

  private finish(r: any) {
    this.s.setJson('generationDetails', r);
    this.s.clearLocalBackup();
    this.router.navigate(['/quote/policy']);
  }
}
