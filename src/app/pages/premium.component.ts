import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MtpService } from '../core/mtp.service';
import { SessionService } from '../core/session.service';
import { UiService } from '../core/ui.service';
import { StepperComponent } from '../shared/stepper.component';
import { money } from '../core/utils';

@Component({
  selector: 'app-premium',
  standalone: true,
  imports: [CommonModule, StepperComponent],
  template: `
  <div class="al-page"><div class="al-container al-compact">
    <div class="al-qhead">
      <div>
        <span class="al-eyebrow">Motor Third Party &middot; Quote {{ quoteNo }}</span>
        <h1>Your premium</h1>
        @if (plate) { <span class="al-plate-chip sm">{{ plate }}</span> }
      </div>
      <app-stepper [current]="1" />
    </div>

    @if (!q) {
      <div class="al-loading"><span class="al-spin"></span>Loading your quote&hellip;</div>
    } @else {
      <div class="al-quote-grid">
        <div class="al-stack">
          <section class="al-card">
            <div class="al-card-hd"><span class="al-card-num">1</span><h3>Vehicle</h3></div>
            <div class="al-card-bd">
              @for (r of risks; track $index) {
                <dl class="al-facts">
                  <div><dt>Registration</dt><dd>{{ r.Registrationnumber || '-' }}</dd></div>
                  <div><dt>Make / model</dt><dd>{{ r.Vehiclemake }} {{ r.Vehcilemodel }}</dd></div>
                  <div><dt>{{ r.Chassisnumber && r.Chassisnumber !== r.Registrationnumber ? 'Chassis' : 'Plan' }}</dt><dd>{{ r.Chassisnumber && r.Chassisnumber !== r.Registrationnumber ? r.Chassisnumber : 'Motor Third Party' }}</dd></div>
                </dl>
              }
            </div>
          </section>

          <section class="al-card">
            <div class="al-card-hd"><span class="al-card-num">2</span><h3>Cover &amp; premium</h3><span class="al-badge" style="margin-left:auto">{{ currency }}</span></div>
            <div class="al-card-bd">
              <table class="al-table">
                <thead><tr><th>Cover</th><th class="num">Premium (excl. tax)</th><th class="num">Premium (incl. tax)</th></tr></thead>
                <tbody>
                  @for (c of covers; track $index) {
                    <tr><td data-l="Cover"><b>{{ c.CoverName }}</b></td><td data-l="Excl. tax" class="num">{{ fmt(c.PremiumExcluedTax) }}</td><td data-l="Incl. tax" class="num"><b>{{ fmt(c.PremiumIncludedTax) }}</b></td></tr>
                    @for (tx of (c.Taxes || []); track $index) {
                      <tr class="al-sub"><td data-l="Tax">↳ {{ tx.TaxDesc }} @if (tx.TaxRate) {({{ tx.TaxRate }}%)}</td><td></td><td data-l="Amount" class="num">{{ fmt(tx.TaxAmount) }}</td></tr>
                    }
                  }
                  @if (!covers.length) { <tr><td colspan="3" class="al-help">Cover breakdown is not available for this quote.</td></tr> }
                </tbody>
              </table>
              <div class="al-grand"><span>Total premium (incl. tax)</span><b>{{ currency }} {{ fmt(total) }}</b></div>
              <p class="al-foot" style="margin-top:8px;padding:0">Terms, conditions and exclusions apply.</p>
            </div>
          </section>
        </div>

        <aside class="al-sticky">
          <div class="al-card al-premium">
            <div class="al-card-bd">
              <span class="al-label" style="color:var(--ink-muted)">Total premium</span>
              <div class="amt"><small>{{ currency }}</small>{{ fmt(total) }}</div>
              <div class="per">Motor Third Party</div>
              <dl>
                <dt>Quote no</dt><dd>{{ quoteNo }}</dd>
                <dt>Cover from</dt><dd>{{ qd?.InceptionDate || '-' }}</dd>
                <dt>Cover to</dt><dd>{{ qd?.ExpiryDate || '-' }}</dd>
              </dl>
              <button class="al-btn al-btn-primary al-btn-block" style="margin-top:16px" (click)="buy()">Buy policy</button>
              <button class="al-btn al-btn-ghost al-btn-block" style="margin-top:8px" (click)="router.navigate(['/quote/risk'])">← Edit details</button>
            </div>
          </div>
          <p class="al-foot">Need help? Call +256 39 2177281 or WhatsApp +256 759 478 181.</p>
        </aside>
      </div>
    }
  </div></div>

  @if (q) {
    <div class="al-mbar">
      <div>@if (plate) { <span class="al-plate-chip sm">{{ plate }}</span> }<span class="lbl">Total premium</span><b>{{ currency }} {{ fmt(total) }}</b></div>
      <button class="al-btn al-btn-primary" (click)="buy()">Buy policy</button>
    </div>
  }`,
})
export class PremiumComponent implements OnInit {
  get plate() { return this.risks[0]?.Registrationnumber ?? ''; }
  q: any; qd: any; risks: any[] = []; covers: any[] = [];
  quoteNo = ''; currency = ''; total: any = 0;
  constructor(private mtp: MtpService, private s: SessionService, private ui: UiService, public router: Router) {}

  ngOnInit() {
    this.quoteNo = this.s.quoteNo!;
    this.mtp.viewQuote(this.quoteNo).subscribe((d: any) => {
      if (!d?.Result) { this.ui.showErrors(d, 'Quote not found') || this.ui.error('Quote not found'); return; }
      this.q = d.Result; this.qd = d.Result.QuoteDetails;
      this.risks = d.Result.RiskDetails ?? [];
      this.covers = (d.Result.LocationDetails ?? []).flatMap((l: any) => (l.SectionDetails ?? []).flatMap((x: any) => x.Covers ?? []));
      this.currency = this.qd?.Currency ?? this.s.get('currencyCode') ?? '';
      this.total = this.qd?.OverallPremiumFc ?? this.qd?.OverallPremiumLc
        ?? this.covers.reduce((a, c) => a + Number(String(c.PremiumIncludedTax ?? 0).replace(/,/g, '')), 0);
      this.s.set('totalPremium', this.total); this.s.set('currencyCode', this.currency);
      if (d.Result.CustomerDetails?.CustomerReferenceNo) this.s.set('customerReferenceNo', d.Result.CustomerDetails.CustomerReferenceNo);
      if (this.qd?.RequestReferenceNo) this.s.set('quoteReferenceNo', this.qd.RequestReferenceNo);
    });
  }
  fmt(v: any) { return money(v); }

  /** Buy policy → mobile OTP (guests) → customer details. A signed-in member is already verified. */
  buy() { this.router.navigate([this.s.needsOtp ? '/quote/verify' : '/quote/payment']); }
}
