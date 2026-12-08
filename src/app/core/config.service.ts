import { Injectable } from '@angular/core';

export interface AppConfig {
  ApiUrl1: string;
  MotorApiUrl: string;
  CommonApiUrl: string;
  InsuranceId: string;
  ProductId: string;
  SectionId: string;
  DefaultMobileCode: string;
  ShowOtpOnScreen: boolean;
  OtpResendSeconds: number;
  BrandName: string;
  GuestAuthPayload: string;
}

@Injectable({ providedIn: 'root' })
export class ConfigService {
  cfg: AppConfig = {} as AppConfig;

  /** Loaded once at start-up (APP_INITIALIZER) so URLs can be edited without a rebuild. */
  async load(): Promise<void> {
    const res = await fetch('assets/app-config.json', { cache: 'no-store' });
    this.cfg = await res.json();
  }
}
