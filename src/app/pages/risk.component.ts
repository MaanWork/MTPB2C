import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DigitsDirective, PlateDirective } from '../shared/input.directives';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin, of, Observable } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { MtpService } from '../core/mtp.service';
import { SessionService } from '../core/session.service';
import { ConfigService } from '../core/config.service';
import { UiService } from '../core/ui.service';
import { SelectComponent } from '../shared/select.component';
import { OtpDialogComponent } from '../shared/otp-dialog.component';
import { StepperComponent } from '../shared/stepper.component';
import { CalendarModule } from 'primeng/calendar';
import { fmtDate, money, parseDate, yearsAgo } from '../core/utils';

const TITLE_PREFIXES = [
  ['DR.', 'DR'], ['DR ', 'DR'], ['PROF.', 'PROF'], ['PROF ', 'PROF'], ['REV.', 'REV'], ['MRS.', 'MRS'], ['MRS ', 'MRS'],
  ['MR.', 'MR'], ['MR ', 'MR'], ['MS.', 'MS'], ['MS ', 'MS'], ['MISS.', 'MISS'], ['MISS ', 'MISS'],
];

@Component({
  selector: 'app-risk',
  standalone: true,
  imports: [SelectComponent, OtpDialogComponent, CommonModule, FormsModule, CalendarModule, DigitsDirective, PlateDirective, StepperComponent],
  template: `
  <div class="al-page"><div class="al-container al-compact">
    <div class="al-qhead">
      <div><span class="al-eyebrow">Motor Third Party quote</span><h1>Tell us about your vehicle</h1></div>
      <app-stepper [current]="0" />
    </div>

    <div class="al-quote-grid">
      <div class="al-stack">
        <!-- 1 · vehicle lookup + details -->
        <section class="al-card">
          <div class="al-card-hd"><span class="al-card-num">1</span><h3>Vehicle</h3></div>
          <div class="al-card-bd">
            <div class="al-lookup">
              <div class="al-field">
                <label class="al-label" for="qreg">Registration number<span class="al-req">*</span></label>
                <input id="qreg" class="al-input al-plate" [(ngModel)]="searchRegNo" plate maxlength="15" autocapitalize="characters" (keyup.enter)="search()" />
              </div>
              <div class="al-field">
                <label class="al-label" for="plan">Plan type</label>
                <app-select inputId="plan" [(ngModel)]="searchPlanType" [options]="planTypes" placeholder="Select plan" />
              </div>
              <button class="al-btn al-btn-secondary" [disabled]="vrnLoading" (click)="search()">Search</button>
            </div>
            @if (vrnLoading) { <div class="al-loading"><span class="al-spin"></span>Fetching vehicle details&hellip;</div> }
            @if (vrnDone && !vrnNoData && !vrnLoading) {
              <div class="al-vehrow">
                <span class="al-plate-chip">{{ vrnVehicleNo || registrationNo }}</span>
                <div class="vm"><b>{{ makeDesc }} {{ modelDesc }}</b><span>Not yours? Change the plate and search again.</span></div>
                <span class="al-badge al-badge-ok"><svg class="al-i" viewBox="0 0 24 24" style="width:14px;height:14px;stroke-width:3"><path d="M20 6 9 17l-5-5"/></svg>Vehicle found</span>
              </div>
            }
            @if (vrnDone && vrnNoData && !vrnLoading) {
              <div class="al-banner-err"><svg class="al-i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v6"/><path d="M12 17h.01"/></svg><span>{{ vrnError || "We couldn't find that number plate. You can enter the details below, or call +256 39 2177281." }}</span></div>
            }
            <div class="al-grid al-grid-4" [style.opacity]="vrnLoading ? .5 : 1">
              <div class="al-field"><label class="al-label" for="f-make">Make<span class="al-req">*</span></label>
                <app-select inputId="f-make" [(ngModel)]="make" [options]="makes" placeholder="Select make" [filled]="vrnFrozen && !!make" [error]="!!errors['make']" [disabled]="vrnFrozen && !!make" (changed)="onMakeChange()" />
                @if (errors['make']) { <span class="al-err">Make is required</span> }</div>
              <div class="al-field"><label class="al-label" for="f-model">Model<span class="al-req">*</span></label>
                <app-select inputId="f-model" [(ngModel)]="model" [options]="models" placeholder="Select model" [filled]="vrnFrozen && !!model" [error]="!!errors['model']" [disabled]="vrnFrozen && !!model" (changed)="onModelChange()" />
                @if (errors['model']) { <span class="al-err">Model is required</span> }</div>
              <div class="al-field"><label class="al-label" for="f-body">Body type<span class="al-req">*</span></label>
                <app-select inputId="f-body" [(ngModel)]="bodyType" [options]="bodyTypes" placeholder="Choose" [error]="!!errors['bodyType']" />
                @if (errors['bodyType']) { <span class="al-err">Body type is required</span> }</div>
              <div class="al-field"><label class="al-label" for="f-cc">Engine (cc)<span class="al-req">*</span></label>
                <input id="f-cc" class="al-input" [class.is-filled]="vrnFrozen && !!engineCapacity" [class.is-error]="errors['engineCapacity']" [(ngModel)]="engineCapacity" inputmode="numeric" placeholder="e.g. 1500" [readonly]="vrnFrozen && !!engineCapacity" />
                @if (errors['engineCapacity']) { <span class="al-err">Engine capacity is required</span> }</div>
            </div>
            <p class="al-help" style="margin:8px 0 0">Make, model and engine come from the registration record when it is found. Please choose the body type.</p>
          </div>
        </section>

        <!-- 2 · customer -->
        <section class="al-card">
          <div class="al-card-hd"><span class="al-card-num">2</span><h3>Customer information</h3></div>
          <div class="al-card-bd">
            <div class="al-grid al-grid-3">
              <div class="al-field"><label class="al-label" for="c-type">Customer type<span class="al-req">*</span></label>
                <app-select inputId="c-type" [(ngModel)]="customerType" [options]="typeOptions" label="label" value="value" [filter]="false" (changed)="onTypeChange()" /></div>
              <div class="al-field al-span-2"><label class="al-label" for="d-name">{{ customerType === '1' ? 'Customer name' : 'Company name' }}<span class="al-req">*</span></label>
                <div class="al-combo">
                  <app-select ariaLabel="Title" [(ngModel)]="titleValue" [options]="currentTitles()" placeholder="Title" [filter]="false" />
                  <input id="d-name" class="al-input" [class.is-filled]="vrnFrozen && !!clientName" [class.is-error]="errors['clientName']" [(ngModel)]="clientName" placeholder="Full name" [disabled]="vrnFrozen && !!clientName" />
                </div>
                @if (errors['clientName']) { <span class="al-err">Name is required</span> }</div>
              <div class="al-field"><label class="al-label" for="c-mob">Mobile number<span class="al-req">*</span></label>
                <div class="al-combo">
                  <app-select ariaLabel="Country code" [(ngModel)]="mobileCode" [options]="codeOptions" label="label" placeholder="+" />
                  <input id="c-mob" class="al-input" [class.is-error]="errors['mobileNo']" [(ngModel)]="mobileNo" inputmode="numeric" maxlength="9" digits placeholder="7XX XXX XXX" />
                </div>
                @if (errors['mobileNo']) { <span class="al-err">Enter 9 digits, starting with 7</span> }</div>
              <div class="al-field"><label class="al-label">{{ customerType === '1' ? 'Date of birth' : 'Registration date' }}</label>
                <p-calendar [(ngModel)]="dob" name="dob" dateFormat="dd/mm/yy" [showIcon]="true" [monthNavigator]="true" [yearNavigator]="true" [class.is-error]="errors['dob']"
                  [yearRange]="customerType === '1' ? minYear + ':' + maxDob.getFullYear() : minYear + ':' + todayYear"
                  [maxDate]="customerType === '1' ? maxDob : today" [defaultDate]="customerType === '1' ? maxDob : today"
                  [showButtonBar]="true" [readonlyInput]="false" placeholder="dd/mm/yyyy" appendTo="body" styleClass="w100" inputStyleClass="w100" />
                @if (errors['dob']) { <span class="al-err">Must be 18 or older</span> }</div>
              <div class="al-field"><label class="al-label" for="email">Email</label>
                <input id="email" class="al-input" [class.is-error]="errors['emailId']" [(ngModel)]="emailId" type="email" inputmode="email" placeholder="name@example.com" />
                @if (errors['emailId']) { <span class="al-err">Enter a valid email, like name&#64;example.com</span> }</div>
              <div class="al-field"><label class="al-label" for="c-idt">ID type<span class="al-req">*</span></label>
                <app-select inputId="c-idt" [(ngModel)]="idType" [options]="idTypes" placeholder="Choose" [error]="!!errors['idType']" />
                @if (errors['idType']) { <span class="al-err">ID type is required</span> }</div>
              <div class="al-field al-span-2"><label class="al-label" for="c-idn">ID number<span class="al-req">*</span></label>
                <input id="c-idn" class="al-input" [class.is-error]="errors['idNumber']" [(ngModel)]="idNumber" placeholder="ID or passport number" />
                @if (errors['idNumber']) { <span class="al-err">ID number is required</span> }</div>
            </div>
            <p class="al-help" style="margin:8px 0 0">Customer name comes from the registration record; change it if needed. We may send a one-time code to the mobile number before you pay.</p>
          </div>
        </section>

        <div class="al-actions">
          <button class="al-btn al-btn-ghost" (click)="goBack()">← Back</button>
          <button class="al-btn al-btn-primary" [disabled]="saving" (click)="save()">@if (saving) { <span class="spinner"></span> } {{ proceedLabel }}<svg class="al-i" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg></button>
        </div>
        @if (saving) { <p class="al-help" style="text-align:right;margin:0">{{ stage }}</p> }
      </div>

      <aside class="al-sticky">
        <div class="al-card al-premium">
          <div class="al-card-bd">
            <span class="al-label" style="color:var(--ink-muted)">premium for</span>
            <div>@if (vrnVehicleNo || registrationNo) { <span class="al-plate-chip sm">{{ vrnVehicleNo || registrationNo }}</span> } @else { <span class="al-help">Search your number plate</span> }</div>
            @if (vrnDone && !vrnNoData && vrnAmount) {
              <div class="amt">{{ amountLabel }}</div>
              <div class="per">{{ vrnService || 'Motor Third Party' }}</div>
              <p class="al-help" style="margin:12px 0 0">Indicative. The final price is shown before you pay.</p>
            } @else {
              <div class="per" style="margin-top:12px">Motor Third Party</div>
              <p class="al-help" style="margin:12px 0 0">Your price appears here once we find your vehicle.</p>
            }
          </div>
        </div>
        <p class="al-foot">MTP covers injury to other people and damage to their property, not your own vehicle. Terms, conditions and exclusions apply.</p>
        <p class="al-foot">Need help? Call +256 39 2177281 or WhatsApp +256 759 478 181.</p>
      </aside>
    </div>
  </div></div>

  @if (showOtp) { <app-otp-dialog [contact]="otpContact" (verified)="otpDone()" (closed)="showOtp=false" /> }

  <div class="al-mbar">
    <div>@if (vrnVehicleNo || registrationNo) { <span class="al-plate-chip sm">{{ vrnVehicleNo || registrationNo }}</span> }<span class="lbl">Premium</span><b>{{ amountLabel || '—' }}</b></div>
    <button class="al-btn al-btn-primary" [disabled]="saving" (click)="save()">@if (saving) { <span class="spinner"></span> } {{ proceedLabel }}</button>
  </div>`,
})
export class RiskComponent implements OnInit {
  // lookups
  planTypes: any[] = []; bodyTypes: any[] = []; makes: any[] = []; models: any[] = [];
  titles: any[] = []; mobileCodes: any[] = []; idTypes: any[] = [];
  // search
  searchRegNo = ''; searchPlanType: any = 'M';
  vrnLoading = false; vrnDone = false; vrnNoData = false; vrnError = ''; vrnFrozen = false;
  vrnAmount = ''; vrnService = ''; vrnVehicleNo = ''; vrnPremiumAmount: string | null = null;
  // customer
  customerType: any = '1'; titleValue = ''; clientName = ''; mobileCode = ''; mobileNo = ''; dob: Date | null = null; idType = ''; idNumber = ''; emailId = '';
  // vehicle
  registrationNo = ''; make = ''; makeDesc = ''; model = ''; modelDesc = ''; bodyType = ''; engineCapacity = '';
  planType: any = null;
  typeOptions = [{ value: '1', label: 'Individual' }, { value: '2', label: 'Company' }];
  get codeOptions() { return this.mobileCodes.map(c => ({ Code: c.Code, label: '+' + c.CodeDesc })); }
  // state
  errors: Record<string, boolean> = {}; saving = false; stage = '';
  quoteReferenceNo: string | null = null; customerReferenceNo: string | null = null;
  maxDob = yearsAgo(18); today = new Date(); todayYear = new Date().getFullYear(); minYear = new Date().getFullYear() - 100;

