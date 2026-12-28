import {
  ArrowRight,
  Building2,
  CalendarCheck,
  Clock,
  FileText,
  MessageSquareWarning,
  Receipt,
  ShieldCheck,
  TrendingDown,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PrimaryButton } from '../components/ui'

const RECORDS_FEATURES = [
  { icon: Receipt, title: 'Deduction Tracker', body: 'See every short payment and whether the gap is explained.', to: '/deductions' },
  { icon: CalendarCheck, title: 'Compliance Calendar', body: 'Udyam, returns and certifications, tracked against real due dates.', to: '/compliance' },
  { icon: MessageSquareWarning, title: 'Dispute Timeline', body: 'One shared timeline both parties post to - no side-channel claims.', to: '/disputes' },
  { icon: FileText, title: 'Contract Vault', body: 'Upload a contract, get a rule-based, sourced read-out of its terms.', to: '/contracts' },
]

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
  const [company] = useState('Apex Auto OEM Ltd')

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-xs font-semibold text-cobalt">
            <Building2 size={13} strokeWidth={2} /> Buyer CFO
          </span>
          <h1 className="mt-5 font-display text-4xl leading-tight text-ink sm:text-5xl">
            Sec. 43B(h) / 37(2)(g) made late payment your problem too.
          </h1>
          <p className="mt-5 max-w-lg text-lg text-ink-secondary">
            If an MSME invoice is still unpaid when the financial year ends, you lose the deduction for now. Kal Aana
            shows you the exposure before 31 March, and the honest cost of paying early instead.
          </p>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {HIGHLIGHTS.map((h) => (
              <div key={h.title} className="glass rounded-[4px] p-5">
                <h.icon size={18} strokeWidth={1.75} className="text-cobalt" />
                <h3 className="mt-3 font-display text-base text-ink">{h.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{h.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="glass rounded-[4px] p-7">
          <p className="font-mono text-xs uppercase tracking-wider text-ink-secondary">
            Demo sign-up - nothing is sent anywhere
          </p>
          <h2 className="mt-2 font-display text-2xl text-ink">See your tax-risk dashboard</h2>
          <div className="mt-6 space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-ink-secondary">Your name</span>
              <input
                className="input"
                placeholder="e.g. Priya Menon, Finance"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-ink-secondary">Company</span>
              <input className="input" value={company} disabled />
            </label>
          </div>
          <PrimaryButton
            className="mt-6 flex w-full items-center justify-center gap-2"
            onClick={() => navigate('/cfo')}
          >
            View CFO Shield <ArrowRight size={16} />
          </PrimaryButton>
          <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-secondary">
            <ShieldCheck size={13} /> Pre-loaded with the hero dataset. No signup data leaves your browser.
          </p>
        </div>
      </div>

      <div className="mt-16 border-t border-rule-hairline pt-10">
        <p className="eyebrow text-cobalt">Records</p>
        <h2 className="mt-2 font-display text-2xl text-ink">The paper trail, in one place.</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {RECORDS_FEATURES.map((f) => (
            <Link
              key={f.title}
              to={f.to}
              className="group rounded-[4px] border border-rule-hairline bg-paper-sheet p-5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-ink hover:shadow-offset-ink"
            >
              <f.icon size={18} strokeWidth={1.75} className="text-cobalt" />
              <h3 className="mt-3 font-display text-base text-ink">{f.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{f.body}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
