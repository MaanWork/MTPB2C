import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DigitsDirective, PlateDirective } from '../shared/input.directives';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MtpService } from '../core/mtp.service';
import { SessionService } from '../core/session.service';
import { UiService } from '../core/ui.service';
import { StepperComponent } from '../shared/stepper.component';
import { CalendarModule } from 'primeng/calendar';
import { fmtDate, parseDate, yearsAgo } from '../core/utils';

@Component({
  selector: 'app-customer',
  standalone: true,
  imports: [CommonModule, FormsModule, CalendarModule, DigitsDirective, PlateDirective, StepperComponent],
  template: `
  <div class="container page">
    <app-stepper [current]="3" />
    <h2>Customer details</h2>
    <p class="hint">Quote <b>{{ quoteNo }}</b> — please complete your details so we can issue the policy.</p>

    <div class="card">
      <h3>👤 Personal information</h3>
      <div class="grid g3">
        <div class="field"><label>Customer type</label>
          <select [(ngModel)]="customerType" (change)="typeChanged()"><option value="1">Individual</option><option value="2">Corporate</option></select></div>
        <div class="field"><label>Title</label>
          <select [(ngModel)]="f.title"><option value="">-Select-</option>@for (t of currentTitles(); track t.Code) {<option [value]="t.Code">{{ t.CodeDesc }}</option>}</select></div>
        <div class="field"><label>{{ customerType==='1' ? 'Full name' : 'Company name' }} <span class="req">*</span></label>
          <input [(ngModel)]="f.name" />@if (e['name']) {<span class="err">Required</span>}</div>

        @if (customerType === '1') {
          <div class="field"><label>Gender <span class="req">*</span></label>
            <select [(ngModel)]="f.gender"><option value="">-Select-</option>@for (g of genders; track g.Code) {<option [value]="g.Code">{{ g.CodeDesc }}</option>}</select>
            @if (e['gender']) {<span class="err">Required</span>}</div>
        } @else {
          <div class="field"><label>Business type</label>
            <select [(ngModel)]="f.businessType"><option value="">-Select-</option>@for (b of businessTypes; track b.Code) {<option [value]="b.Code">{{ b.CodeDesc }}</option>}</select></div>
        }
        <div class="field"><label>{{ customerType==='1' ? 'Date of birth' : 'Registration date' }} @if (customerType==='1') {<span class="req">*</span>}</label>
          <p-calendar [(ngModel)]="f.dob" name="dob" dateFormat="dd/mm/yy" [showIcon]="true" [monthNavigator]="true" [yearNavigator]="true"
            [yearRange]="customerType === '1' ? minYear + ':' + maxDob.getFullYear() : minYear + ':' + todayYear"
            [maxDate]="customerType === '1' ? maxDob : today" [defaultDate]="customerType === '1' ? maxDob : today"
            [showButtonBar]="true" placeholder="dd/mm/yyyy" appendTo="body" styleClass="w100" inputStyleClass="w100" />@if (e['dob']) {<span class="err">Required (must be 18+)</span>}</div>
        <div class="field"><label>Nationality / country <span class="req">*</span></label>
          <select [(ngModel)]="f.country" (change)="countryChanged()"><option value="">-Select-</option>@for (c of countries; track c.Code) {<option [value]="c.Code">{{ c.CodeDesc }}</option>}</select>
          @if (e['country']) {<span class="err">Required</span>}</div>

        <div class="field"><label>ID type <span class="req">*</span></label>
          <select [(ngModel)]="f.idType"><option value="">-Select-</option>@for (i of idTypes; track i.Code) {<option [value]="i.Code">{{ i.CodeDesc }}</option>}</select>
          @if (e['idType']) {<span class="err">Required</span>}</div>
        <div class="field"><label>ID number <span class="req">*</span></label>
          <input [(ngModel)]="f.idNumber" />@if (e['idNumber']) {<span class="err">Required</span>}</div>
        <div class="field"><label>Occupation @if (customerType==='1') {<span class="req">*</span>}</label>
          <select [(ngModel)]="f.occupation"><option value="">-Select-</option>@for (o of occupations; track o.Code) {<option [value]="o.Code">{{ o.CodeDesc }}</option>}</select>
          @if (e['occupation']) {<span class="err">Required</span>}</div>
        <div class="field"><label>TIN (optional)</label><input [(ngModel)]="f.tin" /></div>
      </div>
    </div>

    <div class="card">
      <h3>📞 Contact</h3>
      <div class="grid g3">
        <div class="field"><label>Code</label>
          <select [(ngModel)]="f.mobileCode"><option value="">+</option>@for (c of mobileCodes; track c.Code) {<option [value]="c.Code">+{{ c.CodeDesc }}</option>}</select></div>
        <div class="field"><label>Mobile number <span class="req">*</span></label>
          <input [(ngModel)]="f.mobile" inputmode="numeric" maxlength="10" digits />@if (e['mobile']) {<span class="err">Valid mobile required</span>}</div>
        <div class="field"><label>Email <span class="req">*</span></label>
          <input type="email" [(ngModel)]="f.email" />@if (e['email']) {<span class="err">Valid email required</span>}</div>
      </div>
    </div>

    <div class="card">
      <h3>🏠 Address</h3>
      <div class="grid g3">
        <div class="field"><label>Region <span class="req">*</span></label>
          <select [(ngModel)]="f.region" (change)="regionChanged()"><option value="">-Select-</option>@for (r of regions; track r.Code) {<option [value]="r.Code">{{ r.CodeDesc }}</option>}</select>
          @if (e['region']) {<span class="err">Required</span>}</div>
        <div class="field"><label>City / district <span class="req">*</span></label>
          <select [(ngModel)]="f.city"><option value="">-Select-</option>@for (c of cities; track c.Code) {<option [value]="c.Code">{{ c.CodeDesc }}</option>}</select>
          @if (e['city']) {<span class="err">Required</span>}</div>
        <div class="field"><label>Postal code</label><input [(ngModel)]="f.pin" maxlength="10" /></div>
        <div class="field span2"><label>Address line 1 <span class="req">*</span></label>
          <input [(ngModel)]="f.address1" />@if (e['address1']) {<span class="err">Required</span>}</div>
        <div class="field"><label>Address line 2</label><input [(ngModel)]="f.address2" /></div>
      </div>
    </div>

    <div class="row end">
      <button class="btn ghost" (click)="router.navigate(['/quote/premium'])">← Back</button>
      <button class="btn lg" [disabled]="saving" (click)="save()">@if (saving) {<span class="spinner"></span>} Save &amp; continue →</button>
    </div>
  </div>`,
})
export class CustomerComponent implements OnInit {
  quoteNo = ''; customerType = '1'; saving = false; maxDob = yearsAgo(18); today = new Date(); todayYear = new Date().getFullYear(); minYear = new Date().getFullYear() - 100;
  e: Record<string, boolean> = {};
  titles: any[] = []; genders: any[] = []; countries: any[] = []; occupations: any[] = []; businessTypes: any[] = [];
  mobileCodes: any[] = []; idTypes: any[] = []; regions: any[] = []; cities: any[] = [];
  f: any = { title: '', name: '', gender: '', dob: null as Date | null, country: '', idType: '', idNumber: '', occupation: '', tin: '', businessType: '',
    mobileCode: '', mobile: '', email: '', region: '', city: '', pin: '', address1: '', address2: '' };

