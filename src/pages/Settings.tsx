import { useEffect, useState } from 'react'
import { getSettings, saveSettings } from '../lib/api'
import { SUPPLIER } from '../lib/supplier'
import { emptySettings } from '../lib/types'
import type { Settings } from '../lib/types'

export function SettingsPage() {
  const [s, setS] = useState<Settings>(emptySettings)
  const [msg, setMsg] = useState('')
  useEffect(() => { getSettings().then(setS).catch((e) => setMsg(e.message)) }, [])
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((p) => ({ ...p, [k]: v }))

  async function save() {
    try { await saveSettings(s); setMsg('Saved.') } catch (e) { setMsg((e as Error).message) }
  }

  return (
    <div className="card">
      <h1>Settings</h1>
      <p className="muted">
        Supplier: <b>{SUPPLIER.name}</b> · GSTIN <b>{SUPPLIER.gstin}</b> (fixed, printed on every invoice)
      </p>
      <div className="grid">
        <div><label>Authorised signatory</label><input value={s.authorised_signatory} onChange={(e) => set('authorised_signatory', e.target.value)} /></div>
        <div><label>GST rate (each for CGST and SGST, %)</label><input type="number" step="0.01" value={s.default_gst_rate} onChange={(e) => set('default_gst_rate', Number(e.target.value))} /></div>
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="primary" onClick={save}>Save</button><span className="muted">{msg}</span>
      </div>
    </div>
  )
}
