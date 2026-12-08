import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; kind: 'success' | 'error' | 'warn' | 'info'; title: string; text?: string; }

@Injectable({ providedIn: 'root' })
export class UiService {
  toasts = signal<Toast[]>([]);
  private n = 0;
  private pending = 0;
  busy = signal(false);

  toast(kind: Toast['kind'], title: string, text?: string, ms = 5000) {
    const t: Toast = { id: ++this.n, kind, title, text };
    this.toasts.update(l => [...l, t]);
    setTimeout(() => this.dismiss(t.id), ms);
  }
  success(t: string, x?: string) { this.toast('success', t, x); }
  error(t: string, x?: string) { this.toast('error', t, x, 8000); }
  warn(t: string, x?: string) { this.toast('warn', t, x, 7000); }
  dismiss(id: number) { this.toasts.update(l => l.filter(t => t.id !== id)); }

  begin() { this.pending++; this.busy.set(true); }
  end() { this.pending = Math.max(0, this.pending - 1); if (!this.pending) this.busy.set(false); }

  /** Pulls human text out of the API's various error envelopes. */
  errors(data: any): string[] {
    const list = data?.ErrorMessage ?? data?.Errors ?? data?.Result?.ErrorMessage ?? [];
    if (!Array.isArray(list)) return [];
    return list.map((e: any) => (e?.Field ? `${e.Field}: ` : '') + (e?.Message ?? ''));
  }
  hasErrors(data: any) { return this.errors(data).length > 0; }
  showErrors(data: any, title = 'Please check') {
    const e = this.errors(data);
    if (e.length) this.error(title, e.join('\n'));
    return e.length > 0;
  }
}
