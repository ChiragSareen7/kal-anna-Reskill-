export function formatRupees(value: number, opts: { compact?: boolean } = {}): string {
  if (opts.compact) {
    const abs = Math.abs(value)
    if (abs >= 1_00_00_000) return `₹${(value / 1_00_00_000).toFixed(2)} Cr`
    if (abs >= 1_00_000) return `₹${(value / 1_00_000).toFixed(1)} L`
  }
  const rounded = Math.round(value)
  return `₹${rounded.toLocaleString('en-IN')}`
}

/** A concise axis-tick formatter: no space before the unit, no trailing
 * ".0" - "₹0", "₹80L", "₹1.6Cr", "₹2.4Cr". */
export function formatRupeesTick(value: number): string {
  const abs = Math.abs(value)
  if (abs === 0) return '₹0'
  if (abs >= 1_00_00_000) return `₹${trimTrailingZero(value / 1_00_00_000)}Cr`
  if (abs >= 1_00_000) return `₹${trimTrailingZero(value / 1_00_000)}L`
  return `₹${Math.round(value).toLocaleString('en-IN')}`
}

function trimTrailingZero(n: number): string {
  return n.toFixed(1).replace(/\.0$/, '')
}

export function formatRupeesSigned(value: number): string {
  const sign = value < 0 ? '-' : ''
  return `${sign}${formatRupees(Math.abs(value))}`
}

export function formatPercent(fraction: number, digits = 1): string {
  return `${(fraction * 100).toFixed(digits)}%`
}

export function formatDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function scoreBandLabel(band: string): string {
  switch (band) {
    case 'PROMPT_PAYER':
      return 'Prompt payer'
    case 'MODERATE_RISK':
      return 'Moderate delay risk'
    case 'HIGH_DELAY_RISK':
      return 'High delay risk'
    default:
      return band
  }
}

export function confidenceLabel(confidence: string): string {
  return confidence === 'PROVISIONAL' ? 'Provisional' : 'Established'
}

export type StampKind = 'late' | 'on-time' | 'review' | 'neutral'

/** Maps a payer score band (+ optional median days, for the stamp subtext)
 * onto a Stamp kind and its printed text, e.g. "HIGH DELAY RISK · 84D AVG". */
export function stampForBand(band: string, medianDays?: number | null): { kind: StampKind; text: string } {
  const suffix = medianDays != null ? ` · ${Math.round(medianDays)}D AVG` : ''
  switch (band) {
    case 'PROMPT_PAYER':
      return { kind: 'on-time', text: 'VERIFIED PROMPT PAYER' }
    case 'MODERATE_RISK':
      return { kind: 'review', text: `MODERATE DELAY RISK${suffix}` }
    case 'HIGH_DELAY_RISK':
      return { kind: 'late', text: `HIGH DELAY RISK${suffix}` }
    default:
      return { kind: 'neutral', text: band }
  }
}

/** Maps a Deduction Tracker row's class onto a Stamp kind and its printed
 * text, e.g. "UNEXPLAINED SHORTFALL". */
export function stampForDeductionClass(deductionClass: string): { kind: StampKind; text: string } {
  switch (deductionClass) {
    case 'TDS_EXPLAINED':
      return { kind: 'on-time', text: 'TDS EXPLAINED' }
    case 'CREDIT_NOTE_EXPLAINED':
      return { kind: 'on-time', text: 'CREDIT NOTE EXPLAINED' }
    case 'NARRATED_DEDUCTION':
      return { kind: 'review', text: 'NARRATED DEDUCTION' }
    case 'UNEXPLAINED_SHORTFALL':
      return { kind: 'late', text: 'UNEXPLAINED SHORTFALL' }
    default:
      return { kind: 'neutral', text: deductionClass }
  }
}

export const GLOSSARY: Record<string, string> = {
  UTR: 'A unique reference number for each bank transfer. It lets us match a payment to an invoice.',
  TDS: 'Tax Deducted at Source. The buyer keeps a small percentage and pays it to the government, so the amount received is a little less than the invoice.',
  'GSTR-1': 'The monthly GST return listing all sales invoices.',
  GSTIN: 'A 15-character GST number. Every registered business has one.',
  Udyam: "The government's MSME registration certificate, which sets a business's official size.",
  'Minimum-N': 'The smallest amount of data needed before we show a public number: 5 suppliers and 30 invoices.',
  Provisional: 'A temporary score, shown before there is enough data to be reliable.',
  Deferred: 'Postponed, not lost. The tax deduction is allowed later, in the year the invoice is actually paid.',
}

export function methodLabel(method: string): string {
  switch (method) {
    case 'EXACT_REF':
      return 'Exact reference'
    case 'EXACT_AMOUNT_TDS':
      return 'Exact amount (after TDS)'
    case 'SUBSET_SUM':
      return 'Batch payment'
    case 'PARTIAL':
      return 'Partial payment'
    case 'CREDIT_NOTE_NET':
      return 'Netted against credit note'
    case 'FUZZY':
      return 'AI suggestion, confirmed'
    default:
      return method
  }
}
