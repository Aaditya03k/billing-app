import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export function Layout() {
  const nav = useNavigate()
  return (
    <>
      <nav>
        <NavLink to="/invoices">Invoices</NavLink>
        <NavLink to="/companies">Companies</NavLink>
        <NavLink to="/settings">Settings</NavLink>
        <span className="spacer" />
        <button onClick={async () => { await supabase.auth.signOut(); nav('/login') }}>Sign out</button>
      </nav>
      <main><Outlet /></main>
    </>
  )
}
