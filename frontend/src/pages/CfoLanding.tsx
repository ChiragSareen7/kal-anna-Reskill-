import { ArrowRight, Building2, Clock, ShieldCheck, TrendingDown, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PrimaryButton } from '../components/ui'

const HIGHLIGHTS = [
  {
    icon: Clock,
    title: 'The year-end clock',
    body: "A live countdown to 31 March, with every unpaid MSME invoice that's at risk of becoming non-deductible.",
  },
  {
    icon: ShieldCheck,
    title: 'Scope, handled honestly',
    body: 'Micro and Small included, Trading flagged for review, Medium excluded - judged on the transaction date, not today.',
  },
  {
    icon: TrendingDown,
    title: 'Net benefit, not spin',
    body: 'The early-pay simulator shows the real number - financing cost and all. It can come out negative, and we say so.',
  },
  {
    icon: Wallet,
    title: 'One click to settle',
    body: 'Pay the at-risk invoices early through a partner NBFC and keep the deduction - simulated here, real in production.',
  },
]

export function CfoLanding() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [company] = useState('Apex Auto OEM Ltd (Demo)')

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-xs font-semibold text-brand-light">
            <Building2 size={13} strokeWidth={2} /> Buyer CFO
          </span>
          <h1 className="mt-5 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
            Section 37(2)(g) made late payment your problem too.
          </h1>
          <p className="mt-5 max-w-lg text-lg text-ink-soft">
            If an MSME invoice is still unpaid when the financial year ends, you lose the deduction for now. Kal Aana
            shows you the exposure before 31 March, and the honest cost of paying early instead.
          </p>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {HIGHLIGHTS.map((h) => (
              <div key={h.title} className="glass rounded-xl p-5">
                <h.icon size={18} strokeWidth={1.75} className="text-brand-light" />
                <h3 className="mt-3 font-display text-sm font-semibold text-ink">{h.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">{h.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="glass rounded-2xl p-7">
          <p className="font-mono text-xs uppercase tracking-wider text-ink-soft">
            Demo sign-up - nothing is sent anywhere
          </p>
          <h2 className="mt-2 font-display text-xl font-bold text-ink">See your tax-risk dashboard</h2>
          <div className="mt-6 space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-ink-soft">Your name</span>
              <input
                className="input"
                placeholder="e.g. Priya Menon, Finance"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-ink-soft">Company</span>
              <input className="input" value={company} disabled />
            </label>
          </div>
          <PrimaryButton
            className="mt-6 flex w-full items-center justify-center gap-2"
            onClick={() => navigate('/cfo')}
          >
            View CFO Shield <ArrowRight size={16} />
          </PrimaryButton>
          <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-soft">
            <ShieldCheck size={13} /> Pre-loaded with the hero dataset. No signup data leaves your browser.
          </p>
        </div>
      </div>
    </div>
  )
}
