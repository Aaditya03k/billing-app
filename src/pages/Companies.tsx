import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listCompanies, saveCompany } from '../lib/api'
import type { Company } from '../lib/types'

export function Companies() {
  const nav = useNavigate()
  const [list, setList] = useState<Company[]>([])
  const [err, setErr] = useState('')
  useEffect(() => { listCompanies().then(setList).catch((e) => setErr(e.message)) }, [])

  async function add() {
    const name = window.prompt('Company name?')
    if (!name?.trim()) return
    try { const c = await saveCompany({ name: name.trim() }); nav(`/companies/${c.id}`) } catch (e) { setErr((e as Error).message) }
  }

  return (
    <div>
      <div className="row"><h1 style={{ flex: 1 }}>Companies</h1><button className="primary" onClick={add}>Add company</button></div>
      {err && <p className="err">{err}</p>}
      <table>
        <thead><tr><th>Name</th><th>GSTIN</th><th>Reverse charge</th></tr></thead>
        <tbody>
          {list.map((c) => (
            <tr key={c.id}><td><Link to={`/companies/${c.id}`}>{c.name}</Link></td><td>{c.gstin}</td><td>{c.reverse_charge_default}</td></tr>
          ))}
          {!list.length && <tr><td colSpan={3} className="muted">No companies yet.</td></tr>}
        </tbody>
      </table>
    </div>
  )
}