  constructor(private mtp: MtpService, private s: SessionService, private ui: UiService, public router: Router) {}

  ngOnInit() {
    this.quoteNo = this.s.quoteNo!;
    this.mtp.titles().subscribe((d: any) => this.titles = d?.Result ?? []);
    this.mtp.genders().subscribe((d: any) => this.genders = d?.Result ?? []);
    this.mtp.occupations().subscribe((d: any) => this.occupations = d?.Result ?? []);
    this.mtp.countries().subscribe((d: any) => this.countries = d?.Result ?? []);
    this.mtp.mobileCodes().subscribe((d: any) => { this.mobileCodes = d?.Result ?? []; this.prefillContact(); });
    this.loadIdTypes();
    const ref = this.s.customerReferenceNo;
    if (ref) this.mtp.getCustomer(ref).subscribe((d: any) => this.fill(d?.Result));
    else this.prefillContact();
  }

  private prefillContact() {
    // what was typed on the risk page and verified by OTP
    const rc = this.s.getJson('riskContact');
    if (!rc) return;
    if (!this.f.mobile) this.f.mobile = rc.mobile ?? '';
    if (!this.f.mobileCode) this.f.mobileCode = rc.code ?? '';
    if (!this.f.name) this.f.name = rc.name ?? '';
    if (!this.f.email) this.f.email = rc.email ?? '';
  }

  private fill(raw: any) {
    const c = Array.isArray(raw) ? raw[0] : raw;
    if (!c) return;
    this.customerType = String(c.PolicyHolderType ?? c.CustomerType ?? '1');
    Object.assign(this.f, {
      title: c.Title ?? '', name: c.ClientName ?? '', gender: c.Gender ?? '', dob: parseDate(c.DobOrRegDate),
      country: c.Country && c.Country !== 'UGX' ? c.Country : (c.Nationality ?? ''), idType: c.IdType ?? '', idNumber: c.IdNumber ?? '',
      occupation: c.Occupation ?? '', tin: c.VrTinNo ?? '', businessType: c.BusinessType ?? '', mobileCode: c.MobileCode1 ?? this.f.mobileCode,
      mobile: c.MobileNo1 ?? this.f.mobile, email: c.Email1 ?? '', region: c.StateCode ?? '', city: c.CityCode ?? '', pin: c.PinCode ?? '',
      address1: c.Address1 && c.Address1 !== 'address' ? c.Address1 : '', address2: c.Address2 ?? '',
    });
    this.loadIdTypes();
    if (this.f.country) {
      this.mtp.regions(this.f.country).subscribe((d: any) => {
        this.regions = d?.Result ?? [];
        if (this.f.region) this.mtp.cities(this.f.country, this.f.region).subscribe((x: any) => this.cities = x?.Result ?? []);
      });
    }
    if (this.customerType !== '1') this.loadBusinessTypes();
  }

