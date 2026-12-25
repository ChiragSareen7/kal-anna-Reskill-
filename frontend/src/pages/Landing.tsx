import {
  ArrowRight,
  BarChart3,
  Bell,
  CheckCircle2,
  FileText,
  FileWarning,
  GitMerge,
  LayoutDashboard,
  ShieldCheck,
  TrendingUp,
  Trophy,
  Wallet,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DayCliffBar } from '../components/DayCliffBar'
import { Stamp } from '../components/Stamp'
import { VernierGauge } from '../components/VernierGauge'
import { api, type Buyer, type BuyerScoreWithHistogram } from '../lib/api'
import { formatPercent, stampForBand } from '../lib/format'
import { useCountUp } from '../lib/useCountUp'

const FEATURES = [
  {
    icon: GitMerge,
    title: 'Live reconciliation engine',
    body: 'Drop in a GSTR-1 filing and a bank statement. Deterministic matching - exact reference, TDS-adjusted, batch, partial, credit-note netted, or an AI-suggested fuzzy match a human confirms.',
  },
  {
    icon: TrendingUp,
    title: 'The Payer Score, 300-900',
    body: 'Every buyer gets a bank-verified payment-speed score, like a credit score, but built from how fast they pay their suppliers, not how well they repay loans.',
  },
  {
    icon: LayoutDashboard,
    title: 'Multi-buyer Control Center',
    body: 'One place for a supplier to see every buyer they sell to, each one scored, total outstanding across all of them, and a full payment history.',
  },
  {
    icon: Trophy,
    title: 'Buyer Leaderboard',
    body: 'See which buyers in the market pay fastest before you accept an order - the Payer Score, ranked and compared, across every buyer in the system.',
  },
  {
    icon: ShieldCheck,
    title: 'CFO Tax Shield',
    body: 'Sec. 43B(h) / 37(2)(g) makes unpaid MSME invoices a tax problem at year-end. See the at-risk amount, the deferral, and the honest cost of paying early - before 31 March.',
  },
  {
    icon: FileText,
    title: 'Bureau Notes, cached & honest',
    body: 'Plain-language callouts on every score - "payments got 9 days slower this quarter" - computed from real data. Never a live model call on the critical path.',
  },
] as const

const STEPS = [
  {
    icon: FileWarning,
    title: 'Upload',
    body: 'A supplier uploads their GSTR-1 filing and bank statement - the two documents that already exist.',
  },
  {
    icon: GitMerge,
    title: 'Reconcile',
    body: 'The engine matches every payment to its invoice and measures exactly how many days it took.',
  },
  {
    icon: BarChart3,
    title: 'Score',
    body: 'Every buyer gets one payment-speed score, decay-weighted, anti-gamed, and honest about how much data backs it.',
  },
  {
    icon: Bell,
    title: 'Act',
    body: 'Suppliers price in a buffer. CFOs see the tax risk and pay early through a partner before it bites.',
  },
] as const

function Stat({
  value,
  prefix = '',
  suffix = '',
  label,
  caption,
  decimals = 0,
}: {
  value: number
  prefix?: string
  suffix?: string
  label: string
  caption: string
  decimals?: number
}) {
  const n = useCountUp(value)
  return (
    <div className="border-l border-rule-hairline px-5 py-5 first:border-l-0">
      <div className="font-mono text-4xl font-bold tabular-nums text-ink sm:text-5xl">
        {prefix}
        {n.toFixed(decimals)}
        {suffix}
      </div>
      <p className="mt-2 text-sm font-medium text-ink">{label}</p>
      <p className="mt-1 text-xs text-ink-muted">{caption}</p>
    </div>
  )
}

interface DossierBuyer {
  gstin: string
  name: string
  score: BuyerScoreWithHistogram
  bufferPct: number | null
}

