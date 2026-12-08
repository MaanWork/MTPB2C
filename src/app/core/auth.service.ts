import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';
import { ConfigService } from './config.service';
import { SessionService } from './session.service';
import { UiService } from './ui.service';

export interface OtpTicket { token: string; otp: string | null; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  constructor(
    private api: ApiService, private cfg: ConfigService, private session: SessionService,
    private ui: UiService, private router: Router,
  ) {}

  /** "Quick Quote": authenticate API -> bearer token -> guest session. */
  async guestLogin(): Promise<boolean> {
    try {
      const data: any = await firstValueFrom(
        this.api.postAnon('common', 'authentication/doauth', { e: this.cfg.cfg.GuestAuthPayload }));
      const token = data?.Result?.Token;
      if (!token) {
        this.ui.error('Could not start your quote', this.ui.errors(data).join('\n') || 'Authentication failed.');
        return false;
      }
      this.session.clear();
      this.session.set('UserToken', token);
      this.session.set('b2cType', 'guest_africauganda');
      this.storeUser(data, 'B2CFlow');
      return true;
    } catch { return false; }
  }

  /** Makes sure some token exists (guest if nobody is signed in). */
  async ensureToken(): Promise<boolean> {
    return this.session.hasToken ? true : this.guestLogin();
  }

  /** Normalises a doauth / otp-validate login response and keeps it in the session. */
  storeUser(resp: any, loginType: string) {
    const res = resp.Result;
    const b = res.LoginBranchDetails?.[0];
    if (b) {
      res.BranchCode = b.BranchCode;
      res.BrokerBranchCode = b.BrokerBranchCode;
      res.CurrencyId = b.CurrencyId;
      res.InsuranceId = res.InsuranceId ?? b.InsuranceId;
    }
    res.InsuranceId = this.cfg.cfg.InsuranceId || res.InsuranceId;
    res.ProductId = this.cfg.cfg.ProductId;
    res.ProductName = 'Motor Third Party';
    res.LoginType = loginType;
    this.session.setJson('Userdetails', resp);
  }

  mobileCodes() {
    return this.api.post('common', 'dropdown/mobilecodes', { InsuranceId: this.session.ctx.insuranceId });
  }

  generateOtp(mobileCodeDesc: string, mobileNo: string, extra?: { name?: string | null; email?: string | null }) {
    const c = this.session.ctx;
    return this.api.post('common', 'otp/generate', {
      CompanyId: c.insuranceId,
      ProductId: this.cfg.cfg.ProductId,
      LoginId: c.loginId || 'guest_africauganda',
      TemplateName: null,
      OtpUser: {
        UserMailId: extra?.email ?? null,
        UserMobileNo: mobileNo,
        UserMobileCode: mobileCodeDesc,
        UserWhatsappNo: mobileNo,
        UserWhatsappCode: mobileCodeDesc,
        CustomerName: extra?.name ?? null,
      },
    });
  }

  /** createUser=false for sign-in (existing records); true when buying a policy as a new customer. */
  validateOtp(otpToken: string, otp: string, createUser: boolean) {
    const c = this.session.ctx;
    return this.api.post('common', 'otp/validate', {
      CompanyId: c.insuranceId,
      ProductId: this.cfg.cfg.ProductId,
      AgencyCode: c.agencyCode ?? null,
      OtpToken: otpToken,
      UserOTP: String(otp).replace(/\D/g, ''),
      CreateUser: createUser,
      CustomerId: createUser ? this.session.customerReferenceNo : null,
      ReferenceNo: this.session.quoteReferenceNo,
    });
  }

  /** Swap the guest session for the verified mobile-user session returned by otp/validate. */
  adoptLogin(resp: any, loginType: 'B2CFlow' | 'B2CFlow2') {
    const token = resp?.LoginResponse?.Result?.Token;
    if (!token) return false;
    this.session.set('UserToken', token);
    this.session.remove('b2cType');
    this.storeUser(resp.LoginResponse, loginType);
    return true;
  }

  logout() {
    this.session.clear();
    this.router.navigate(['/']);
  }
}
