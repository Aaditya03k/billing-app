// Seeds the sample supplier, company, products and invoice no. 9. Usage: npm run seed
// Needs VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, SEED_EMAIL, SEED_PASSWORD in .env (never committed).
import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'
import { SEED } from './seed-data'

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key, SEED_EMAIL: email, SEED_PASSWORD: password } = process.env
if (!url || !key || !email || !password) throw new Error('Set VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, SEED_EMAIL, SEED_PASSWORD in .env')

const sb = createClient(url, key)
const maybe = <T,>(r: { data: T; error: { message: string } | null }, what: string): T => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`)
  return r.data
}
const chk = <T,>(r: { data: T; error: { message: string } | null }, what: string): NonNullable<T> => {
  const d = maybe(r, what)
  if (d == null) throw new Error(`${what}: no data returned`)
  return d as NonNullable<T>
}

const login = await sb.auth.signInWithPassword({ email, password })
if (login.error) throw new Error(`login: ${login.error.message}`)

chk(await sb.from('settings').upsert(SEED.settings, { onConflict: 'owner_id' }), 'settings')

const existing = maybe(await sb.from('companies').select('id').eq('name', SEED.company.name).maybeSingle(), 'company lookup')
const company = existing ?? chk(await sb.from('companies').insert(SEED.company).select('id').single(), 'company')

chk(
  await sb.from('products').upsert(SEED.products.map((p) => ({ ...p, company_id: company.id, active: true })), { onConflict: 'company_id,description' }),
  'products',
)
const products = chk(await sb.from('products').select('id,description').eq('company_id', company.id), 'products read')

const dup = maybe(await sb.from('invoices').select('id').eq('invoice_no', SEED.sampleInvoiceNo).maybeSingle(), 'invoice lookup')
if (!dup) {
  const inv = chk(
    await sb.from('invoices').insert({
      company_id: company.id, invoice_no: SEED.sampleInvoiceNo, invoice_date: SEED.sampleInvoiceDate,
      reverse_charge: SEED.company.reverse_charge_default, billing_address: SEED.company.billing_address, shipping_address: '',
    }).select('id').single(),
    'invoice',
  )
  const items = SEED.products.map((p, i) => ({
    invoice_id: inv.id, sl_no: i + 1, product_id: products.find((x) => x.description === p.description)?.id ?? null,
    description: p.description, hsn_code: p.hsn_code, rate: p.rate, qty: SEED.sampleQty[i],
  }))
  chk(await sb.from('invoice_items').insert(items), 'items')
}
console.log('Seed complete.')
