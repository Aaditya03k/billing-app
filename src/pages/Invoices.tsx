import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { createInvoice, deleteDraft, duplicateInvoice, getSettings, listCompanies, listInvoices, nextInvoiceNo } from '../lib/api'
import type { InvoiceRow } from '../lib/api'
import { calcLine, calcTotals } from '../lib/calc'
import { fmt2, fmtDate, fyLabel, todayISO } from '../lib/format'
import type { Company } from '../lib/types'

export function Invoices() {
  const nav = useNavigate()
  const [rows, setRows] = useState<InvoiceRow[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [rate, setRate] = useState(9)
  const [err, setErr] = useState('')
  const [fCompany, setFCompany] = useState('')
  const [fStatus, setFStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [del, setDel] = useState<InvoiceRow | null>(null)
  const [newCo, setNewCo] = useState('')

  const load = () => listInvoices().then(setRows).catch((e) => setErr(e.message))
  useEffect(() => {
    load()
    listCompanies().then(setCompanies).catch((e) => setErr(e.message))
    getSettings().then((s) => setRate(s.default_gst_rate)).catch(() => {})
  }, [])

  const shown = useMemo(
    () => rows.filter((r) => (!fCompany || r.company_id === fCompany) && (!fStatus || r.status === fStatus) && (!from || r.invoice_date >= from) && (!to || r.invoice_date <= to)),
    [rows, fCompany, fStatus, from, to],
  )
  const total = (r: InvoiceRow) => calcTotals(r.invoice_items.map((i) => calcLine(Number(i.qty), Number(i.rate), rate))).invoiceValue

  async function create() {
    const co = companies.find((c) => c.id === newCo)
    if (!co) return
    try { nav(`/invoices/${await createInvoice(co, { invoice_no: await nextInvoiceNo(todayISO()), invoice_date: todayISO() })}`) } catch (e) { setErr((e as Error).message) }
  }
  async function dup(r: InvoiceRow) {
    try { nav(`/invoices/${await duplicateInvoice(r.id, todayISO())}`) } catch (e) { setErr((e as Error).message) }
  }
  async function doDelete() {
    if (!del) return
    try { await deleteDraft(del.id); setDel(null); await load() } catch (e) { setErr((e as Error).message) }
  }

  return (
    <div>
      <h1>Invoices</h1>
      <div className="card row">
        <select style={{ width: 240 }} value={newCo} onChange={(e) => setNewCo(e.target.value)}>
          <option value="">Select company for new bill…</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="primary" disabled={!newCo} onClick={create}>New invoice</button>
      </div>
      <div className="row" style={{ marginBottom: 10 }}>
        <select style={{ width: 200 }} value={fCompany} onChange={(e) => setFCompany(e.target.value)}>
          <option value="">All companies</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select style={{ width: 140 }} value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
          <option value="">All statuses</option><option value="draft">Draft</option><option value="finalized">Finalized</option>
        </select>
        <input type="date" style={{ width: 150 }} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
        <input type="date" style={{ width: 150 }} value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
      </div>
      {err && <p className="err">{err}</p>}
      <table>
        <thead><tr><th>No</th><th>Date</th><th>Company</th><th className="num">Total</th><th>Status</th><th /></tr></thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.id}>
              <td><Link to={`/invoices/${r.id}`}>{r.invoice_no}</Link> <span className="muted">{r.fy != null ? fyLabel(r.fy) : ''}</span></td>
              <td>{fmtDate(r.invoice_date)}</td>
              <td>{r.company?.name}</td>
              <td className="num">{fmt2(total(r))}</td>
              <td><span className={`badge ${r.status}`}>{r.status}</span></td>
              <td className="row" style={{ justifyContent: 'flex-end' }}>
                <button onClick={() => nav(`/invoices/${r.id}`)}>Open</button>
                <button onClick={() => dup(r)}>Duplicate</button>
                {r.status === 'draft' && <button className="danger" onClick={() => setDel(r)}>Delete</button>}
              </td>
            </tr>
          ))}
          {!shown.length && <tr><td colSpan={6} className="muted">No invoices.</td></tr>}
        </tbody>
      </table>
      {del && <ConfirmDialog message={`Delete draft invoice ${del.invoice_no}?`} confirmLabel="Delete" onConfirm={doDelete} onCancel={() => setDel(null)} />}
    </div>
  )
}
