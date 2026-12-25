import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { api } from '../lib/api'

const SUPPLIER_LINKS = [
  { to: '/onboard', label: '01 Onboarding' },
  { to: '/upload', label: '02 Upload' },
  { to: '/reconcile', label: '03 Reconciliation' },
  { to: '/supplier', label: '04 Payer score' },
  { to: '/quote', label: '05 Quote builder' },
  { to: '/pre-po', label: '06 Pre-PO check' },
]

const CFO_LINKS = [
  { to: '/cfo', label: '07 CFO shield' },
  { to: '/early-pay', label: '08 Early-pay simulator' },
  { to: '/payout', label: '09 Payout' },
  { to: '/badge', label: '10 Score update' },
]

function linkClasses(isActive: boolean): string {
  return `block rounded-md px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-navy text-paper' : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
  }`
}

export function Layout() {
  const [resetting, setResetting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  async function handleReset() {
    setResetting(true)
    try {
      await api.resetDemo()
      setToast('Demo reset. Back to the starting state.')
      setTimeout(() => window.location.assign('/'), 600)
    } catch {
      setToast('Could not reset - is the backend running?')
    } finally {
      setResetting(false)
      setTimeout(() => setToast(null), 4000)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <header className="flex items-center justify-between border-b border-ink/10 bg-paper px-4 py-3 sm:px-6">
        <NavLink to="/" className="font-display text-lg font-bold tracking-tight">
          Kal Aana
        </NavLink>
        <div className="flex items-center gap-3">
          <span className="hidden rounded-full border border-ink/15 px-3 py-1 font-mono text-xs text-ink-soft sm:inline">
            Fictional demo data
          </span>
          <button
            onClick={handleReset}
            disabled={resetting}
            className="rounded-md border border-ink/20 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-ink/5 disabled:opacity-50"
          >
            {resetting ? 'Resetting…' : 'Reset demo'}
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-56 shrink-0 border-r border-ink/10 bg-paper px-3 py-5 md:block">
          <NavLink to="/" className={({ isActive }) => linkClasses(isActive)}>
            00 Landing
          </NavLink>
          <p className="mb-1 mt-4 px-3 text-xs font-semibold uppercase tracking-wider text-ink-soft">Supplier</p>
          <nav className="space-y-0.5">
            {SUPPLIER_LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => linkClasses(isActive)}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <p className="mb-1 mt-4 px-3 text-xs font-semibold uppercase tracking-wider text-ink-soft">Buyer CFO</p>
          <nav className="space-y-0.5">
            {CFO_LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => linkClasses(isActive)}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 border-t border-ink/10 pt-3">
            <NavLink to="/method" className={({ isActive }) => linkClasses(isActive)}>
              11 Method & metrics
            </NavLink>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10">
          <Outlet />
        </main>
      </div>

      <footer className="border-t border-ink/10 px-4 py-4 text-center text-xs text-ink-soft sm:px-6">
        All data on this site is fictional demo data. No real companies, suppliers or payments are represented.
      </footer>

      {toast ? (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-md bg-ink px-4 py-2 text-sm text-paper shadow-card">
          {toast}
        </div>
      ) : null}
    </div>
  )
}
