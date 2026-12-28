import {
  ArrowRight,
  Banknote,
  CalendarCheck,
  FileText,
  LayoutDashboard,
  LineChart,
  MessageSquareWarning,
  Receipt,
  Repeat,
  ShieldCheck,
  Trophy,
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
    icon: LineChart,
    title: 'Your buyer, scored',
    body: 'See exactly how fast each buyer pays, backed by your own bank data - not a guess.',
  },
  {
    icon: LayoutDashboard,
    title: 'Every buyer, one screen',
    body: 'The Control Center lists every buyer you supply, their score, and what each one still owes you.',
  },
  {
    icon: Repeat,
    title: 'Price the delay',
    body: 'A buffer formula that turns "they pay late" into a number you can put on your next quote.',
  },
  {
    icon: Trophy,
    title: 'Compare before you accept',
    body: "Check a new buyer's score before signing a PO - or see where they rank against buyers you already know.",
  },
]

export function SupplierLanding() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [company, setCompany] = useState('Shree Precision Auto')

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-up/30 bg-up/10 px-3 py-1 text-xs font-semibold text-up">
            <Banknote size={13} strokeWidth={2} /> Free, forever
          </span>
          <h1 className="mt-5 font-display text-4xl leading-tight text-ink sm:text-5xl">
            Get paid on time, or price in the wait.
          </h1>
          <p className="mt-5 max-w-lg text-lg text-ink-secondary">
            Upload your invoices and bank statement once. From then on, every buyer you sell to has a real,
            bank-verified Payer Score - and you have the numbers to back a better quote, or a harder conversation.
          </p>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {HIGHLIGHTS.map((h) => (
              <div key={h.title} className="glass rounded-[4px] p-5">
                <h.icon size={18} strokeWidth={1.75} className="text-up" />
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
          <h2 className="mt-2 font-display text-2xl text-ink">Start your free account</h2>
          <div className="mt-6 space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-ink-secondary">Your name</span>
              <input
                className="input"
                placeholder="e.g. Rakesh Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-ink-secondary">Company</span>
              <select className="input" value={company} onChange={(e) => setCompany(e.target.value)}>
                <option>Shree Precision Auto</option>
                <option>Noida Gears &amp; Forgings</option>
              </select>
            </label>
          </div>
          <PrimaryButton
            className="mt-6 flex w-full items-center justify-center gap-2"
            onClick={() => navigate('/onboard')}
          >
            Continue <ArrowRight size={16} />
          </PrimaryButton>
          <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-secondary">
            <ShieldCheck size={13} /> Two minutes. No manual paperwork. Consent is simulated for this demo.
          </p>
        </div>
      </div>

      <div className="mt-16 border-t border-rule-hairline pt-10">
        <p className="eyebrow text-up">Records</p>
        <h2 className="mt-2 font-display text-2xl text-ink">The paper trail, in one place.</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {RECORDS_FEATURES.map((f) => (
            <Link
              key={f.title}
              to={f.to}
              className="group rounded-[4px] border border-rule-hairline bg-paper-sheet p-5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-ink hover:shadow-offset-ink"
            >
              <f.icon size={18} strokeWidth={1.75} className="text-up" />
              <h3 className="mt-3 font-display text-base text-ink">{f.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{f.body}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
