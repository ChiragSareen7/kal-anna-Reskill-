import {
  BadgeCheck,
  FileUp,
  GitMerge,
  LayoutDashboard,
  LineChart,
  Repeat,
  ScrollText,
  Search,
  ShieldCheck,
  Trophy,
  UploadCloud,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { api } from '../lib/api'
import { NotificationBell } from '../components/NotificationBell'

const SUPPLIER_LINKS = [
  { to: '/onboard', label: 'Onboarding', icon: UploadCloud },
  { to: '/upload', label: 'Upload', icon: FileUp },
  { to: '/reconcile', label: 'Reconciliation', icon: GitMerge },
  { to: '/control-center', label: 'Control Center', icon: LayoutDashboard },
  { to: '/supplier', label: 'Payer score', icon: LineChart },
  { to: '/quote', label: 'Quote builder', icon: Repeat },
  { to: '/pre-po', label: 'Pre-PO check', icon: Search },
  { to: '/leaderboard', label: 'Buyer leaderboard', icon: Trophy },
]

const CFO_LINKS = [
  { to: '/cfo', label: 'CFO shield', icon: ShieldCheck },
  { to: '/early-pay', label: 'Early-pay simulator', icon: Wallet },
  { to: '/payout', label: 'Payout', icon: Repeat },
  { to: '/badge', label: 'Score update', icon: BadgeCheck },
]

function linkClasses(isActive: boolean): string {
  return `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-brand/15 text-brand-light shadow-[inset_0_0_0_1px_rgba(108,140,255,0.3)]'
      : 'text-ink-soft hover:bg-white/5 hover:text-ink'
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
    <div className="flex min-h-screen flex-col bg-base text-ink">
      <div className="pointer-events-none fixed inset-0 bg-grid-fade" />
      <header className="relative z-10 flex items-center justify-between border-b border-white/5 bg-base/80 px-4 py-3 backdrop-blur-xl sm:px-6">
        <NavLink to="/" className="flex items-center gap-2 font-display text-lg font-bold tracking-tight">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-brand to-up text-xs text-[#060810]">
            K
          </span>
          Kal Aana
        </NavLink>
        <div className="flex items-center gap-3">
          <span className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-xs text-ink-soft sm:inline">
            Fictional demo data
          </span>
          <NotificationBell />
          <button
            onClick={handleReset}
            disabled={resetting}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-white/20 disabled:opacity-50"
          >
            {resetting ? 'Resetting…' : 'Reset demo'}
          </button>
        </div>
      </header>

      <div className="relative z-10 flex flex-1">
        <aside className="hidden w-60 shrink-0 border-r border-white/5 bg-base/40 px-3 py-5 md:block">
          <NavLink to="/" className={({ isActive }) => linkClasses(isActive)}>
            <LayoutDashboard size={16} strokeWidth={1.75} /> Home
          </NavLink>
          <p className="mb-1 mt-5 px-3 text-xs font-semibold uppercase tracking-wider text-ink-soft/70">Supplier</p>
          <nav className="space-y-0.5">
            {SUPPLIER_LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => linkClasses(isActive)}>
                <l.icon size={16} strokeWidth={1.75} /> {l.label}
              </NavLink>
            ))}
          </nav>
          <p className="mb-1 mt-5 px-3 text-xs font-semibold uppercase tracking-wider text-ink-soft/70">Buyer CFO</p>
          <nav className="space-y-0.5">
            {CFO_LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => linkClasses(isActive)}>
                <l.icon size={16} strokeWidth={1.75} /> {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-5 border-t border-white/5 pt-3">
            <NavLink to="/method" className={({ isActive }) => linkClasses(isActive)}>
              <ScrollText size={16} strokeWidth={1.75} /> Method &amp; metrics
            </NavLink>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10">
          <Outlet />
        </main>
      </div>

      <footer className="relative z-10 border-t border-white/5 px-4 py-4 text-center text-xs text-ink-soft sm:px-6">
        All data on this site is fictional demo data. No real companies, suppliers or payments are represented.
      </footer>

      {toast ? (
        <div className="glass fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg px-4 py-2 text-sm text-ink shadow-card">
          {toast}
        </div>
      ) : null}
    </div>
  )
}
