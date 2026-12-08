import { FooterComponent } from '../shared/footer.component';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { SessionService } from '../core/session.service';
import { ConfigService } from '../core/config.service';
import { PlateDirective } from '../shared/input.directives';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [FooterComponent, CommonModule, FormsModule, RouterLink, PlateDirective],
  template: `
  <section class="al-hero" id="quote"><div class="al-container al-hero-in">
    <div>
      <span class="al-eyebrow">Motor Third Party insurance</span>
      <h1>Your MTP cover and sticker, <em>online in minutes.</em></h1>
      <p class="lead">Get a price from your number plate, pay with Mobile Money, and download your policy and sticker straight away. No branch visit needed.</p>
      <ul class="al-checks">
        <li><svg class="al-i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>No account needed to get a price</li>
        <li><svg class="al-i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>Pay with Mobile Money</li>
        <li><svg class="al-i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>Instant policy and sticker</li>
      </ul>
    </div>

    <div class="al-quotepanel">
      <h2>Start your quote</h2>
      <p>Enter your number plate and we fill in the vehicle details for you.</p>
      <div class="al-stack" style="gap:16px">
        <div class="al-field">
          <label class="al-label" for="reg">Registration number<span class="al-req">*</span></label>
          <input id="reg" class="al-input al-plate" [class.is-error]="tried && !reg.trim()" [(ngModel)]="reg" plate maxlength="15" autocapitalize="characters" (keyup.enter)="quickQuote()">
          @if (tried && !reg.trim()) { <span class="al-err">Enter your registration number</span> }
        </div>
        <button class="al-btn al-btn-primary al-btn-block" [disabled]="busy" (click)="quickQuote()">@if (busy) { <span class="spinner"></span> } View my premium</button>
        @if (s.isMember) {
          <a class="al-btn al-btn-outline al-btn-block" routerLink="/records">My policies</a>
        } @else {
          <a class="al-btn al-btn-outline al-btn-block" routerLink="/login">Sign in with mobile number</a>
        }
        <div class="al-secure"><svg class="al-i" viewBox="0 0 24 24" style="width:16px;height:16px"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Secure checkout. Your details are protected.</div>
      </div>
    </div>
  </div></section>

  <section class="al-trust"><div class="al-container al-trust-in">
    <div class="al-trust-item"><span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg></span><div><b>IRA regulated</b>Licensed general insurer</div></div>
    <div class="al-trust-item"><span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg></span><div><b>Mobile Money</b>Pay quickly from your phone</div></div>
    <div class="al-trust-item"><span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg></span><div><b>Instant documents</b>Policy and sticker to download</div></div>
    <div class="al-trust-item"><span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24"><path d="M4 14v-3a8 8 0 0 1 16 0v3"/><rect x="2" y="14" width="5" height="6" rx="2"/><rect x="17" y="14" width="5" height="6" rx="2"/></svg></span><div><b>Real people to help</b>Call or WhatsApp our team</div></div>
  </div></section>

  <section class="al-section"><div class="al-container">
    <div class="al-section-hd">
      <span class="al-eyebrow">What MTP covers</span>
      <h2>Cover for the people and property your vehicle could harm</h2>
      <p>Motor Third Party insurance covers your legal liability to other people. It does not cover damage to your own vehicle.</p>
    </div>
    <div class="al-features">
      <div class="al-card al-feature">
        <span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24"><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/></svg></span>
        <h3>Injury and death</h3>
        <p>Pays valid compensation claims from other people hurt or killed in an accident involving your vehicle.</p>
      </div>
      <div class="al-card al-feature">
        <span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v12h14V9"/><path d="M10 21v-6h4v6"/></svg></span>
        <h3>Third-party property</h3>
        <p>Covers damage your vehicle causes to someone else's vehicle, building or property, up to the policy limit.</p>
      </div>
      <div class="al-card al-feature">
        <span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="m9 15 2 2 4-4"/></svg></span>
        <h3>Stay on the right side of the law</h3>
        <p>Third party cover is compulsory for every vehicle on Ugandan roads. Your sticker is your proof.</p>
      </div>
    </div>
    <p class="al-help" style="margin-top:16px">Terms, conditions and exclusions apply. Read the Key Facts Document before you buy.</p>
  </div></section>

  <section class="al-section al-section-alt"><div class="al-container">
    <div class="al-section-hd">
      <span class="al-eyebrow">How it works</span>
      <h2>Four steps from number plate to sticker</h2>
    </div>
    <ol class="al-howto" style="padding:0;margin:0">
      <li><h3>Enter your vehicle</h3><p>Your registration number brings up the make, model and engine size.</p></li>
      <li><h3>See your premium</h3><p>A clear price with every charge shown before you pay.</p></li>
      <li><h3>Verify your details</h3><p>Confirm your mobile number with a one-time code.</p></li>
      <li><h3>Pay and download</h3><p>Pay online and download your policy and sticker.</p></li>
    </ol>
  </div></section>

  <section class="al-section" id="faq"><div class="al-container al-faqgrid">
    <div class="al-section-hd" style="margin:0">
      <span class="al-eyebrow">Questions</span>
      <h2>Before you buy</h2>
      <p>Can't find your answer? Call +256 39 2177281 or message us on WhatsApp.</p>
    </div>
    <div class="al-faq">
      <details open><summary>Do I need an account?</summary><p>No. You can get a price without signing in. We verify your mobile number with a one-time code before you pay.</p></details>
      <details><summary>How do I get my policy and sticker?</summary><p>As soon as payment is confirmed, you can download both.</p></details>
      <details><summary>Can I come back to a quote later?</summary><p>Yes. Sign in with your mobile number and find it under My policies.</p></details>
      <details><summary>Which payment methods can I use?</summary><p>You can pay online, including Mobile Money.</p></details>
    </div>
  </div></section>

  <section class="al-cta-wrap"><div class="al-container">
    <div class="al-cta-band">
      <span class="disc" aria-hidden="true"></span>
      <div><h2>Is your sticker about to expire?</h2><p>Renew your Motor Third Party cover in a few minutes.</p></div>
      <button class="al-btn al-btn-primary" (click)="toTop()">Get your quote today</button>
    </div>
  </div></section>

<app-footer />
  `,
  styles: [`
  .al-faqgrid{display:grid;grid-template-columns:1fr 1.4fr;gap:64px} @media(max-width:900px){.al-faqgrid{grid-template-columns:1fr;gap:24px}}
  `],
})
export class LandingComponent {
  busy = false; tried = false; reg = '';
  year = new Date().getFullYear();
  constructor(private auth: AuthService, private router: Router, public s: SessionService, public cfg: ConfigService) {}

  toTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); }
  toFaq() { document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' }); }

  /** Quick quote: authenticate as guest (bearer token), then open the quote flow with the plate pre-filled. */
  async quickQuote() {
    this.tried = true;
    if (!this.reg.trim()) return;
    this.busy = true;
    const ok = this.s.isMember ? true : await this.auth.guestLogin();
    this.busy = false;
    if (ok) { this.s.resetQuote(); this.s.set('prefillReg', this.reg.trim().toUpperCase()); this.router.navigate(['/quote/risk']); }
  }
}
