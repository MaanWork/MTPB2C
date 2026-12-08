import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FooterComponent } from '../shared/footer.component';

@Component({
  selector: 'app-company-home',
  standalone: true,
  imports: [RouterLink, FooterComponent],
  template: `
  <section class="al-hero"><div class="al-container al-hero-in">
    <div>
      <span class="al-eyebrow">Alliance Africa General Insurance Limited</span>
      <h1>Covering risk. <em>Improving lives.</em></h1>
      <p class="lead">Alliance Africa General Insurance Limited is a licensed general insurer in Uganda, part of the Alliance Africa group, protecting individuals, families and businesses. Buy your cover online, in minutes.</p>
      <a class="al-btn al-btn-primary" href="#products" (click)="go($event)">View our products</a>
    </div>
    <div class="al-quotepanel">
      <h2>Buy online</h2>
      <p>Our Motor Third Party cover is available online now. Get a price from your number plate, pay with Mobile Money and download your policy and sticker.</p>
      <a class="al-btn al-btn-primary al-btn-block" routerLink="/mtp">Get Motor Third Party cover</a>
    </div>
  </div></section>

  <section class="al-section" id="products"><div class="al-container">
    <div class="al-section-hd">
      <span class="al-eyebrow">Our products</span>
      <h2>Choose the cover you need</h2>
      <p>Select a product to see its details and get a price online.</p>
    </div>
    <div class="al-products" style="grid-template-columns:repeat(auto-fit,minmax(260px,360px))">
      <div class="al-card al-product">
        <span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24"><path d="M3 13l2-6a2 2 0 0 1 2-1.4h10a2 2 0 0 1 2 1.4l2 6M3 13v5h3v-2h12v2h3v-5M3 13h18"/><circle cx="7.5" cy="14.5" r=".5"/><circle cx="16.5" cy="14.5" r=".5"/></svg></span>
        <h3>Motor Third Party</h3>
        <p>Legal cover for injury and damage you cause to others on the road. Instant policy and sticker.</p>
        <a class="al-btn al-btn-primary" routerLink="/mtp">Get a price</a>
      </div>
    </div>
  </div></section>

  <section class="al-section al-section-alt"><div class="al-container">
    <div class="al-section-hd">
      <span class="al-eyebrow">About us</span>
      <h2>Why customers choose Alliance</h2>
      <p>A trusted general insurer that makes cover simple, fast and fair.</p>
    </div>
    <div class="al-features">
      <div class="al-card al-feature"><span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg></span><h3>Licensed and trusted</h3><p>Regulated general insurer in Uganda, backed by the wider Alliance Africa group.</p></div>
      <div class="al-card al-feature"><span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span><h3>Quick and digital</h3><p>Get a price, pay and receive your documents online without visiting a branch.</p></div>
      <div class="al-card al-feature"><span class="al-iconcircle"><svg class="al-i" viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg></span><h3>Here to help</h3><p>Our team in Kampala supports you before and after you buy.</p></div>
    </div>
  </div></section>

  <section class="al-section"><div class="al-container">
    <div class="al-cta-band"><div><h2>Need cover for your vehicle?</h2><p>Start with your number plate. It takes about two minutes.</p></div>
    <a class="al-btn al-btn-primary" routerLink="/mtp" style="position:relative;z-index:1">Get Motor Third Party cover</a></div>
  </div></section>
  <app-footer />
  `,
})
export class CompanyHomeComponent {
  go(e: Event) { e.preventDefault(); document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }); }
}