function CreditDossier() {
  const [candidates, setCandidates] = useState<Buyer[]>([])
  const [dossiers, setDossiers] = useState<DossierBuyer[]>([])
  const [activeIdx, setActiveIdx] = useState(0)

  useEffect(() => {
    api.buyers().then((list) => {
      const apex = list.find((b) => b.name.includes('Apex'))
      const varun = list.find((b) => b.name.includes('Varun'))
      setCandidates([apex, varun].filter((b): b is Buyer => !!b))
    })
  }, [])

  useEffect(() => {
    if (candidates.length === 0) return
    Promise.all(
      candidates.map(async (b) => {
        const score = await api.buyerScore(b.gstin)
        let bufferPct: number | null = null
        if (score.score.median_days != null) {
          const quote = await api.quoteBuffer({
            value: 40_00_000,
            rate: 0.15,
            baseline_days: 45,
            median_days: score.score.median_days,
            p75_days: score.score.p75_days ?? score.score.median_days,
          })
          bufferPct = quote.options[0]?.buffer_pct ?? 0
        }
        return { gstin: b.gstin, name: b.name, score, bufferPct }
      }),
    ).then(setDossiers)
  }, [candidates])

  if (dossiers.length === 0) {
    return (
      <div className="relative rounded-[4px] border border-rule-strong bg-paper-sheet p-8 shadow-stack">
        <p className="text-center text-sm text-ink-muted">Loading the live dossier…</p>
      </div>
    )
  }

  const active = dossiers[activeIdx]
  const { score } = active.score
  const stamp = stampForBand(score.band, score.median_days)
  const bureauNote = active.score.insights[0] ?? 'No notable pattern yet.'
  const hasBuffer = active.bufferPct != null && active.bufferPct > 0.0005

  return (
    <div className="relative">
      <div className="absolute -top-3 right-8 h-6 w-16 rounded-t-[3px] border border-b-0 border-rule-strong bg-paper-inset" />
      <div className="relative rounded-[4px] border border-rule-strong bg-paper-sheet p-6 shadow-stack">
        <div className="flex items-center justify-between border-b border-rule-hairline pb-4">
          <span className="eyebrow">Live Credit Dossier</span>
          <div className="flex gap-1 rounded-[3px] border border-rule-hairline bg-paper-inset p-0.5">
            {dossiers.map((d, i) => (
              <button
                key={d.gstin}
                onClick={() => setActiveIdx(i)}
                className={`rounded-[2px] px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                  i === activeIdx ? 'bg-ink text-paper-sheet' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {d.name.split(' ').slice(0, 2).join(' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-start justify-between gap-4">
          <VernierGauge score={score.score} label={undefined} />
          <Stamp kind={stamp.kind} text={stamp.text} />
        </div>

        {score.median_days != null ? (
          <div className="mt-6">
            <DayCliffBar avgDays={score.median_days} />
          </div>
        ) : null}

        <div className="mt-6 border-t border-dashed border-[#B8AFA0] pt-4">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs uppercase tracking-wide text-ink-muted">
              {hasBuffer ? 'Suggested PO Buffer' : 'Standard Terms'}
            </span>
            <span
              className={`rounded-[3px] border px-2.5 py-1 font-mono text-sm font-bold ${
                hasBuffer ? 'border-ochre/30 bg-ochre-bg text-ochre' : 'border-emerald/30 bg-emerald-bg text-emerald'
              }`}
            >
              {hasBuffer ? `+${formatPercent(active.bufferPct!, 2)}` : 'Safe · 0.00%'}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{bureauNote}</p>
        </div>
      </div>
    </div>
  )
}

export function Landing() {
  return (
    <div>
      {/* Hero */}
      <section className="px-4 pb-20 pt-14 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-vermilion" />
              Issue 01 · India's B2B Payer Credit Bureau
            </p>
            <h1 className="mt-5 font-display text-[clamp(3.2rem,5.5vw,5.2rem)] font-normal leading-[0.98] tracking-tight text-ink">
              Banks score borrowers. <em className="italic text-vermilion">Nobody scores payers.</em> We do.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink-secondary">
              Kal Aana turns bank-verified payment history into a live score, from 300 to 900, for every big company
              that buys from small suppliers. One side prices the delay. The other sees the tax risk. Same data, same
              truth.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/suppliers"
                className="flex items-center gap-2 rounded-[3px] bg-ink px-6 py-3 font-body font-semibold text-paper-sheet transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-offset"
              >
                I'm a supplier <ArrowRight size={16} strokeWidth={2} />
              </Link>
              <Link
                to="/for-cfos"
                className="flex items-center gap-2 rounded-[3px] border border-ink bg-paper-sheet px-6 py-3 font-body font-semibold text-ink transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-offset-ink"
              >
                I run the finance team
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-ink-muted">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-emerald" /> Free for suppliers
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-emerald" /> GSTR-1 + UTR verified
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-emerald" /> Sec. 43B(h)/37(2)(g) ready
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <CreditDossier />
          </div>
        </div>
      </section>

      {/* Macro stats broadsheet */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl border-t-2 border-ink bg-paper-sheet">
          <div className="grid grid-cols-2 sm:grid-cols-4">
            <Stat
              value={9.4}
              prefix="₹"
              suffix="L Cr"
              decimals={1}
              label="Stuck in late payments"
              caption="Economic Survey / GAME-D&B estimate, yearly"
            />
            <Stat
              value={84}
              suffix=" Days"
              label="Average days to pay"
              caption="vs. a 45-day legal limit (MSMED Act)"
            />
            <Stat value={33} suffix="%" label="MSME Samadhaan claims pending" caption="PIB, as of 15 Dec 2026" />
            <Stat
              value={1}
              prefix="< "
              suffix="%"
              label="Suppliers who ever complain"
              caption="GAME report - fear of losing the order"
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="eyebrow text-cobalt">How it works</p>
            <h2 className="mt-3 font-display text-4xl text-ink">
              From a bank statement to a live score, in four steps.
            </h2>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.title} className="rounded-[4px] border border-rule-hairline bg-paper-sheet p-6">
                <span className="font-mono text-xs text-ink-muted">STEP 0{i + 1}</span>
                <s.icon size={22} strokeWidth={1.5} className="mt-3 text-cobalt" />
                <h3 className="mt-3 font-display text-xl text-ink">{s.title}</h3>
                <p className="mt-2 text-sm text-ink-secondary">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-y border-rule-hairline bg-paper-inset/40 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="eyebrow text-cobalt">Features</p>
            <h2 className="mt-3 font-display text-4xl text-ink">Everything both sides need, from one shared truth.</h2>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group rounded-[4px] border border-rule-hairline bg-paper-sheet p-6 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-ink hover:shadow-offset-ink"
              >
                <f.icon size={22} strokeWidth={1.5} className="text-cobalt" />
                <h3 className="mt-4 font-display text-xl text-ink">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Illustrative scenarios (explicitly fictional, not real testimonials) */}
      <section className="px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="eyebrow text-cobalt">What it looks like in practice</p>
          <h2 className="mt-3 max-w-2xl font-display text-4xl text-ink">
            Two fictional, illustrative scenarios - not real customer quotes.
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            <div className="rounded-[4px] border border-rule-hairline bg-paper-sheet p-6">
              <Wallet size={20} className="text-emerald" strokeWidth={1.5} />
              <p className="mt-4 font-display text-xl leading-snug text-ink">
                "Our biggest buyer paid us in 84 days. We didn't have a number to point to - now we add a 1.6% buffer on
                every quote, and it's backed by our own bank data."
              </p>
              <p className="mt-4 font-mono text-xs text-ink-muted">— Illustrative persona, Micro supplier (Demo)</p>
            </div>
            <div className="rounded-[4px] border border-rule-hairline bg-paper-sheet p-6">
              <ShieldCheck size={20} className="text-cobalt" strokeWidth={1.5} />
              <p className="mt-4 font-display text-xl leading-snug text-ink">
                "We didn't realise ₹1.4 Cr of unpaid invoices would hit our tax return at year-end. Paying three of them
                early kept the deduction and still came out net positive."
              </p>
              <p className="mt-4 font-mono text-xs text-ink-muted">— Illustrative persona, Buyer CFO (Demo)</p>
            </div>
          </div>
        </div>
      </section>

      {/* Dual sign-up CTA */}
      <section className="border-t border-rule-hairline px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center font-display text-4xl text-ink">Pick a side. The data is the same either way.</h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            <Link
              to="/suppliers"
              className="group rounded-[4px] border border-rule-hairline bg-paper-sheet p-8 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-emerald hover:shadow-offset-ink"
            >
              <span className="font-mono text-xs uppercase tracking-wider text-emerald">Free, forever</span>
              <h3 className="mt-2 font-display text-3xl text-ink">I'm a supplier</h3>
              <p className="mt-3 text-sm text-ink-secondary">
                Upload your invoices and bank statement. See every buyer's score, price your quotes to cover the wait.
              </p>
              <span className="mt-6 flex items-center gap-1.5 text-sm font-semibold text-emerald">
                Get started <ArrowRight size={15} className="transition group-hover:translate-x-1" />
              </span>
            </Link>
            <Link
              to="/for-cfos"
              className="group rounded-[4px] border border-rule-hairline bg-paper-sheet p-8 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-cobalt hover:shadow-offset-ink"
            >
              <span className="font-mono text-xs uppercase tracking-wider text-cobalt">Buyer CFO</span>
              <h3 className="mt-2 font-display text-3xl text-ink">I run the finance team</h3>
              <p className="mt-3 text-sm text-ink-secondary">
                See which unpaid MSME invoices put you at tax risk before 31 March, and the honest cost of paying early.
              </p>
              <span className="mt-6 flex items-center gap-1.5 text-sm font-semibold text-cobalt">
                Get started <ArrowRight size={15} className="transition group-hover:translate-x-1" />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
