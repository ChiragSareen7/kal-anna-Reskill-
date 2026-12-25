import {
  BadgeCheck,
  ChevronDown,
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
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { NotificationBell } from './NotificationBell'
import { api } from '../lib/api'

interface NavItem {
  to: string
  label: string
  icon: typeof LineChart
}

const SUPPLIER_ITEMS: NavItem[] = [
  { to: '/onboard', label: 'Onboarding', icon: UploadCloud },
  { to: '/upload', label: 'Upload', icon: FileUp },
  { to: '/reconcile', label: 'Reconciliation', icon: GitMerge },
  { to: '/control-center', label: 'Control Center', icon: LayoutDashboard },
  { to: '/supplier', label: 'Payer score', icon: LineChart },
  { to: '/quote', label: 'Quote builder', icon: Repeat },
  { to: '/pre-po', label: 'Pre-PO check', icon: Search },
]

const CFO_ITEMS: NavItem[] = [
  { to: '/buyer-center', label: 'Buyer Center', icon: LayoutDashboard },
  { to: '/cfo', label: 'CFO shield', icon: ShieldCheck },
  { to: '/early-pay', label: 'Early-pay simulator', icon: Wallet },
  { to: '/payout', label: 'Payout', icon: Repeat },
  { to: '/badge', label: 'Score update', icon: BadgeCheck },
]

function NavDropdown({ label, items, active }: { label: string; items: NavItem[]; active: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
          active ? 'text-brand-light' : 'text-ink-soft hover:text-ink'
        }`}
      >
        {label}
        <ChevronDown size={14} className={`transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <div className="absolute left-0 top-full z-30 mt-1 w-56 rounded-xl border border-white/10 bg-base-raised p-1.5 shadow-card shadow-black/60">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-brand/15 text-brand-light' : 'text-ink-soft hover:bg-white/5 hover:text-ink'
                }`
              }
            >
              <item.icon size={15} strokeWidth={1.75} /> {item.label}
            </NavLink>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function TopNav() {
  const location = useLocation()
  const [resetting, setResetting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const onSupplierSection = SUPPLIER_ITEMS.some((i) => i.to === location.pathname)
  const onCfoSection = CFO_ITEMS.some((i) => i.to === location.pathname)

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
    <>
      <header className="sticky top-0 z-40 border-b border-white/5 bg-base/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2 font-display text-lg font-bold tracking-tight text-ink"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-brand to-up text-xs text-[#060810]">
                K
              </span>
              Kal Aana
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              <NavDropdown label="Supplier" items={SUPPLIER_ITEMS} active={onSupplierSection} />
              <NavDropdown label="Buyer CFO" items={CFO_ITEMS} active={onCfoSection} />
              <NavLink
                to="/leaderboard"
                className={({ isActive }) =>
                  `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'text-brand-light' : 'text-ink-soft hover:text-ink'}`
                }
              >
                <Trophy size={14} /> Leaderboard
              </NavLink>
              <NavLink
                to="/method"
                className={({ isActive }) =>
                  `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'text-brand-light' : 'text-ink-soft hover:text-ink'}`
                }
              >
                <ScrollText size={14} /> Method
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-xs text-ink-soft lg:inline">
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
        </div>
      </header>

      {toast ? (
        <div className="glass fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg px-4 py-2 text-sm text-ink shadow-card">
          {toast}
        </div>
      ) : null}
    </>
  )
}
