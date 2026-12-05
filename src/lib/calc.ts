export interface LineCalc {
  amount: number
  cgst: number
  sgst: number
  total: number
}

export interface Totals {
  taxable: number
  tax: number
  invoiceValue: number
}

/** Round to 2 decimals (half away from zero, tolerant of binary float noise). */
export function round2(n: number): number {
  const sign = n < 0 ? -1 : 1
  return (sign * Math.round(Math.abs(n) * 100 + 1e-7)) / 100
}

/** Full precision per line; round only when displaying. `gstRate` applies to CGST and SGST each (e.g. 9). */
export function calcLine(qty: number, rate: number, gstRate: number): LineCalc {
  const amount = (Number(qty) || 0) * (Number(rate) || 0)
  const cgst = (amount * gstRate) / 100
  const sgst = (amount * gstRate) / 100
  return { amount, cgst, sgst, total: amount + cgst + sgst }
}

export function calcTotals(lines: LineCalc[]): Totals {
  let taxable = 0
  let tax = 0
  for (const l of lines) {
    taxable += l.amount
    tax += l.cgst + l.sgst
  }
  return {
    taxable: round2(taxable),
    tax: round2(tax),
    invoiceValue: round2(taxable + tax), // from the unrounded values
  }
}