  constructor(
    private mtp: MtpService, private s: SessionService, private cfg: ConfigService, private ui: UiService, public router: Router,
  ) {}


  ngOnInit() {
    this.quoteReferenceNo = this.s.quoteReferenceNo;
    this.customerReferenceNo = this.s.customerReferenceNo;
    this.mtp.planTypes().subscribe((d: any) => this.planTypes = d?.Result ?? []);
    this.mtp.bodyTypes().subscribe((d: any) => this.bodyTypes = d?.Result ?? []);
    this.mtp.titles().subscribe((d: any) => this.titles = d?.Result ?? []);
    this.mtp.mobileCodes().subscribe((d: any) => {
      this.mobileCodes = d?.Result ?? [];
      if (!this.mobileCode) this.mobileCode = this.mobileCodes.find(c => c.CodeDesc == this.cfg.cfg.DefaultMobileCode)?.Code ?? '';
    });
    this.loadIdTypes();
    this.mtp.makes().subscribe((d: any) => {
      this.makes = d?.Result ?? [];
      // everything that depends on the makes list runs once it is here (resume of a saved quote)
      if (this.quoteReferenceNo) this.restore();
      else {
        const pre = this.s.get('prefillReg');
        if (pre) { this.s.remove('prefillReg'); this.searchRegNo = pre; this.search(); }
      }
    });
    if (this.customerReferenceNo) this.restoreCustomer();
  }

