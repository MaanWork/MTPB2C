import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MtpService } from '../core/mtp.service';
import { SessionService } from '../core/session.service';
import { UiService } from '../core/ui.service';
import { StepperComponent } from '../shared/stepper.component';
import { openUrl } from '../core/utils';

interface Slot {
  key: string; kind: 'common' | 'risk'; docTypeId: string; label: string; mandatory: boolean;
  sectionId: string; id: string; idType: string | null; riskId: string; locationId: string; locationName: string; group: string;
  file: File | null; uploaded: any | null; busy: boolean;
}
const OK_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const MAX_MB = 10;

@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [CommonModule, StepperComponent],
  template: `
  <div class="container page">
    <app-stepper [current]="4" />
    <h2>Documents</h2>
    <p class="hint">Upload clear copies (JPG, PNG or PDF, up to {{ maxMb }} MB). Quote <b>{{ quoteNo }}</b></p>

    @if (loading) { <div class="card"><span class="spinner dark"></span> Loading document list…</div> }
    @else if (!slots.length) { <div class="alert info">No documents are required for this quote. You can continue to payment.</div> }
    @else {
      @for (g of groups(); track g) {
        <div class="card scroll-x">
          <h3>📎 {{ g }}</h3>
          <table class="tbl"><thead><tr><th>Document</th><th>File</th><th style="width:230px"></th></tr></thead><tbody>
            @for (sl of slotsOf(g); track sl.key) {
              <tr>
                <td><b>{{ sl.label }}</b> @if (sl.mandatory) {<span class="req">*</span>}</td>
                <td>
                  @if (sl.uploaded) { <span class="tag ok">Uploaded</span> {{ sl.uploaded.OriginalFileName }} }
                  @else if (sl.file) { {{ sl.file.name }} <span class="hint">({{ (sl.file.size/1024) | number:'1.0-0' }} KB)</span> }
                  @else { <span class="hint">No file chosen</span> }
                </td>
                <td class="row end">
                  @if (sl.uploaded) {
                    <button class="btn sm ghost" (click)="view(sl)">View</button>
                    <button class="btn sm danger" (click)="remove(sl)">Delete</button>
                  } @else {
                    <label class="btn sm ghost" style="margin:0">Choose<input type="file" hidden accept=".jpg,.jpeg,.png,.pdf" (change)="pick(sl, $event)" /></label>
                    <button class="btn sm" [disabled]="!sl.file || sl.busy" (click)="upload(sl)">@if (sl.busy) {<span class="spinner"></span>} Upload</button>
                  }
                </td>
              </tr>
            }
          </tbody></table>
        </div>
      }
    }

    @if (missing().length) { <div class="alert warn">Still required: {{ missing().join(', ') }}</div> }
    <div class="row end">
      <button class="btn ghost" (click)="router.navigate(['/quote/customer'])">← Back</button>
      <button class="btn lg" (click)="next()">Continue to payment →</button>
    </div>
  </div>`,
})
export class DocumentsComponent implements OnInit {
  quoteNo = ''; loading = true; slots: Slot[] = []; maxMb = MAX_MB;
  constructor(private mtp: MtpService, private s: SessionService, private ui: UiService, public router: Router) {}

  ngOnInit() {
    this.quoteNo = this.s.quoteNo!;
    forkJoin({
      loc: this.mtp.locationWise(this.quoteNo).pipe(catchError(() => of(null))),
      common: this.mtp.docTypes(this.quoteNo, '99999').pipe(catchError(() => of(null))),
    }).subscribe(({ loc, common }: any) => {
      const slots: Slot[] = [];
      for (const t of (common?.Result ?? []).filter((x: any) => x.Code != '23')) {
        slots.push(this.slot('common', t, { sectionId: '99999', id: '99999', idType: 'Common', riskId: '99999', locationId: '99999', locationName: 'Common', group: 'Common documents' }));
      }
      const location = loc?.Result?.InduvidualDocuments?.[0];
      const sections: any[] = location?.SectionList ?? [];
      if (!sections.length) { this.slots = slots; this.refreshUploaded(); return; }
      forkJoin(sections.map(sec => this.mtp.docTypes(this.quoteNo, sec.SectionId).pipe(catchError(() => of(null))))).subscribe((lists: any[]) => {
        sections.forEach((sec, i) => {
          for (const id of (sec.IdList?.length ? sec.IdList : [{}])) {
            for (const t of (lists[i]?.Result ?? [])) {
              slots.push(this.slot('risk', t, {
                sectionId: sec.SectionId, id: id.Id ?? '', idType: id.IdType ?? null, riskId: id.RiskId ?? '1',
                locationId: location.LocationId, locationName: location.LocationName ?? null,
                group: `Vehicle documents${id.Id ? ' – ' + id.Id : ''}`,
              }));
            }
          }
        });
        this.slots = slots; this.refreshUploaded();
      });
    });
  }

