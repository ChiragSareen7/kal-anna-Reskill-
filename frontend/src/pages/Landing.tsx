import { motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  Bell,
  CheckCircle2,
  FileWarning,
  GitMerge,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { ScoreDial } from '../components/ScoreDial'
import { useCountUp } from '../lib/useCountUp'
import { usePrefersReducedMotion } from '../lib/useReducedMotion'

const FEATURES = [
  {
    icon: GitMerge,
    title: 'Live reconciliation engine',
    body: 'Drop in a GSTR-1 filing and a bank statement. Deterministic matching - exact reference, TDS-adjusted, batch, partial, credit-note netted, or an AI-suggested fuzzy match a human confirms.',
    tone: 'brand',
  },
  {
    icon: TrendingUp,
    title: 'The Payer Score, 300-900',
    body: 'Every buyer gets a bank-verified payment-speed score, like a credit score, but built from how fast they pay their suppliers, not how well they repay loans.',
    tone: 'up',
  },
  {
    icon: LayoutDashboard,
    title: 'Multi-buyer Control Center',
    body: 'One place for a supplier to see every buyer they sell to, each one scored, total outstanding across all of them, and a full payment history.',
    tone: 'brand',
  },
  {
    icon: Trophy,
    title: 'Buyer Leaderboard',
    body: 'See which buyers in the market pay fastest before you accept an order - the Payer Score, ranked and compared, across every buyer in the system.',
    tone: 'warn',
  },
  {
    icon: ShieldCheck,
    title: 'CFO Tax Shield',
    body: 'Section 37(2)(g) makes unpaid MSME invoices a tax problem at year-end. See the at-risk amount, the deferral, and the honest cost of paying early - before 31 March.',
    tone: 'down',
  },
  {
    icon: Sparkles,
    title: 'AI Insights, cached & honest',
    body: 'Plain-language callouts on every score - "payments got 9 days slower this quarter" - computed from real data. Never a live model call on the critical path.',
    tone: 'brand',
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
  suffix = '',
  label,
  caption,
  decimals = 0,
}: {
  value: number
  suffix?: string
  label: string
  caption: string
  decimals?: number
}) {
  const n = useCountUp(value)
  return (
    <div>
      <div className="font-mono text-4xl font-bold tabular-nums text-ink sm:text-5xl">
        {n.toFixed(decimals)}
        {suffix}
      </div>
      <p className="mt-2 text-sm font-medium text-ink">{label}</p>
      <p className="mt-1 text-xs text-ink-soft">{caption}</p>
    </div>
  )
}

function FloatingCard({ className, delay, children }: { className: string; delay: number; children: React.ReactNode }) {
  const reducedMotion = usePrefersReducedMotion()
  return (
    <motion.div
      className={`absolute rounded-2xl border border-white/15 bg-base-raised p-4 shadow-card shadow-black/60 ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 1, y: [0, -14, 0] }}
      transition={
        reducedMotion
          ? { duration: 0.6 }
          : {
              opacity: { duration: 0.6 },
              y: { duration: 6, repeat: Infinity, ease: 'easeInOut', delay },
            }
      }
    >
      {children}
    </motion.div>
  )
}

export function Landing() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden px-4 pb-24 pt-16 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-xs font-semibold text-brand-light">
              <Sparkles size={13} strokeWidth={2} /> The payer credit bureau
            </span>
            <h1 className="mt-5 font-display text-5xl font-bold leading-[1.05] tracking-tight text-ink sm:text-6xl">
              Banks score borrowers.{' '}
              <span className="bg-gradient-to-r from-brand-light to-up bg-clip-text text-transparent">
                Nobody scores payers.
              </span>{' '}
              We do.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink-soft">
              Kal Aana turns bank-verified payment history into a live score, from 300 to 900, for every big company
              that buys from small suppliers. One side prices the delay. The other sees the tax risk. Same data, same
              truth.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/suppliers"
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-brand to-brand-light px-6 py-3 font-display font-semibold text-[#060810] shadow-glow shadow-brand/40 transition hover:brightness-110"
              >
                I'm a supplier <ArrowRight size={16} strokeWidth={2} />
              </Link>
              <Link
                to="/for-cfos"
                className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-6 py-3 font-display font-semibold text-ink transition hover:border-white/25 hover:bg-white/10"
              >
                I run the finance team
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-soft">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-up" /> Free for suppliers
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-up" /> Runs fully offline
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-up" /> Built on real GSTR-1 / UTR formats
              </span>
            </div>
          </div>

          <div className="relative mx-auto h-[420px] w-full max-w-md">
            <FloatingCard className="left-0 top-0 w-56" delay={0}>
              <ScoreDial score={474} size={170} label="HIGH DELAY RISK" />
            </FloatingCard>
            <FloatingCard className="right-0 top-6 w-48" delay={1.2}>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
                <Trophy size={13} className="text-warn" /> Leaderboard
              </p>
              <div className="mt-2 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-ink">Varun Precision</span>
                  <span className="font-mono text-up">850</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink">NorthStar Eng.</span>
                  <span className="font-mono text-warn">684</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink">Apex Auto OEM</span>
                  <span className="font-mono text-down">540</span>
                </div>
              </div>
            </FloatingCard>
            <FloatingCard className="bottom-0 left-8 w-60" delay={2.4}>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
                <Sparkles size={13} className="text-brand-light" /> AI Insight
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink">
                Payments have gotten 9 days slower over the last 90 days. Consider a larger buffer.
              </p>
            </FloatingCard>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-white/5 bg-white/[0.02] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-10 sm:grid-cols-4">
          <Stat
            value={9.4}
            suffix=" L Cr"
            decimals={1}
            label="Stuck in late payments"
            caption="Economic Survey / GAME-D&B estimate, yearly"
          />
          <Stat value={84} label="Average days to pay" caption="vs. a 45-day legal limit (MSMED Act)" />
          <Stat value={33} suffix="%" label="MSME Samadhaan claims pending" caption="PIB, as of 15 Dec 2026" />
          <Stat
            value={1}
            suffix="%"
            label="Suppliers who ever complain"
            caption="GAME report - fear of losing the order"
          />
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-widest text-brand-light">How it works</p>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
              From a bank statement to a live score, in four steps.
            </h2>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.title} className="relative">
                <div className="glass flex h-full flex-col rounded-2xl p-6">
                  <span className="font-mono text-xs text-ink-soft">STEP {i + 1}</span>
                  <s.icon size={22} strokeWidth={1.75} className="mt-3 text-brand-light" />
                  <h3 className="mt-3 font-display text-lg font-semibold text-ink">{s.title}</h3>
                  <p className="mt-2 text-sm text-ink-soft">{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-white/5 bg-white/[0.02] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-widest text-brand-light">Features</p>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
              Everything both sides need, from one shared truth.
            </h2>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const toneClasses: Record<string, { bg: string; text: string }> = {
                brand: { bg: 'bg-brand/10', text: 'text-brand-light' },
                up: { bg: 'bg-up/10', text: 'text-up' },
                warn: { bg: 'bg-warn/10', text: 'text-warn' },
                down: { bg: 'bg-down/10', text: 'text-down' },
              }
              const tc = toneClasses[f.tone]
              return (
                <div
                  key={f.title}
                  className="glass group rounded-2xl p-6 transition hover:-translate-y-1 hover:border-white/20"
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${tc.bg}`}>
                    <f.icon size={20} strokeWidth={1.75} className={tc.text} />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-ink">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.body}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Illustrative scenarios (explicitly fictional, not real testimonials) */}
      <section className="px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-xs uppercase tracking-widest text-brand-light">What it looks like in practice</p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold text-ink sm:text-4xl">
            Two fictional, illustrative scenarios - not real customer quotes.
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            <div className="glass rounded-2xl p-6">
              <Wallet size={20} className="text-up" strokeWidth={1.75} />
              <p className="mt-4 text-ink">
                "Our biggest buyer paid us in 84 days. We didn't have a number to point to - now we add a 1.6% buffer on
                every quote, and it's backed by our own bank data."
              </p>
              <p className="mt-4 text-xs text-ink-soft">— Illustrative persona, Micro supplier (Demo)</p>
            </div>
            <div className="glass rounded-2xl p-6">
              <ShieldCheck size={20} className="text-brand-light" strokeWidth={1.75} />
              <p className="mt-4 text-ink">
                "We didn't realise ₹1.4 Cr of unpaid invoices would hit our tax return at year-end. Paying three of them
                early kept the deduction and still came out net positive."
              </p>
              <p className="mt-4 text-xs text-ink-soft">— Illustrative persona, Buyer CFO (Demo)</p>
            </div>
          </div>
        </div>
      </section>

      {/* Dual sign-up CTA */}
      <section className="border-t border-white/5 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center font-display text-3xl font-bold text-ink sm:text-4xl">
            Pick a side. The data is the same either way.
          </h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            <Link
              to="/suppliers"
              className="group glass relative overflow-hidden rounded-2xl p-8 transition hover:-translate-y-1 hover:border-up/40"
            >
              <span className="font-mono text-xs uppercase tracking-wider text-up">Free, forever</span>
              <h3 className="mt-2 font-display text-2xl font-bold text-ink">I'm a supplier</h3>
              <p className="mt-3 text-sm text-ink-soft">
                Upload your invoices and bank statement. See every buyer's score, price your quotes to cover the wait.
              </p>
              <span className="mt-6 flex items-center gap-1.5 text-sm font-semibold text-up">
                Get started <ArrowRight size={15} className="transition group-hover:translate-x-1" />
              </span>
            </Link>
            <Link
              to="/for-cfos"
              className="group glass relative overflow-hidden rounded-2xl p-8 transition hover:-translate-y-1 hover:border-brand/40"
            >
              <span className="font-mono text-xs uppercase tracking-wider text-brand-light">Buyer CFO</span>
              <h3 className="mt-2 font-display text-2xl font-bold text-ink">I run the finance team</h3>
              <p className="mt-3 text-sm text-ink-soft">
                See which unpaid MSME invoices put you at tax risk before 31 March, and the honest cost of paying early.
              </p>
              <span className="mt-6 flex items-center gap-1.5 text-sm font-semibold text-brand-light">
                Get started <ArrowRight size={15} className="transition group-hover:translate-x-1" />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