  // ── lookups ──
  loadIdTypes() {
    const want = this.customerType;
    this.mtp.idTypes(want).subscribe((d: any) => { if (want === this.customerType) this.idTypes = d?.Result ?? []; });
  }
  currentTitles() {
    return this.titles.filter(t => this.customerType === '1' ? t.TitleType === 'I' : t.TitleType !== 'I');
  }
  onTypeChange() {
    this.titleValue = ''; this.idType = ''; this.errors['idType'] = false; this.errors['dob'] = false;
    this.loadIdTypes();
    if (this.customerType !== '1') this.titleValue = this.currentTitles()[0]?.Code ?? '';
  }
  onMakeChange() {
    this.model = ''; this.models = []; this.modelDesc = '';
    const m = this.makes.find(x => x.Code === this.make);
    this.makeDesc = m?.CodeDesc ?? '';
    if (this.make) this.mtp.models(this.make).subscribe((d: any) => this.models = d?.Result ?? []);
  }
  onModelChange() { this.modelDesc = this.models.find(x => x.Code === this.model)?.CodeDesc ?? ''; }

  // ── VRN search ──
  /** A new registration number starts a fresh quote: clear the vehicle, customer, errors and any saved quote references. */
  private resetAll() {
    Object.assign(this, {
      customerType: '1', titleValue: '', clientName: '', mobileNo: '', dob: null, idType: '', idNumber: '', emailId: '',
      make: '', makeDesc: '', model: '', modelDesc: '', bodyType: '', engineCapacity: '', models: [],
      errors: {}, saving: false, stage: '', quoteReferenceNo: null, customerReferenceNo: null, showOtp: false,
    });
    this.mobileCode = this.mobileCodes.find(c => c.CodeDesc == this.cfg.cfg.DefaultMobileCode)?.Code ?? '';
    this.s.resetQuote();
  }

