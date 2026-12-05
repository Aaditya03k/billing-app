import { round2 } from './calc'

/** 2-decimal display, plain digits with thousand separators off to mirror the sample. */
export function fmt2(n: number): string {
  return round2(n).toFixed(2)
}

/** Rate as stored: trim trailing zeros but keep at least the digits given (max 4). */
export function fmtRate(n: number): string {
  return String(Number(Number(n).toFixed(4)))
}

/** YYYY-MM-DD -> DD.MM.YYYY */
export function fmtDate(iso: string): string {
  const [y, m, d] = (iso || '').split('-')
  return y && m && d ? `${d}.${m}.${y}` : ''
}

/** YYYY-MM-DD -> DD/MM/YYYY */
export function fmtDateSlash(iso: string): string {
  const [y, m, d] = (iso || '').split('-')
  return y && m && d ? `${d}/${m}/${y}` : ''
}

/** Plain number as the reference sheet shows it: no forced decimals, e.g. 254202.2, 22878.198, 0 */
export function fmtRaw(n: number): string {
  return String(Number((Number(n) || 0).toFixed(5)))
}

/** Excel-like General display limited to `digits` significant digits (what the printed sheet shows per column). */
export function fmtSig(n: number, digits: number): string {
  return String(Number((Number(n) || 0).toPrecision(digits)))
}

/** 299958.6 -> "299,958.60" */
export function fmtComma(n: number): string {
  return round2(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function todayISO(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Indian financial year (1 Apr - 31 Mar) of a YYYY-MM-DD date, as its starting calendar year. */
export function fiscalYear(iso: string): number {
  const [y, m] = (iso || '').split('-').map(Number)
  return m >= 4 ? y : y - 1
}

/** 2026 -> "2026-27" */
export const fyLabel = (fy: number) => `${fy}-${String((fy + 1) % 100).padStart(2, '0')}`

/** "BESMAK COMPONENTS (P) LTD_27-09-2026_Inv-9.pdf" (invoice no. keeps two bills of the same day apart) */
export function invoiceFileName(company: string, iso: string, no: number): string {
  const safe = company.replace(/[\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Invoice'
  const [y, m, d] = iso.split('-')
  return `${safe}_${d}-${m}-${y}_Inv-${no}.pdf`
}

export const lines = (s: string) => (s || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