  loadBusinessTypes() { this.mtp.businessTypes().subscribe((d: any) => this.businessTypes = d?.Result ?? []); }
  currentTitles() { return this.titles.filter(t => this.customerType === '1' ? t.TitleType === 'I' : t.TitleType !== 'I'); }
  loadIdTypes() { const t = this.customerType; this.mtp.idTypes(t).subscribe((d: any) => { if (t === this.customerType) this.idTypes = d?.Result ?? []; }); }
  typeChanged() { this.f.title = ''; this.f.idType = ''; this.loadIdTypes(); if (this.customerType !== '1') this.loadBusinessTypes(); }
  countryChanged() { this.f.region = ''; this.f.city = ''; this.regions = []; this.cities = []; if (this.f.country) this.mtp.regions(this.f.country).subscribe((d: any) => this.regions = d?.Result ?? []); }
  regionChanged() { this.f.city = ''; this.cities = []; if (this.f.region) this.mtp.cities(this.f.country, this.f.region).subscribe((d: any) => this.cities = d?.Result ?? []); }

  private validate() {
    const f = this.f; const e: Record<string, boolean> = {}; const ind = this.customerType === '1';
    if (!f.name.trim()) e['name'] = true;
    if (ind && !f.gender) e['gender'] = true;
    if (ind && !f.dob) e['dob'] = true;
    if (!f.country) e['country'] = true;
    if (!f.idType) e['idType'] = true;
    if (!String(f.idNumber).trim()) e['idNumber'] = true;
    if (ind && !f.occupation) e['occupation'] = true;
    if (!/^[0-9]{7,10}$/.test(f.mobile)) e['mobile'] = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e['email'] = true;
    if (!f.region) e['region'] = true;
    if (!f.city) e['city'] = true;
    if (!String(f.address1).trim()) e['address1'] = true;
    this.e = e; return !Object.keys(e).length;
  }

  save() {
    if (!this.validate()) { this.ui.warn('Please complete the highlighted fields'); return; }
    const f = this.f; const c = this.s.ctx;
    const mobileDesc = this.mobileCodes.find(m => m.Code == f.mobileCode)?.CodeDesc ?? f.mobileCode;
    const body = {
      BrokerBranchCode: c.brokerBranchCode, CustomerReferenceNo: this.s.customerReferenceNo, InsuranceId: c.insuranceId, BranchCode: c.branchCode,
      ProductId: this.s.ctx.productId, AppointmentDate: '', Address1: f.address1, Address2: f.address2 || null,
      BusinessType: this.customerType === '2' ? (f.businessType || '1') : '1', CityCode: f.city,
      CityName: this.cities.find(x => x.Code == f.city)?.CodeDesc ?? null, ClientName: f.name, Clientstatus: 'Y', CreatedBy: c.loginId,
      DobOrRegDate: fmtDate(f.dob), Email1: f.email, Email2: null, Email3: null, Fax: null, Gender: f.gender || null, IdNumber: f.idNumber,
      IdType: f.idType, IsTaxExempted: 'N', Language: '1', MobileNo1: f.mobile, MobileNo2: null, MobileNo3: null, Nationality: f.country,
      Country: f.country, Occupation: f.occupation || null, Placeofbirth: 'Chennai', PolicyHolderType: this.customerType,
      PolicyHolderTypeid: f.idType, PreferredNotification: 'Sms', RegionCode: '01', MobileCode1: f.mobileCode, WhatsappCode: f.mobileCode,
      MobileCodeDesc1: mobileDesc, WhatsappDesc: '1', WhatsappNo: f.mobile, StateCode: f.region,
      StateName: this.regions.find(x => x.Code == f.region)?.CodeDesc ?? null, Status: 'Y', ClientStatus: 'Y', Street: f.address1,
      Type: 'b2c', TaxExemptedId: null, TelephoneNo1: '', PinCode: f.pin || null, TelephoneNo2: null, TelephoneNo3: null, Title: f.title || null,
      VrTinNo: f.tin || null, SaveOrSubmit: 'Submit', CustomerType: this.customerType,
      QuoteNo: this.quoteNo, RequestReferenceNo: this.s.quoteReferenceNo,
    };
    this.saving = true;
    this.mtp.saveCustomer(body).subscribe({
      next: (d: any) => {
        this.saving = false;
        if (this.ui.hasErrors(d)) { this.ui.showErrors(d, 'Please check your details'); return; }
        if (d?.Result?.SuccessId) this.s.set('customerReferenceNo', d.Result.SuccessId);
        this.router.navigate(['/quote/documents']);
      },
      error: () => this.saving = false,
    });
  }
}
