import { Link, Outlet, useLocation } from 'react-router-dom'

const NAV_LINKS = [
  { to: '/#features', label: 'Features' },
  { to: '/#how-it-works', label: 'How it works' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/method', label: 'Method' },
]

export function MarketingLayout() {
  const location = useLocation()

  return (
    <div className="min-h-screen bg-base text-ink">
      <div className="pointer-events-none fixed inset-0 bg-grid-fade" />
      <header className="sticky top-0 z-40 border-b border-white/5 bg-base/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold tracking-tight">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-brand to-up text-xs text-[#060810]">
              K
            </span>
            Kal Aana
          </Link>
          <nav className="hidden items-center gap-7 md:flex">
            {NAV_LINKS.map((l) => (
              <a key={l.to} href={l.to} className="text-sm font-medium text-ink-soft transition hover:text-ink">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to="/suppliers"
              className="hidden rounded-lg border border-white/10 px-4 py-2 text-sm font-semibold text-ink transition hover:border-white/20 sm:inline-block"
            >
              For suppliers
            </Link>
            <Link
              to="/for-cfos"
              className="rounded-lg bg-gradient-to-r from-brand to-brand-light px-4 py-2 text-sm font-semibold text-[#060810] shadow-glow shadow-brand/30 transition hover:brightness-110"
            >
              For CFOs
            </Link>
          </div>
        </div>
      </header>

      <Outlet key={location.pathname} />

      <footer className="relative z-10 border-t border-white/5 px-4 py-10 text-sm text-ink-soft sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <p>© 2026 Kal Aana (Demo). Fictional demo data - no real companies, suppliers or payments are represented.</p>
          <div className="flex gap-6">
            <Link to="/method" className="hover:text-ink">
              Method
            </Link>
            <Link to="/suppliers" className="hover:text-ink">
              Suppliers
            </Link>
            <Link to="/for-cfos" className="hover:text-ink">
              CFOs
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
