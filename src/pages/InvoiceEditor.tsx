import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useBlocker, useParams } from 'react-router-dom'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { getCompany, getInvoice, getSettings, listProducts, nextInvoiceNo, saveInvoice, setStatus } from '../lib/api'
import { calcLine, calcTotals } from '../lib/calc'
import { fiscalYear, fmt2, fmtRate, invoiceFileName } from '../lib/format'
import { MAX_ROWS, emptySettings } from '../lib/types'
import type { Company, Invoice, InvoiceItem, Product, Settings } from '../lib/types'
import { amountInWords } from '../lib/words'

interface Row { product_id: string | null; description: string; hsn_code: string; rate: number; qty: string }
const blankRow = (): Row => ({ product_id: null, description: '', hsn_code: '', rate: 0, qty: '' })
const AUTOSAVE_MS = 1500

function toItems(rows: Row[]): InvoiceItem[] {
  return rows.flatMap((r, i) =>
    r.description || r.product_id
      ? [{ sl_no: i + 1, product_id: r.product_id, description: r.description, hsn_code: r.hsn_code, rate: r.rate, qty: Number(r.qty) || 0 }]
      : [],
  )
}

export function InvoiceEditor() {
  const { id = '' } = useParams()
  const [inv, setInv] = useState<Invoice | null>(null)
  const [rows, setRows] = useState<Row[]>(() => Array.from({ length: MAX_ROWS }, blankRow))
  const [company, setCompany] = useState<Company | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [settings, setSettings] = useState<Settings>(emptySettings)
  const [dirty, setDirty] = useState(false)
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [err, setErr] = useState('')
  const [reopenAsk, setReopenAsk] = useState(false)
  const [notice, setNotice] = useState<{ text: string; href?: string } | null>(null)
  const version = useRef(0)
  const latest = useRef({ inv, rows })
  latest.current = { inv, rows }

  useEffect(() => {
    (async () => {
      try {
        const [{ invoice, items }, s] = await Promise.all([getInvoice(id), getSettings()])
        setSettings(s); setInv(invoice)
        setCompany(await getCompany(invoice.company_id))
        setProducts(await listProducts(invoice.company_id))
        const r = Array.from({ length: MAX_ROWS }, blankRow)
        for (const it of items) if (it.sl_no >= 1 && it.sl_no <= MAX_ROWS) {
          r[it.sl_no - 1] = { product_id: it.product_id, description: it.description, hsn_code: it.hsn_code, rate: it.rate, qty: it.qty ? String(it.qty) : '' }
        }
        setRows(r)
      } catch (e) { setErr((e as Error).message) }
    })()
  }, [id])

  const locked = inv?.status === 'finalized'

  const save = useCallback(async (): Promise<boolean> => {
    const { inv: i, rows: r } = latest.current
    if (!i) return false
    const v = version.current
    setState('saving')
    try {
      await saveInvoice(i, toItems(r))
      if (version.current === v) setDirty(false)
      setState('saved'); setErr('')
      return true
    } catch (e) {
      const ex = e as Error & { code?: string }
      setState('error')
      setErr(ex.code === '23505' ? 'That invoice number is already used by another bill.' : ex.message)
      return false
    }
  }, [])

  const touch = () => { version.current++; setDirty(true) }
  const patch = (p: Partial<Invoice>) => { setInv((x) => (x ? { ...x, ...p } : x)); touch() }
  const patchRow = (i: number, p: Partial<Row>) => { setRows((l) => l.map((r, k) => (k === i ? { ...r, ...p } : r))); touch() }

  // Debounced autosave
  useEffect(() => {
    if (!dirty || locked) return
    const t = setTimeout(save, AUTOSAVE_MS)
    return () => clearTimeout(t)
  }, [dirty, inv, rows, locked, save])

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])
  const blocker = useBlocker(dirty)

  function pickProduct(i: number, pid: string) {
    const p = products.find((x) => x.id === pid)
    patchRow(i, p
      ? { product_id: p.id, description: p.description, hsn_code: p.hsn_code, rate: p.rate }
      : { product_id: null, description: '', hsn_code: '', rate: 0, qty: '' })
  }

  async function finalize() { if (await save()) { await setStatus(id, 'finalized'); setInv((x) => (x ? { ...x, status: 'finalized' } : x)) } }
  async function reopen() { await setStatus(id, 'draft'); setInv((x) => (x ? { ...x, status: 'draft' } : x)); setReopenAsk(false) }

  const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

  /** Renders the current (even unsaved) invoice to a PDF named "<Company>_<DD-MM-YYYY>_Inv-<no>.pdf". */
  async function makePdf(): Promise<File | null> {
    if (!inv || !company) return null
    const [{ pdf }, { InvoicePdf }] = await Promise.all([import('@react-pdf/renderer'), import('../pdf/InvoicePdf')])
    const blob = await pdf(<InvoicePdf settings={settings} company={company} invoice={inv} items={toItems(rows)} />).toBlob()
    return new File([blob], invoiceFileName(company.name, inv.invoice_date, inv.invoice_no), { type: 'application/pdf' })
  }

  function saveFile(file: File) {
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url; a.download = file.name; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }

  async function downloadPdf() {
    try { const f = await makePdf(); if (f) saveFile(f) } catch (e) { setErr((e as Error).message) }
  }

  /**
   * Phone: opens the system share sheet with the PDF attached (pick WhatsApp, then a chat).
   * Desktop: downloads the PDF and opens WhatsApp Desktop / WhatsApp Web – WhatsApp links cannot attach
   * files, so the PDF has to be attached from the chat (it is already in Downloads).
   */
  async function sharePdf() {
    if (!inv || !company) return
    const text = `Invoice ${inv.invoice_no} - ${company.name}`
    const wa = `https://wa.me/?text=${encodeURIComponent(text)}`
    const popup = isMobile() ? null : window.open('', '_blank') // open now, inside the click, so it is not blocked
    try {
      const file = await makePdf()
      if (!file) return
      const data = { files: [file], title: file.name, text }
      if (isMobile() && navigator.canShare?.(data)) {
        try { await navigator.share(data); return } catch (e) { if ((e as Error).name === 'AbortError') return }
      }
      saveFile(file)
      if (popup) popup.location.href = wa
      else if (isMobile()) window.location.href = wa
      setNotice({
        text: `${file.name} was downloaded. In WhatsApp, open the chat and attach it with the paperclip.`,
        href: popup ? undefined : wa,
      })
    } catch (e) {
      popup?.close()
      setErr((e as Error).message)
    }
  }

  async function changeDate(nd: string) {
    const crossesFy = nd && inv && fiscalYear(nd) !== fiscalYear(inv.invoice_date)
    patch({ invoice_date: nd })
    if (crossesFy) {
      try { patch({ invoice_no: await nextInvoiceNo(nd) }) } catch (e) { setErr((e as Error).message) }
    }
  }

  if (!inv) return <p className="err">{err || 'Loading…'}</p>

  const calcs = rows.map((r) => calcLine(Number(r.qty) || 0, r.rate, settings.default_gst_rate))
  const totals = calcTotals(calcs)
  const rate = settings.default_gst_rate
  const optionsFor = (r: Row) => products.filter((p) => p.active || p.id === r.product_id)

  return (
    <div>
      <p><Link to="/invoices">← Invoices</Link></p>
      <div className="row" style={{ marginBottom: 8 }}>
        <h1 style={{ flex: 1, margin: 0 }}>Invoice {inv.invoice_no} – {company?.name} <span className={`badge ${inv.status}`}>{inv.status}</span></h1>
        <span className="muted">{state === 'saving' ? 'Saving…' : dirty ? 'Unsaved changes' : state === 'saved' ? 'All changes saved' : ''}</span>
        <button onClick={downloadPdf}>Download PDF</button>
        <button onClick={sharePdf}>Share PDF</button>
        {locked
          ? <button onClick={() => setReopenAsk(true)}>Reopen</button>
          : <><button onClick={save} disabled={!dirty}>Save now</button><button className="primary" onClick={finalize}>Finalize</button></>}
      </div>
      {err && <p className="err">{err}</p>}
      {notice && <p className="muted">{notice.text} {notice.href && <a href={notice.href} target="_blank" rel="noreferrer">Open WhatsApp</a>}</p>}

      <div className="card">
        <div className="grid">
          <div><label>Invoice no. (resets every 1 April)</label><input type="number" disabled={locked} value={inv.invoice_no} onChange={(e) => patch({ invoice_no: Number(e.target.value) })} /></div>
          <div><label>Date</label><input type="date" disabled={locked} value={inv.invoice_date} onChange={(e) => changeDate(e.target.value)} /></div>
          <div><label>Copy</label><select disabled={locked} value={inv.copy_label} onChange={(e) => patch({ copy_label: e.target.value as Invoice['copy_label'] })}><option>Original</option><option>Duplicate</option><option>Triplicate</option></select></div>
          <div><label>Reverse charge</label><select disabled={locked} value={inv.reverse_charge} onChange={(e) => patch({ reverse_charge: e.target.value as Invoice['reverse_charge'] })}><option>Yes</option><option>No</option></select></div>
          <div><label>Date &amp; time of preparation</label><input disabled={locked} value={inv.prepared_at} onChange={(e) => patch({ prepared_at: e.target.value })} /></div>
          <div><label>Date &amp; time of removal</label><input disabled={locked} value={inv.removed_at} onChange={(e) => patch({ removed_at: e.target.value })} /></div>
          <div><label>Mode of transportation</label><input disabled={locked} value={inv.transport_mode} onChange={(e) => patch({ transport_mode: e.target.value })} /></div>
          <div><label>Vehicle regn. no</label><input disabled={locked} value={inv.vehicle_no} onChange={(e) => patch({ vehicle_no: e.target.value })} /></div>
        </div>
        <div className="grid" style={{ marginTop: 12 }}>
          <div><label>Billing address</label><textarea disabled={locked} value={inv.billing_address} onChange={(e) => patch({ billing_address: e.target.value })} /></div>
          <div><label>Shipping address</label><textarea disabled={locked} value={inv.shipping_address} onChange={(e) => patch({ shipping_address: e.target.value })} /></div>
        </div>
      </div>

      <table>
        <thead><tr>
          <th>#</th><th style={{ width: '24%' }}>Product</th><th>HSN</th><th className="num">Rate</th><th style={{ width: 110 }}>Qty</th>
          <th className="num">Amount</th><th className="num">CGST {rate}%</th><th className="num">SGST {rate}%</th><th className="num">Total (Rs)</th>
        </tr></thead>
        <tbody>
          {rows.map((r, i) => {
            const c = calcs[i]; const has = Boolean(r.product_id || r.description)
            return (
              <tr key={i}>
                <td>{i + 1}</td>
                <td>
                  <select disabled={locked} value={r.product_id ?? ''} onChange={(e) => pickProduct(i, e.target.value)}>
                    <option value="">{r.description && !r.product_id ? r.description : '—'}</option>
                    {optionsFor(r).map((p) => <option key={p.id} value={p.id}>{p.description}</option>)}
                  </select>
                </td>
                <td>{r.hsn_code}</td>
                <td className="num">{has ? fmtRate(r.rate) : ''}</td>
                <td><input type="number" min="0" step="any" disabled={locked || !has} value={r.qty} onChange={(e) => patchRow(i, { qty: e.target.value })} /></td>
                <td className="num">{has ? fmt2(c.amount) : ''}</td>
                <td className="num">{has ? fmt2(c.cgst) : ''}</td>
                <td className="num">{has ? fmt2(c.sgst) : ''}</td>
                <td className="num">{has ? fmt2(c.total) : ''}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <div className="card" style={{ marginTop: 12 }}>
        <div className="totals">
          <div><span>Total Taxable Amount</span><b>{fmt2(totals.taxable)}</b></div>
          <div><span>Total Tax</span><b>{fmt2(totals.tax)}</b></div>
          <div><span>Total Invoice Value</span><b>{fmt2(totals.invoiceValue)}</b></div>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>{amountInWords(totals.invoiceValue)}</p>
      </div>

      {reopenAsk && <ConfirmDialog message="Reopen this finalized invoice for editing?" confirmLabel="Reopen" onConfirm={reopen} onCancel={() => setReopenAsk(false)} />}
      {blocker.state === 'blocked' && (
        <ConfirmDialog message="You have unsaved changes. Leave without saving?" confirmLabel="Leave"
          onConfirm={() => blocker.proceed()} onCancel={() => blocker.reset()} />
      )}
    </div>
  )
}