  search() {
    const val = this.searchRegNo.trim().toUpperCase();
    if (val.length < 3) { this.ui.warn('Registration number', 'Enter at least 3 characters.'); return; }
    this.resetAll();
    this.registrationNo = val;
    if (this.searchPlanType) this.planType = this.searchPlanType;
    Object.assign(this, { vrnLoading: true, vrnDone: false, vrnNoData: false, vrnFrozen: false, vrnError: '', vrnAmount: '', vrnService: '', vrnVehicleNo: '' });
    this.mtp.validateVrn(val, this.searchPlanType).subscribe({
      next: (d: any) => {
        this.vrnLoading = false; this.vrnDone = true;
        if (d?.ErrorMessage?.length) { this.vrnError = d.ErrorMessage[0].Message; this.vrnNoData = true; }
        else if (d?.Result?.returnCode === 0) this.populate(d.Result);
        else this.vrnNoData = true;
      },
      error: () => { this.vrnLoading = false; this.vrnDone = true; this.vrnNoData = true; },
    });
  }
  /** The VRN service returns a sentence ("Pay 45,544 UGX for;"); show it as "UGX 45,544". */
  get amountLabel(): string {
    const n = String(this.vrnAmount ?? '').match(/[\d,]+(\.\d+)?/); if (!n) return String(this.vrnAmount ?? '');
    const c = String(this.vrnAmount).match(/\b[A-Z]{3}\b/);
    return `${c ? c[0] : 'UGX'} ${money(n[0])}`;
  }
  private populate(r: any) {
    this.vrnAmount = r.amount ?? ''; this.vrnService = r.service ?? ''; this.vrnVehicleNo = r.vehicleNo ?? this.registrationNo;
    const m = String(r.amount ?? '').match(/[\d,]+(\.\d+)?/);
    this.vrnPremiumAmount = m ? m[0].replace(/,/g, '') : null;
    if (r.name) this.parseName(r.name);
    if (r.engineSize) this.engineCapacity = r.engineSize;
    if (r.customerReferenceNo) {
      this.customerReferenceNo = r.customerReferenceNo;
      this.s.set('customerReferenceNo', r.customerReferenceNo);
      this.restoreCustomer();
    }
    const found = this.makes.find(x => String(x.CodeDesc).toUpperCase() === String(r.make ?? '').toUpperCase());
    if (!found) { this.vrnFrozen = true; return; }
    this.make = found.Code; this.makeDesc = found.CodeDesc;
    this.mtp.models(this.make).subscribe({
      next: (md: any) => {
        this.models = md?.Result ?? [];
        const me = this.models.find(x => String(x.CodeDesc).toUpperCase() === String(r.model ?? '').toUpperCase());
        if (me) { this.model = me.Code; this.modelDesc = me.CodeDesc; }
        this.vrnFrozen = true;
      },
      error: () => this.vrnFrozen = true,
    });
  }
  private parseName(full: string) {
    const up = full.trim().toUpperCase();
    for (const [prefix, code] of TITLE_PREFIXES) {
      if (up.startsWith(prefix)) {
        if (this.titles.some(t => t.Code === code)) this.titleValue = code;
        this.clientName = full.substring(prefix.length).trim(); return;
      }
    }
    this.clientName = full.trim();
  }

