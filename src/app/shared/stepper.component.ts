import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export const STEPS = ['Vehicle & owner', 'Premium & payment'];

/** Alliance progress tracker: full steps on tablet/desktop, "Step n of N" bar on phones. */
@Component({
  selector: 'app-stepper',
  standalone: true,
  imports: [CommonModule],
  template: `
  <ol class="al-steps al-steps-sm" aria-label="Progress">
    @for (n of steps; track n; let i = $index) {
      <li [class.is-done]="i < current" [class.is-current]="i === current"><span class="dot">@if (i < current) {✓} @else { {{ i + 1 }} }</span>{{ n }}</li>
    }
  </ol>
  <div class="al-steps-m">@if (current < steps.length) { <b>Step {{ current + 1 }} of {{ steps.length }}</b> · {{ steps[current] }} } @else { <b>All steps complete</b> }<span class="bar"><i [style.width.%]="Math.min(current + 1, steps.length) * 100 / steps.length"></i></span></div>`,
  styles: [`:host{display:contents}`],
})
export class StepperComponent {
  @Input() current = 0;
  steps = STEPS;
  Math = Math;
}
