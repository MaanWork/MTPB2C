import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
  <footer class="al-footer"><div class="al-container">
    <div class="al-footer-in">
      <div>
        <span class="al-footer-logo"><img src="assets/alliance-logo.png" alt="Alliance Africa General Insurance"></span>
        <div>P.O. Box 7308, Floor 2, Wings A &amp; B,<br>Plot 9 Yusuf Lule Road, Kampala, Uganda</div>
      </div>
      <div><h4>Insurance</h4><a routerLink="/mtp">Motor Third Party</a></div>
      <div><h4>Help</h4><a routerLink="/" fragment="faq">About us</a><a routerLink="/login">Sign in</a></div>
      <div><h4>Contact</h4><a href="tel:+256392177281">+256 39 2177281</a><a href="https://wa.me/256759478181" target="_blank" rel="noopener">WhatsApp +256 759 478 181</a><a href="https://www.allianceug.com" target="_blank" rel="noopener">www.allianceug.com</a></div>
    </div>
    <div class="al-footer-base">
      <span>Alliance Africa General Insurance is regulated by the Insurance Regulatory Authority of Uganda.</span>
      <span>&copy; {{ year }} Alliance Africa General Insurance Limited</span>
    </div>
  </div></footer>
  `,
})
export class FooterComponent { year = new Date().getFullYear(); }
