const ONES = [
  '', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN',
  'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN',
]
const TENS = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY']

function below100(n: number): string {
  if (n < 20) return ONES[n]
  return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '')
}

function below1000(n: number): string {
  const h = Math.floor(n / 100)
  const r = n % 100
  const parts: string[] = []
  if (h) parts.push(ONES[h] + ' HUNDRED')
  if (r) parts.push((h ? 'AND ' : '') + below100(r))
  return parts.join(' ')
}

/** Indian numbering (crore / lakh / thousand) for a non-negative integer. */
export function integerToWords(n: number): string {
  if (n === 0) return 'ZERO'
  const crore = Math.floor(n / 10000000)
  const lakh = Math.floor((n % 10000000) / 100000)
  const thousand = Math.floor((n % 100000) / 1000)
  const rest = n % 1000
  const parts: string[] = []
  if (crore) parts.push(integerToWords(crore) + (crore === 1 ? ' CRORE' : ' CRORES'))
  if (lakh) parts.push(below100(lakh) + (lakh === 1 ? ' LAKH' : ' LAKHS'))
  if (thousand) parts.push(below100(thousand) + ' THOUSAND')
  if (rest) {
    // "AND" only joins a trailing sub-100 remainder to larger units, e.g. "... THOUSAND AND FIFTY"
    parts.push(rest < 100 && parts.length ? 'AND ' + below100(rest) : below1000(rest))
  }
  return parts.join(' ')
}

/** e.g. 596692.92 -> "FIVE LAKHS NINETY SIX THOUSAND SIX HUNDRED AND NINETY TWO RUPEES AND NINETY TWO PAISE ONLY" */
export function amountInWords(amount: number): string {
  const totalPaise = Math.round(Math.abs(amount) * 100 + 1e-7)
  const rupees = Math.floor(totalPaise / 100)
  const paise = totalPaise % 100
  let out = integerToWords(rupees) + ' RUPEES'
  if (paise) out += ' AND ' + below100(paise) + ' PAISE'
  return out + ' ONLY'
}
