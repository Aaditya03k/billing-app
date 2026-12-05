import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Navigate, createBrowserRouter } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { Layout } from './components/Layout'
import { configured, supabase } from './lib/supabase'
import { CompanyDetail } from './pages/CompanyDetail'
import { Companies } from './pages/Companies'
import { InvoiceEditor } from './pages/InvoiceEditor'
import { Invoices } from './pages/Invoices'
import { Login } from './pages/Login'
import { SettingsPage } from './pages/Settings'

function Guard({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (!configured) return <p className="err" style={{ padding: 20 }}>Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example).</p>
  if (session === undefined) return <p style={{ padding: 20 }}>Loading…</p>
  return session ? <>{children}</> : <Navigate to="/login" replace />
}

export const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  {
    element: <Guard><Layout /></Guard>,
    children: [
      { index: true, element: <Navigate to="/invoices" replace /> },
      { path: 'invoices', element: <Invoices /> },
      { path: 'invoices/:id', element: <InvoiceEditor /> },
      { path: 'companies', element: <Companies /> },
      { path: 'companies/:id', element: <CompanyDetail /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
])
