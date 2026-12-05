import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCompany, listProducts, saveCompany, saveProduct } from '../lib/api'
import type { Company, Product } from '../lib/types'

export function CompanyDetail() {
  const { id = '' } = useParams()
  const [c, setC] = useState<Company | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [msg, setMsg] = useState('')
  const [draft, setDraft] = useState({ description: '', hsn_code: '', rate: '' })

  const load = useCallback(async () => {
    try { setC(await getCompany(id)); setProducts(await listProducts(id)) } catch (e) { setMsg((e as Error).message) }
  }, [id])
  useEffect(() => { load() }, [load])

  if (!c) return <p className="err">{msg || 'Loading…'}</p>
  const set = <K extends keyof Company>(k: K, v: Company[K]) => setC({ ...c, [k]: v })

  async function saveCo() {
    try { await saveCompany(c!); setMsg('Company saved.') } catch (e) { setMsg((e as Error).message) }
  }
  async function saveRow(p: Product) {
    try { await saveProduct(p); setMsg(`Saved ${p.description}.`); await load() } catch (e) { setMsg((e as Error).message) }
  }
  async function addProduct() {
    if (!draft.description.trim()) return
    try {
      await saveProduct({ company_id: id, description: draft.description.trim(), hsn_code: draft.hsn_code, rate: Number(draft.rate) || 0, active: true })
      setDraft({ description: '', hsn_code: draft.hsn_code, rate: '' }); await load()
    } catch (e) { setMsg((e as Error).message) }
  }
  const upd = (pid: string, patch: Partial<Product>) => setProducts((l) => l.map((p) => (p.id === pid ? { ...p, ...patch } : p)))

  return (
    <div>
      <p><Link to="/companies">← Companies</Link></p>
      <div className="card">
        <h1>{c.name}</h1>
        <div className="grid">
          <div><label>Name</label><input value={c.name} onChange={(e) => set('name', e.target.value)} /></div>
          <div><label>GSTIN</label><input value={c.gstin} onChange={(e) => set('gstin', e.target.value)} /></div>
          <div><label>Reverse charge (default)</label>
            <select value={c.reverse_charge_default} onChange={(e) => set('reverse_charge_default', e.target.value as 'Yes' | 'No')}><option>Yes</option><option>No</option></select></div>
          {(['address_line1', 'address_line2', 'address_line3', 'address_line4'] as const).map((k, i) => (
            <div key={k}><label>Address line {i + 1}</label><input value={c[k]} onChange={(e) => set(k, e.target.value)} /></div>
          ))}
        </div>
        <div className="grid" style={{ marginTop: 12 }}>
          <div><label>Billing address</label><textarea value={c.billing_address} onChange={(e) => set('billing_address', e.target.value)} /></div>
          <div><label>Shipping address (optional)</label><textarea value={c.shipping_address} onChange={(e) => set('shipping_address', e.target.value)} /></div>
          <div><label>Notes</label><textarea value={c.notes} onChange={(e) => set('notes', e.target.value)} /></div>
        </div>
        <div className="row" style={{ marginTop: 12 }}><button className="primary" onClick={saveCo}>Save company</button><span className="muted">{msg}</span></div>
      </div>

      <h2>Products</h2>
      <table>
        <thead><tr><th>Description</th><th>HSN</th><th className="num">Rate</th><th>Active</th><th /></tr></thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} style={p.active ? undefined : { opacity: 0.55 }}>
              <td><input value={p.description} onChange={(e) => upd(p.id, { description: e.target.value })} /></td>
              <td><input value={p.hsn_code} onChange={(e) => upd(p.id, { hsn_code: e.target.value })} /></td>
              <td><input type="number" step="0.0001" value={p.rate} onChange={(e) => upd(p.id, { rate: Number(e.target.value) })} /></td>
              <td><input type="checkbox" checked={p.active} onChange={(e) => upd(p.id, { active: e.target.checked })} style={{ width: 'auto' }} /></td>
              <td><button onClick={() => saveRow(p)}>Save</button></td>
            </tr>
          ))}
          <tr>
            <td><input placeholder="New product description" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></td>
            <td><input placeholder="HSN" value={draft.hsn_code} onChange={(e) => setDraft({ ...draft, hsn_code: e.target.value })} /></td>
            <td><input type="number" step="0.0001" placeholder="Rate" value={draft.rate} onChange={(e) => setDraft({ ...draft, rate: e.target.value })} /></td>
            <td /><td><button className="primary" onClick={addProduct}>Add</button></td>
          </tr>
        </tbody>
      </table>
      <p className="muted">Editing a product's rate never changes existing invoices (rates are snapshotted per bill).</p>
    </div>
  )
}
