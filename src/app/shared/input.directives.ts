import { Directive, HostListener } from '@angular/core';

function sanitize(el: HTMLInputElement, fn: (v: string) => string) {
  const v = fn(el.value);
  if (v !== el.value) { el.value = v; el.dispatchEvent(new Event('input')); }
}
/** Digits only (mobile numbers). */
@Directive({ selector: 'input[digits]', standalone: true })
export class DigitsDirective { @HostListener('input', ['$event.target']) on(el: HTMLInputElement) { sanitize(el, v => v.replace(/\D/g, '')); } }

/** Upper-case, no spaces (registration plates). */
@Directive({ selector: 'input[plate]', standalone: true })
export class PlateDirective { @HostListener('input', ['$event.target']) on(el: HTMLInputElement) { sanitize(el, v => v.replace(/\s/g, '').toUpperCase()); } }
