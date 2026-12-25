import { Outlet } from 'react-router-dom'
import { TopNav } from '../components/TopNav'

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <TopNav />
      <main className="relative z-[1] flex-1">
        <Outlet />
      </main>
      <footer className="relative z-[1] border-t border-rule-hairline px-4 py-4 text-center font-mono text-xs text-ink-muted sm:px-6 lg:px-8">
        All data on this site is fictional demo data. No real companies, suppliers or payments are represented.
      </footer>
    </div>
  )
}
