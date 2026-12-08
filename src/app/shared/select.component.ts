import { Component, EventEmitter, forwardRef, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { DropdownModule } from 'primeng/dropdown';

/** Searchable dropdown (PrimeNG) with Alliance styling. Options are `{Code, CodeDesc}` unless label/value keys are given. */
@Component({
  selector: 'app-select',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectComponent), multi: true }],
  template: `
  <p-dropdown [options]="options" [optionLabel]="label" [optionValue]="value" [ngModel]="val" (ngModelChange)="pick($event)"
    [placeholder]="placeholder" [filter]="filter" [filterBy]="label" [disabled]="disabled" [showClear]="false" [resetFilterOnHide]="true"
    appendTo="body" [styleClass]="'al-dd' + (error ? ' is-error' : '') + (filled ? ' is-filled' : '')" [inputId]="inputId"
    [ariaLabel]="ariaLabel || placeholder" emptyFilterMessage="No match" emptyMessage="No options" />`,
})
export class SelectComponent implements ControlValueAccessor {
  @Input() options: any[] = [];
  @Input() label = 'CodeDesc';
  @Input() value = 'Code';
  @Input() placeholder = 'Select';
  @Input() filter = true;
  @Input() error = false;
  @Input() filled = false;
  @Input() inputId?: string;
  @Input() ariaLabel?: string;
  @Output() changed = new EventEmitter<any>();
  val: any = null; disabled = false;
  private onChange: (v: any) => void = () => {}; private onTouched = () => {};
  writeValue(v: any) { this.val = v === '' ? null : v; }
  registerOnChange(fn: any) { this.onChange = fn; }
  registerOnTouched(fn: any) { this.onTouched = fn; }
  setDisabledState(d: boolean) { this.disabled = d; }
  pick(v: any) { this.val = v; this.onChange(v ?? ''); this.onTouched(); this.changed.emit(v ?? ''); }
}
