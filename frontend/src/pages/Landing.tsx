import { Link } from 'react-router-dom'
import { Card } from '../components/ui'

export function Landing() {
  return (
    <div className="mx-auto max-w-4xl py-8">
      <p className="mb-2 font-mono text-sm uppercase tracking-widest text-orange">Kal Aana</p>
      <h1 className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
        Late payment finally has a price tag.
      </h1>
      <p className="mt-4 max-w-xl text-lg text-ink-soft">
        Apex Auto OEM pays its suppliers in 84 days on average. The legal limit is 45. Kal Aana turns that into a score
        - for suppliers to price around, and for buyers to manage before it becomes a tax problem.
      </p>

      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        <Link to="/onboard">
          <Card className="h-full cursor-pointer transition hover:-translate-y-0.5 hover:shadow-lg">
            <p className="font-mono text-xs uppercase tracking-wider text-green-dark">Free</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-ink">I'm a supplier</h2>
            <p className="mt-2 text-sm text-ink-soft">
              Upload your invoices and bank statement. See how fast each buyer really pays you, and price your quotes to
              cover the wait.
            </p>
          </Card>
        </Link>
        <Link to="/cfo">
          <Card className="h-full cursor-pointer transition hover:-translate-y-0.5 hover:shadow-lg">
            <p className="font-mono text-xs uppercase tracking-wider text-navy">Buyer CFO</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-ink">I run the finance team</h2>
            <p className="mt-2 text-sm text-ink-soft">
              See which unpaid MSME invoices put you at tax risk before 31 March, and the honest cost of paying them
              early.
            </p>
          </Card>
        </Link>
      </div>

      <p className="mt-10 text-sm text-ink-soft">
        Ledger line and method behind every number:{' '}
        <Link to="/method" className="underline">
          see the methodology
        </Link>
        .
      </p>
    </div>
  )
}
