import { describe, expect, it } from 'vitest'
import { calcLine, calcTotals } from './calc'
import { fiscalYear, fyLabel, invoiceFileName } from './format'
import { amountInWords } from './words'

const rates = [0.263, 0.273, 0.436, 0.263, 0.263, 0.263, 0.25, 0.622, 0.313, 0.473, 0.273]
const qtys = [100680, 176440, 387948, 13811, 127736, 59176, 60792, 126504, 144557, 70312, 134440]

describe('sample invoice no. 9', () => {
  const lines = qtys.map((q, i) => calcLine(q, rates[i], 9))
  const t = calcTotals(lines)

  it('matches expected totals', () => {
    expect(t.taxable).toBe(505671.96)
    expect(t.tax).toBe(91020.95)
    expect(t.invoiceValue).toBe(596692.92)
  })

  it('computes a line correctly', () => {
    const l = calcLine(100680, 0.263, 9)
    expect(l.amount).toBeCloseTo(26478.84, 2)
    expect(l.cgst).toBeCloseTo(2383.10, 2)
  })

  it('writes the amount in Indian words', () => {
    expect(amountInWords(t.invoiceValue)).toBe(
      'FIVE LAKHS NINETY SIX THOUSAND SIX HUNDRED AND NINETY TWO RUPEES AND NINETY TWO PAISE ONLY',
    )
  })
})

describe('amountInWords', () => {
  it('handles crores, lakhs and whole rupees', () => {
    expect(amountInWords(12345678)).toBe(
      'ONE CRORE TWENTY THREE LAKHS FORTY FIVE THOUSAND SIX HUNDRED AND SEVENTY EIGHT RUPEES ONLY',
    )
    expect(amountInWords(100000)).toBe('ONE LAKH RUPEES ONLY')
    expect(amountInWords(0.5)).toBe('ZERO RUPEES AND FIFTY PAISE ONLY')
  })
})


describe('financial year', () => {
  it('rolls over on 1 April', () => {
    expect(fiscalYear('2027-03-31')).toBe(2026)
    expect(fiscalYear('2027-04-01')).toBe(2027)
    expect(fiscalYear('2026-09-27')).toBe(2026)
    expect(fyLabel(2026)).toBe('2026-27')
    expect(fyLabel(2099)).toBe('2099-00')
  })
})

describe('invoiceFileName', () => {
  it('uses company name and billing date', () => {
    expect(invoiceFileName('BESMAK COMPONENTS (P) LTD', '2026-09-27', 9)).toBe('BESMAK COMPONENTS (P) LTD_27-09-2026_Inv-9.pdf')
    expect(invoiceFileName('A/B: "C"', '2026-01-05', 1)).toBe('A B C_05-01-2026_Inv-1.pdf')
  })
})
