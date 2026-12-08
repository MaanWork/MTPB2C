import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MtpService } from '../core/mtp.service';
import { SessionService } from '../core/session.service';
import { UiService } from '../core/ui.service';
import { AuthService } from '../core/auth.service';
import { downloadBase64, money, openUrl } from '../core/utils';

@Component({
  selector: 'app-records',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="al-page"><div class="al-container al-compact">
    <div class="al-qhead">
      <div><span class="al-eyebrow">My account</span><h1>My policies &amp; quotes</h1></div>
      <button class="al-btn al-btn-primary al-btn-sm" (click)="newQuote()">New quote</button>
    </div>
    <div class="al-pill-tabs" style="margin-bottom:16px">
      <button [class.on]="tab==='policy'" (click)="tab='policy'">Policies ({{ policies.length }})</button>
      <button [class.on]="tab==='quote'" (click)="tab='quote'">Quotes ({{ quotes.length }})</button>
    </div>

    @if (tab === 'policy') {
      <section class="al-card"><div class="al-card-bd">
        @if (!policies.length) { <p class="al-help" style="margin:0">{{ loaded ? 'No active policies yet.' : 'Loading…' }}</p> } @else {
        <div class="al-table-wrap"><table class="al-table"><thead><tr><th>Policy no</th><th>Quote no</th><th>Vehicle</th><th>Start</th><th>End</th><th class="num">Premium</th><th>Documents</th></tr></thead><tbody>
          @for (p of policies; track p.QuoteNo) {
            <tr>
              <td data-l="Policy no"><b>{{ p.OriginalPolicyNo || p.PolicyNo || '-' }}</b></td><td data-l="Quote no">{{ p.QuoteNo }}</td>
              <td data-l="Vehicle">{{ vehicle(p) }}</td><td data-l="Start">{{ p.PolicyStartDate }}</td><td data-l="End">{{ p.PolicyEndDate }}</td>
              <td data-l="Premium" class="num">{{ p.Currency }} {{ fmt(p.OverallPremiumLc ?? p.OverallPremiumFc) }}</td>
              <td data-l="Documents"><div class="al-done-btns"><button class="al-btn al-btn-secondary al-btn-sm" (click)="schedule(p.QuoteNo)">Policy</button><button class="al-btn al-btn-outline al-btn-sm" (click)="sticker(p.QuoteNo)">Sticker</button></div></td>
            </tr>
          }
        </tbody></table></div> }
      </div></section>
    } @else {
      <section class="al-card"><div class="al-card-bd">
        @if (!quotes.length) { <p class="al-help" style="margin:0">{{ loaded ? 'No saved quotes.' : 'Loading…' }}</p> } @else {
        <div class="al-table-wrap"><table class="al-table"><thead><tr><th>Quote no</th><th>Reference</th><th>Customer</th><th>Vehicle</th><th class="num">Premium</th><th></th></tr></thead><tbody>
          @for (q of quotes; track $index) {
            <tr>
              <td data-l="Quote no"><b>{{ q.QuoteNo || '-' }}</b></td><td data-l="Reference">{{ q.RequestReferenceNo }}</td><td data-l="Customer">{{ q.ClientName || q.CustomerName }}</td>
              <td data-l="Vehicle">{{ vehicle(q) }}</td><td data-l="Premium" class="num">{{ q.Currency }} {{ fmt(q.OverallPremiumFc ?? q.OverallPremiumLc) }}</td>
              <td><button class="al-btn al-btn-secondary al-btn-sm" (click)="resume(q)" [disabled]="checking">{{ q.QuoteNo ? 'Continue' : 'Edit' }}</button></td>
            </tr>
          }
        </tbody></table></div> }
      </div></section>
    }
  </div></div>`,
})
export class RecordsComponent implements OnInit {
  tab: 'policy' | 'quote' = 'policy';
  policies: any[] = []; quotes: any[] = []; loaded = false; checking = false;
  constructor(private mtp: MtpService, private s: SessionService, private ui: UiService, private router: Router, private auth: AuthService) {}

  ngOnInit() {
    // the portal's own broker-user lookup tells us which LoginId the records are stored under
    this.mtp.brokerUsers().subscribe({
      next: (d: any) => this.load(d?.Result?.[0]?.Code),
      error: () => this.load(undefined),
    });
  }
  private load(loginId?: string) {
    this.mtp.activePolicies(0, loginId).subscribe((d: any) => {
      this.policies = d?.Result?.PortfolioList ?? [];
      if (!this.policies.length) this.tab = 'quote';
    });
    this.mtp.existingQuotes(0, loginId).subscribe((d: any) => { this.quotes = d?.Result?.CustomerDetails ?? []; this.loaded = true; });
  }
  fmt(v: any) { return money(v); }
  vehicle(r: any) {
    const m = r?.MotorList?.[0] ?? r;
    return [m?.Registrationnumber, m?.Vehiclemake, m?.Vehcilemodel].filter(Boolean).join(' · ') || '-';
  }
  newQuote() { this.s.resetQuote(); this.router.navigate(['/quote/risk']); }

  resume(q: any) {
    this.s.resetQuote();
    this.s.set('customerReferenceNo', q.CustomerReferenceNo);
    this.s.set('quoteReferenceNo', q.RequestReferenceNo);
    if (!q.QuoteNo) { this.router.navigate(['/quote/risk']); return; }
    this.s.set('quoteNo', q.QuoteNo);
    if (this.checking) return;
    this.checking = true;
    // already paid? then go straight to the policy page
    this.mtp.orderStatus(q.QuoteNo).subscribe({
      next: (d: any) => {
        this.checking = false;
        const ok = !['FAIL', '', 'null'].includes(String(d?.result ?? ''));
        this.router.navigate([ok ? '/quote/policy' : '/quote/payment']);
      },
      error: () => { this.checking = false; this.router.navigate(['/quote/payment']); },
    });
  }
  schedule(quoteNo: string) {
    this.mtp.policyForm(quoteNo).subscribe((d: any) => d?.Result?.PdfOutFile ? openUrl(d.Result.PdfOutFile, 'Policy') : this.ui.warn('No PDF generated for this policy'));
  }
  sticker(quoteNo: string) {
    this.mtp.sticker(quoteNo).subscribe((d: any) => d?.result === 'SUCCESS' && d?.base64Url
      ? downloadBase64(d.base64Url, `Sticker_${d.vehicleRegNo || quoteNo}.pdf`, d.contentType || 'application/pdf')
      : this.ui.warn('Sticker not available for this policy'));
  }
}
