export function fmtDate(v: any): string | null {
  if (!v) return null;
  let d: Date;
  if (v instanceof Date) d = v;
  else if (/^\d{4}-\d{2}-\d{2}/.test(String(v))) { const [y, m, dd] = String(v).slice(0, 10).split('-').map(Number); d = new Date(y, m - 1, dd); }
  else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(String(v))) return String(v);
  else d = new Date(v);
  if (isNaN(d.getTime())) return null;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}
/** dd/MM/yyyy (or ISO) -> yyyy-MM-dd for <input type=date>. */
export function toInputDate(v: any): string {
  if (!v) return '';
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v).trim());
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}
export function isoYearsAgo(years: number): string {
  const d = new Date(); d.setFullYear(d.getFullYear() - years);
  return d.toISOString().slice(0, 10);
}
export function money(v: any): string {
  const n = Number(String(v ?? '').replace(/,/g, ''));
  return isNaN(n) ? String(v ?? '') : n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
export function maskMobile(code: string, no: string) {
  const n = String(no ?? '');
  return (code ? '+' + code + ' ' : '') + n.replace(/.(?=.{3})/g, 'x');
}
export function openUrl(url: string, name = 'document') {
  const a = document.createElement('a');
  a.href = url; a.target = '_blank'; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}
export function downloadBase64(raw: string, fileName: string, type = 'application/pdf') {
  const b64 = raw.includes(',') ? raw.split(',')[1] : raw;
  const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = document.createElement('a'); a.href = url; a.download = fileName;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

/** dd/MM/yyyy or ISO -> Date (local), or null. */
export function parseDate(v: any): Date | null {
  if (!v) return null;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v).trim());
  if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
export function yearsAgo(years: number): Date { const d = new Date(); d.setFullYear(d.getFullYear() - years); return d; }