  // ── resume an existing quote / customer ──
  private restoreCustomer() {
    this.mtp.getCustomer(this.customerReferenceNo!).subscribe((d: any) => {
      const raw = d?.Result; const c = Array.isArray(raw) ? raw[0] : raw;
      if (!c) return;
      this.customerType = String(c.PolicyHolderType ?? c.CustomerType ?? '1');
      this.clientName = c.ClientName ?? c.CustomerName ?? this.clientName;
      this.mobileNo = String(c.MobileNo1 ?? this.mobileNo ?? '').replace(/\D/g, '').slice(-9); this.mobileCode = c.MobileCode1 ?? this.mobileCode;
      this.emailId = c.Email1 ?? ''; this.dob = parseDate(c.DobOrRegDate);
      this.titleValue = c.Title ?? ''; this.idType = c.IdType ?? ''; this.idNumber = c.IdNumber ?? '';
      this.loadIdTypes();
    });
  }
  private restore() {
    this.mtp.getMotor(this.quoteReferenceNo!).subscribe((resp: any) => {
      const raw = resp?.Result; const d = Array.isArray(raw) ? raw[0] : raw;
      if (!d) return;
      this.registrationNo = d.Registrationnumber ?? ''; this.searchRegNo = this.registrationNo;
      this.engineCapacity = d.EngineCapacity ?? '';
      const sec = d.SectionId ?? d.Insurancetype; this.planType = Array.isArray(sec) ? sec[0] : sec;
      this.bodyType = d.VehicleTypeId ?? d.VehicleType ?? '';
      const same = (a: any, b: any) => a != null && b != null && String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
      const makeVal = d.VehiclemakeId ?? d.Vehiclemake ?? null;
      if (makeVal != null && makeVal !== '') {
        let mk = this.makes.find(m => same(m.Code, makeVal) || same(m.CodeDesc, makeVal) || same(m.CodeDesc, d.Vehiclemake));
        if (!mk) { mk = { Code: String(makeVal), CodeDesc: String(d.Vehiclemake ?? makeVal) }; this.makes = [...this.makes, mk]; }
        this.make = mk.Code; this.makeDesc = mk.CodeDesc;
        this.mtp.models(this.make).subscribe((md: any) => {
          this.models = md?.Result ?? [];
          const modelVal = d.VehcilemodelId ?? d.Vehcilemodel ?? d.VehicleModel ?? null;
          if (modelVal == null || modelVal === '') return;
          let mo = this.models.find(m => same(m.Code, modelVal) || same(m.CodeDesc, modelVal) || same(m.CodeDesc, d.Vehcilemodel ?? d.VehicleModel));
          if (!mo) { mo = { Code: String(modelVal), CodeDesc: String(d.Vehcilemodel ?? d.VehicleModel ?? modelVal) }; this.models = [...this.models, mo]; }
          this.model = mo.Code; this.modelDesc = mo.CodeDesc;
        });
      }
    });
  }

