import { Injectable } from '@angular/core';
import { ConfigService } from './config.service';

export interface Ctx {
  loginId: string;
  insuranceId: string;
  branchCode: string;
  brokerBranchCode: string;
  agencyCode: string;
  userType: string;
  countryId: string;
  currencyId: string;
  productId: string;
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  constructor(private config: ConfigService) {}

  get(k: string): string | null {
    const v = sessionStorage.getItem(k);
    return v === null || v === 'undefined' || v === 'null' || v === '' ? null : v;
  }
  set(k: string, v: any) {
    if (v === null || v === undefined || v === '') sessionStorage.removeItem(k);
    else sessionStorage.setItem(k, String(v));
  }
  remove(k: string) { sessionStorage.removeItem(k); }
  getJson<T = any>(k: string): T | null {
    const v = this.get(k);
    if (!v) return null;
    try { return JSON.parse(v) as T; } catch { return null; }
  }
  setJson(k: string, v: any) { sessionStorage.setItem(k, JSON.stringify(v)); }
  clear() { sessionStorage.clear(); }

  /** Gateway redirects leave the SPA, so the session is mirrored to localStorage just before and restored on return. */
  backupToLocal() {
    const o: Record<string, string> = {};
    for (let i = 0; i < sessionStorage.length; i++) { const k = sessionStorage.key(i)!; o[k] = sessionStorage.getItem(k)!; }
    localStorage.setItem('mtpResume', JSON.stringify(o));
  }
  restoreFromLocal(): boolean {
    if (this.hasToken) return true;
    try {
      const o = JSON.parse(localStorage.getItem('mtpResume') ?? 'null');
      if (!o) return false;
      Object.keys(o).forEach(k => sessionStorage.setItem(k, o[k]));
      return this.hasToken;
    } catch { return false; }
  }
  clearLocalBackup() { localStorage.removeItem('mtpResume'); }

  get token(): string | null { return this.get('UserToken'); }
  get user(): any { return this.getJson('Userdetails'); }
  get hasToken(): boolean { return !!this.token; }
  /** Guest = token from the "Quick Quote" authenticate call; not yet verified by mobile OTP. */
  get isGuest(): boolean { return this.get('b2cType') === 'guest_africauganda'; }
  get isGuestLogin(): boolean { return (this.ctx.loginId ?? '').toLowerCase() === 'guest_africauganda'; }
  /** OTP step is needed only while the quote is still under the guest login. */
  get needsOtp(): boolean { return this.hasToken && (this.isGuestLogin || this.isGuest); }
  get isMember(): boolean { return this.hasToken && !this.isGuest; }

  get ctx(): Ctx {
    const r = this.user?.Result ?? {};
    const b = r.LoginBranchDetails?.[0] ?? {};
    const c = this.config.cfg;
    return {
      loginId: r.LoginId ?? 'guest_africauganda',
      insuranceId: c.InsuranceId || r.InsuranceId || b.InsuranceId,
      branchCode: r.BranchCode ?? b.BranchCode,
      brokerBranchCode: r.BrokerBranchCode ?? b.BrokerBranchCode,
      agencyCode: r.OaCode,
      userType: r.UserType,
      countryId: r.CountryId,
      currencyId: r.CurrencyId ?? b.CurrencyId,
      productId: c.ProductId,
    };
  }

  get quoteNo() { return this.get('quoteNo'); }
  get quoteReferenceNo() { return this.get('quoteReferenceNo'); }
  get customerReferenceNo() { return this.get('customerReferenceNo'); }

  /** Forget the quote that is being worked on (keeps the login). */
  resetQuote() {
    ['quoteNo', 'quoteReferenceNo', 'customerReferenceNo', 'vehicleDetailsList', 'riskContact',
      'quotePaymentId', 'generationDetails', 'totalPremium', 'currencyCode'].forEach(k => sessionStorage.removeItem(k));
  }
}
