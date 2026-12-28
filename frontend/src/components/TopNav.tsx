import {
  BadgeCheck,
  CalendarCheck,
  ChevronDown,
  FileText,
  FileUp,
  GitMerge,
  LayoutDashboard,
  LineChart,
  MessageSquareWarning,
  Receipt,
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

const RECORDS_ITEMS: NavItem[] = [
  { to: '/deductions', label: 'Deduction Tracker', icon: Receipt },
  { to: '/compliance', label: 'Compliance Calendar', icon: CalendarCheck },
  { to: '/disputes', label: 'Dispute Timeline', icon: MessageSquareWarning },
  { to: '/contracts', label: 'Contract Vault', icon: FileText },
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
        className={`relative flex items-center gap-1 px-3 py-2 font-body text-sm font-medium transition ${
          active ? 'text-ink' : 'text-ink-secondary hover:text-ink'
        }`}
      >
        {label}
        <ChevronDown size={14} className={`transition ${open ? 'rotate-180' : ''}`} />
        {active ? <span className="absolute inset-x-3 -bottom-[1px] h-[2px] bg-ink" /> : null}
      </button>
      {open ? (
        <div className="absolute left-0 top-full z-30 mt-1 w-56 rounded-[3px] border border-rule-hairline bg-paper-sheet p-1.5 shadow-stack">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-[3px] px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-paper-inset text-ink' : 'text-ink-secondary hover:bg-paper-inset hover:text-ink'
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
  const onRecordsSection = RECORDS_ITEMS.some((i) => i.to === location.pathname)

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
      <header className="sticky top-0 z-40 h-16 border-b border-rule-hairline bg-paper">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex shrink-0 items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] border-vermilion bg-vermilion-bg font-mono text-xs font-bold text-vermilion">
                KA
              </span>
              <span className="flex flex-col justify-center gap-0.5">
                <span className="font-display text-[20px] leading-none text-ink">Kal Aana</span>
                <span className="font-mono text-[9.5px] uppercase leading-none tracking-[0.14em] text-ink-muted">
                  Payer Bureau · IN
                </span>
              </span>
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              <NavDropdown label="Supplier" items={SUPPLIER_ITEMS} active={onSupplierSection} />
              <NavDropdown label="Buyer CFO" items={CFO_ITEMS} active={onCfoSection} />
              <NavDropdown label="Records" items={RECORDS_ITEMS} active={onRecordsSection} />
              <NavLink
                to="/leaderboard"
                className={({ isActive }) =>
                  `relative flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition ${isActive ? 'text-ink' : 'text-ink-secondary hover:text-ink'}`
                }
              >
                {({ isActive }) => (
                  <>
                    <Trophy size={14} /> Leaderboard
                    {isActive ? <span className="absolute inset-x-3 -bottom-[1px] h-[2px] bg-ink" /> : null}
                  </>
                )}
              </NavLink>
              <NavLink
                to="/method"
                className={({ isActive }) =>
                  `relative flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition ${isActive ? 'text-ink' : 'text-ink-secondary hover:text-ink'}`
                }
              >
                {({ isActive }) => (
                  <>
                    <ScrollText size={14} /> Method
                    {isActive ? <span className="absolute inset-x-3 -bottom-[1px] h-[2px] bg-ink" /> : null}
                  </>
                )}
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-[3px] border border-rule-hairline bg-paper-inset px-3 py-1 font-mono text-[10px] uppercase tracking-wide text-ink-secondary lg:inline">
              Demo Ledger · Fictional Data
            </span>
            <NotificationBell />
            <button
              onClick={handleReset}
              disabled={resetting}
              className="rounded-[3px] border border-ink px-3 py-1.5 font-mono text-xs font-semibold text-ink transition hover:bg-ink hover:text-paper-sheet disabled:opacity-50"
            >
              {resetting ? 'Resetting…' : 'Reset Demo'}
            </button>
          </div>
        </div>
      </header>

      {toast ? (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-[3px] border border-rule-hairline bg-paper-sheet px-4 py-2 text-sm text-ink shadow-stack">
          {toast}
        </div>
      ) : null}
    </>
  )
}