  // ── validation ──
  private validate(): boolean {
    const e: Record<string, boolean> = {};
    if (!this.registrationNo) e['registrationNo'] = true;
    if (!this.clientName.trim()) e['clientName'] = true;
    if (!/^7[0-9]{8}$/.test(this.mobileNo)) e['mobileNo'] = true;
    if (this.customerType === '1' && this.dob && this.dob > this.maxDob) e['dob'] = true;
    if (!this.idType) e['idType'] = true;
    if (!this.idNumber.trim()) e['idNumber'] = true;
    if (!this.make) e['make'] = true;
    if (!this.model) e['model'] = true;
    if (!this.bodyType) e['bodyType'] = true;
    if (!String(this.engineCapacity).trim()) e['engineCapacity'] = true;
    if (this.emailId.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.emailId.trim())) e['emailId'] = true;
    this.errors = e;
    return !Object.keys(e).length;
  }

  // ── save → calc → view/calc → updatefactorrate → buypolicy → premium ──
  save() {
    if (!this.registrationNo && this.searchRegNo) this.registrationNo = this.searchRegNo.trim().toUpperCase();
    if (!this.validate()) { this.ui.warn('Please fill all mandatory fields'); return; }
    const c = this.s.ctx; const cfg = this.cfg.cfg;
    const start = fmtDate(new Date())!;
    const endD = new Date(); endD.setFullYear(endD.getFullYear() + 1);
    const end = fmtDate(endD)!;
    const mobileDesc = this.mobileCodes.find(m => m.Code == this.mobileCode)?.CodeDesc ?? this.mobileCode;

    const customer = {
      BrokerBranchCode: c.brokerBranchCode, CustomerReferenceNo: this.customerReferenceNo ?? null, InsuranceId: c.insuranceId,
      BranchCode: c.branchCode, ProductId: cfg.ProductId, AppointmentDate: null, Address1: 'address', Address2: null, BusinessType: null,
      CityCode: '2', CityName: 'EAST MOYO', ClientName: this.clientName, Clientstatus: 'Y', CreatedBy: c.loginId,
      DobOrRegDate: fmtDate(this.dob), ExpiryDate: null, Email1: this.emailId.trim() || null, Email2: null, Email3: null, Fax: null, Gender: 'M',
      IdNumber: this.idNumber, IdType: this.idType, IsTaxExempted: 'N', Language: '1', MobileNo1: this.mobileNo, MobileNo2: null, MobileNo3: null,
      Nationality: null, NationalityName: null, Country: 'UGX', CountryName: 'Uganda', Occupation: '20', OtherOccupation: null,
      Placeofbirth: 'Chennai', PolicyHolderType: this.customerType, PolicyHolderTypeid: this.idType, PreferredNotification: 'Mail',
      RegionCode: '1', MobileCode1: this.mobileCode, WhatsappCode: null, MobileCodeDesc1: '1', WhatsappDesc: '1', WhatsappNo: null,
      StateCode: '1', StateName: 'ABIM', Status: 'Y', Street: 'Add1', Type: null, TaxExemptedId: null, TelephoneNo1: null, PinCode: null,
      TelephoneNo2: null, TelephoneNo3: null, Title: this.titleValue || null, VrTinNo: null, SaveOrSubmit: 'Submit', MiddleName: null,
      LastName: null, Zone: '1', SocioProfessionalCategory: null, Activities: null, CustomerAsInsurer: null, MaritalStatus: 'Single',
      VipFlag: null, RiskAssessmentDate: null, PhoneNoCode: null, CustomerType: this.customerType, IndustryType: null, IndustryTypeId: null,
      WealthSource: null, WealthSourceId: null, ComplianceStatus: null, ComplianceStatusId: null, LegalStructure: null, LegalStructureId: null,
      Owners: null, OwnersId: null,
    };

    this.saving = true; this.stage = 'Saving customer…';
    const fail = (msg: string) => { this.saving = false; this.ui.error(msg); };

    this.mtp.saveCustomer(customer).subscribe({
      next: (cd: any) => {
        if (!cd?.Result?.SuccessId) { this.saving = false; this.ui.showErrors(cd, 'Customer not saved') || this.ui.error('Customer not saved'); return; }
        const custRef = cd.Result.SuccessId;
        this.s.set('customerReferenceNo', custRef);
        this.stage = 'Saving vehicle…';
        const motor: any = {
          CustomerName: this.clientName, LoginId: c.loginId, SubUserType: null, UserType: c.userType, ApplicationId: '1',
          CustomerReferenceNo: custRef, RequestReferenceNo: this.quoteReferenceNo ?? null, VehicleId: '1', CreatedBy: c.loginId,
          InsuranceId: c.insuranceId, BranchCode: c.branchCode, BrokerBranchCode: c.brokerBranchCode, AgencyCode: c.agencyCode,
          ProductId: cfg.ProductId, SavedFrom: 'SQ', SumInsured: '1', MobileCode: this.mobileCode, MobileNumber: this.mobileNo,
          Chassisnumber: this.registrationNo, Insurancetype: this.planType, NcdYn: 'N', InsuranceClass: this.planType,
          Vehiclemake: this.makeDesc, VehiclemakeId: this.make, VehicleModel: this.modelDesc, VehcilemodelId: this.model,
          VehicleType: this.bodyTypes.find(b => b.Code === this.bodyType)?.CodeDesc ?? null, VehicleTypeId: this.bodyType,
          Registrationnumber: this.registrationNo, EngineCapacity: this.engineCapacity, ImportYN: 'N',
          PolicyStartDate: start, PolicyEndDate: end, CustomerCode: null, BdmCode: null, BdmName: null, BrokerCode: null,
          SourceTypeId: null, SourceType: null, SourceCode: null, ExchangeRate: '1', Currency: c.currencyId, HavePromoCode: 'N',
          SearchFromApi: false, Gpstrackinginstalled: 'N', SectionId: [cfg.SectionId], ManufactureYear: String(new Date().getFullYear()),
          LoanAmount: this.vrnPremiumAmount ?? null,
        };
        this.mtp.saveMotor(motor).subscribe({
          next: (md: any) => {
            if (!md?.Result?.length) { this.saving = false; this.ui.showErrors(md, 'Vehicle not saved') || this.ui.error('Vehicle not saved'); return; }
            const first = md.Result[0];
            this.quoteReferenceNo = first.RequestReferenceNo;
            this.s.set('quoteReferenceNo', this.quoteReferenceNo);
            this.s.set('customerReferenceNo', first.CustomerReferenceNo ?? custRef);
            this.s.setJson('vehicleDetailsList', md.Result);
            // contact captured here is what the OTP is sent to later
            this.s.setJson('riskContact', { code: this.mobileCode, codeDesc: mobileDesc, mobile: this.mobileNo, name: this.clientName, email: this.emailId });
            this.runCalc(md.Result, start, end);
          },
          error: () => fail('Vehicle save failed'),
        });
      },
      error: () => fail('Customer save failed'),
    });
  }

  private runCalc(vehicles: any[], start: string, end: string) {
    const c = this.s.ctx; const pid = this.cfg.cfg.ProductId;
    this.stage = 'Calculating premium…';
    const calls: Observable<any>[] = vehicles.map(v => this.mtp.calc({
      InsuranceId: c.insuranceId, BranchCode: c.branchCode, AgencyCode: c.agencyCode, SectionId: v.SectionId, ProductId: pid,
      MSRefNo: v.MSRefNo, VehicleId: v.VehicleId, LocationId: v.LocationId, CdRefNo: v.CdRefNo, DdRefNo: v.DdRefNo, VdRefNo: v.VdRefNo,
      CreatedBy: c.loginId, productId: pid, sectionId: v.SectionId, RequestReferenceNo: this.quoteReferenceNo,
      EffectiveDate: start, PolicyEndDate: end, CoverModification: 'N',
    }).pipe(catchError(() => of(null))));
    forkJoin(calls).subscribe(() => {
      this.mtp.viewCalc(this.quoteReferenceNo!).pipe(map((d: any) => d?.Result ?? []), catchError(() => of([]))).subscribe((vc: any[]) => {
        this.s.set('currencyCode', vc[0]?.Currency);
        this.stage = 'Applying rates…';
        this.mtp.updateFactorRate({
          RequestReferenceNo: this.quoteReferenceNo, ProductId: pid, AdminLoginId: c.loginId, InsuranceId: c.insuranceId,
          LocationDetails: this.locationDetails(vc, vehicles),
        }).pipe(catchError(() => of(null))).subscribe(() => this.buy(vc));
      });
    });
  }

  private locationDetails(vc: any[], vehicles: any[]) {
    const src = vc.length ? vc : vehicles;
    const map = new Map<string, any>();
    for (const v of src) {
      const loc = String(v.LocationId ?? '1'); const sec = String(v.SectionId ?? ''); const risk = v.RiskDetails?.RiskId ?? v.RiskId ?? '1';
      const covers = (v.CoverList ?? []).filter((x: any) => x.SectionId == sec);
      if (!map.has(loc)) map.set(loc, { LocationId: loc, SectionDetails: [] });
      const le = map.get(loc);
      const ex = le.SectionDetails.find((x: any) => x.SectionId === sec && x.RiskId === risk);
      if (ex) { for (const cv of covers) if (!ex.Covers.some((y: any) => y.CoverId === cv.CoverId)) ex.Covers.push(cv); }
      else le.SectionDetails.push({ SectionId: sec, RiskId: risk, Covers: covers });
    }
    return Array.from(map.values()).filter(l => l.SectionDetails.length);
  }

  /** Back from the Risk page: signed-in users return to their quotes & policies, guests to the home page. */
  goBack() { this.router.navigate([this.s.needsOtp ? '/mtp' : '/records'], { replaceUrl: true }); }
  /** Browser back button: same rule, unless the browser is just moving within the quote pages. */
  @HostListener('window:popstate')
  onPop() { setTimeout(() => { if (!location.hash.includes('/quote/')) this.goBack(); }); }

  get proceedLabel() { return this.s.needsOtp ? 'Proceed to Verify & Payment' : 'Proceed to Payment'; }
  showOtp = false; otpContact: any = null;
  /** All quote APIs have run. Guests verify their mobile in a popup first; members go straight to payment. */
  private afterQuote() {
    if (this.s.needsOtp) {
      // guest login: verify the mobile in a popup before payment
      const saved = this.s.getJson('riskContact');
      const codeDesc = saved?.codeDesc ?? this.mobileCodes.find(x => x.Code === this.mobileCode)?.CodeDesc;
      this.otpContact = { codeDesc, mobile: saved?.mobile ?? this.mobileNo, name: saved?.name ?? this.clientName, email: saved?.email ?? this.emailId };
      this.showOtp = true;
    } else {
      this.router.navigate(['/quote/payment']);
    }
  }
  otpDone() { this.showOtp = false; this.router.navigate(['/quote/payment']); }

  private buy(vc: any[]) {
    const c = this.s.ctx;
    this.stage = 'Generating your quote…';
    const vehicles = vc.filter(v => (v.CoverList ?? []).length).map(v => ({
      Id: v.VehicleId ?? v.Vehicleid ?? v.LocationId, LocationId: v.LocationId ?? '1', SectionId: v.SectionId,
      Covers: (v.CoverList as any[]).map(x => ({ ...x, SubCoverYn: x.SubCoverYn ?? x.IsSubCover ?? 'N' })),
    }));
    this.mtp.buyPolicy({
      RequestReferenceNo: this.quoteReferenceNo, CreatedBy: c.loginId, ProductId: this.cfg.cfg.ProductId,
      ManualReferralYn: 'N', EmiYn: 'N', ReferralRemarks: null, Vehicles: vehicles,
    }).subscribe({
      next: (d: any) => {
        this.saving = false;
        const r = d?.Result;
        if (r?.QuoteNo) {
          this.s.set('quoteNo', r.QuoteNo);
          this.s.set('quoteReferenceNo', r.RequestReferenceNo ?? this.quoteReferenceNo);
          this.afterQuote();
        } else if (r?.Status === 'RP') {
          this.ui.warn('Referred for review', 'Your quote needs underwriter review. You will be contacted on the mobile number provided.');
        } else {
          this.ui.showErrors(d, 'Quote not generated') || this.ui.error('Quote not generated', 'Please check the details and try again.');
        }
      },
      error: () => { this.saving = false; this.ui.error('Failed to generate the quote. Please try again.'); },
    });
  }
}
