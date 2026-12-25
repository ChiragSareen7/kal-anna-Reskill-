import { Outlet } from 'react-router-dom'
import { TopNav } from '../components/TopNav'

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-base text-ink">
      <div className="pointer-events-none fixed inset-0 bg-grid-fade" />
      <div className="relative z-10 flex min-h-screen flex-col">
        <TopNav />
        <main className="flex-1">
          <Outlet />
        </main>
        <footer className="border-t border-white/5 px-4 py-4 text-center text-xs text-ink-soft sm:px-6 lg:px-8">
          All data on this site is fictional demo data. No real companies, suppliers or payments are represented.
        </footer>
      </div>
    </div>
  )
}
