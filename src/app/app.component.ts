import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './shared/header.component';
import { UiService } from './core/ui.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, HeaderComponent],
  template: `
  <app-header />
  <router-outlet />
  @if (ui.busy()) { <div class="busy"><span class="spinner dark"></span></div> }
  <div class="toasts">
    @for (t of ui.toasts(); track t.id) {
      <div class="toast" [ngClass]="t.kind" (click)="ui.dismiss(t.id)">
        <b>{{ t.title }}</b>
        @if (t.text) { <div class="tx">{{ t.text }}</div> }
      </div>
    }
  </div>`,
  styles: [`
  .busy{position:fixed;inset:0;background:rgba(255,255,255,.55);display:grid;place-items:center;z-index:50}
  .busy .spinner{width:44px;height:44px;border-width:5px}
  .toasts{position:fixed;right:16px;top:76px;display:flex;flex-direction:column;gap:10px;z-index:60;max-width:min(380px,calc(100vw - 32px))}
  .toast{background:#fff;border-left:5px solid var(--blue-500);border-radius:var(--radius-md);padding:12px 16px;box-shadow:var(--shadow-raised);cursor:pointer}
  .toast.success{border-color:var(--green-600)} .toast.error{border-color:var(--red-500)} .toast.warn{border-color:#F08C00}
  .tx{white-space:pre-line;color:var(--ink-muted);font-size:.88rem;margin-top:4px}
  `],
})
export class AppComponent {
  constructor(public ui: UiService) {}
}