  private slot(kind: 'common' | 'risk', t: any, x: any): Slot {
    const mand = [t.Mandatory, t.MandatoryYn, t.MandatoryStatus, t.IsMandatory].some(v => v === 'Y' || v === true);
    return { key: `${kind}|${x.sectionId}|${x.id}|${t.Code}`, kind, docTypeId: t.Code, label: t.CodeDesc, mandatory: mand, ...x, file: null, uploaded: null, busy: false };
  }

  refreshUploaded() {
    this.loading = false;
    this.mtp.docList(this.quoteNo).subscribe((d: any) => {
      const common: any[] = d?.Result?.CommmonDocument ?? [];
      const indiv: any[] = d?.Result?.InduvidualDocument ?? [];
      for (const sl of this.slots) {
        const pool = sl.kind === 'common' ? common : indiv;
        sl.uploaded = pool.find(u => String(u.DocumentId) === String(sl.docTypeId)
          && (sl.kind === 'common' || !u.SectionId || String(u.SectionId) === String(sl.sectionId))) ?? null;
        if (sl.uploaded) sl.file = null;
      }
    });
  }

  groups() { return Array.from(new Set(this.slots.map(x => x.group))); }
  slotsOf(g: string) { return this.slots.filter(x => x.group === g); }
  missing() { return this.slots.filter(x => x.mandatory && !x.uploaded).map(x => x.label); }

  pick(sl: Slot, ev: Event) {
    const f = (ev.target as HTMLInputElement).files?.[0];
    if (!f) return;
    if (!OK_TYPES.includes(f.type)) { this.ui.warn('Unsupported file', 'Please choose a JPG, PNG or PDF.'); return; }
    if (f.size > MAX_MB * 1024 * 1024) { this.ui.warn('File too large', `Maximum size is ${MAX_MB} MB.`); return; }
    sl.file = f;
  }
  upload(sl: Slot) {
    if (!sl.file) return;
    sl.busy = true;
    const req = {
      QuoteNo: this.quoteNo, Id: sl.id, IdType: sl.idType, SectionId: sl.sectionId, InsuranceId: this.s.ctx.insuranceId, DocumentId: sl.docTypeId,
      RiskId: sl.riskId, LocationId: sl.locationId, LocationName: sl.locationName, ProductId: this.s.ctx.productId,
      FileName: sl.file.name, OriginalFileName: sl.file.name, UploadedBy: this.s.ctx.loginId,
    };
    this.mtp.docUpload(req, sl.file).subscribe({
      next: (d: any) => { sl.busy = false; if (d?.Result) { this.ui.success('Uploaded', sl.label); this.refreshUploaded(); } else this.ui.showErrors(d, 'Upload failed') || this.ui.error('Upload failed'); },
      error: () => sl.busy = false,
    });
  }
  view(sl: Slot) {
    const u = sl.uploaded;
    this.mtp.docOriginal(u.Id, this.quoteNo, u.UniqueId).subscribe((d: any) => d?.Result?.ImgUrl ? openUrl(d.Result.ImgUrl, d.Result.OriginalFileName) : this.ui.warn('Unable to open the file'));
  }
  remove(sl: Slot) {
    if (!confirm('Delete this document?')) return;
    const u = sl.uploaded;
    this.mtp.docDelete(u.Id, this.quoteNo, u.UniqueId).subscribe((d: any) => { if (this.ui.hasErrors(d)) this.ui.showErrors(d); else this.refreshUploaded(); });
  }
  next() {
    const m = this.missing();
    if (m.length) { this.ui.warn('Upload required documents', m.join(', ')); return; }
    this.router.navigate(['/quote/payment']);
  }
}
