// Renders sample invoice no. 9 (11 products) to out/sample-invoice.pdf for visual comparison.
import { renderToFile } from '@react-pdf/renderer'
import { mkdirSync } from 'node:fs'
import { InvoicePdf } from '../src/pdf/InvoicePdf'
import { SEED } from '../supabase/seed-data'

mkdirSync('out', { recursive: true })
const c = SEED.company
const items = SEED.products.map((p, i) => ({
  sl_no: i + 1, product_id: null, description: p.description, hsn_code: p.hsn_code, rate: p.rate, qty: SEED.sampleQty[i],
}))
await renderToFile(
  <InvoicePdf
    settings={SEED.settings}
    company={{ id: 'x', ...c }}
    invoice={{
      id: 'x', company_id: 'x', invoice_no: 9, invoice_date: '2026-09-27', status: 'draft', copy_label: 'Original',
      reverse_charge: c.reverse_charge_default, prepared_at: '', removed_at: '', transport_mode: '', vehicle_no: '',
      billing_address: c.billing_address, shipping_address: c.shipping_address,
    }}
    items={items}
  />,
  'out/sample-invoice.pdf',
)
console.log('wrote out/sample-invoice.pdf')
