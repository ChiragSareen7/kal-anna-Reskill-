import { useEffect, useState } from 'react'
import { api, type BufferOption } from '../lib/api'
import { HERO_BUYER_GSTIN } from '../app/DemoContext'
import { Card, SecondaryButton } from '../components/ui'
import { formatPercent, formatRupees } from '../lib/format'

export function QuoteBuilder() {
  const [value, setValue] = useState(40_00_000)
  const [rate, setRate] = useState(0.15)
  const [baseline, setBaseline] = useState<15 | 45>(45)
  const [median, setMedian] = useState(84)
  const [p75, setP75] = useState(97)
  const [options, setOptions] = useState<BufferOption[]>([])
  const [selected, setSelected] = useState(0)
  const [requested, setRequested] = useState(false)

  useEffect(() => {
    api
      .buyerScore(HERO_BUYER_GSTIN)
      .then((d) => {
        if (d.score.median_days) setMedian(d.score.median_days)
        if (d.score.p75_days) setP75(d.score.p75_days)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    api
      .quoteBuffer({ value, rate, baseline_days: baseline, median_days: median, p75_days: p75 })
      .then((r) => setOptions(r.options))
  }, [value, rate, baseline, median, p75])

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl text-ink">Quote builder</h1>
      <p className="mt-1 text-ink-secondary">Price the delay honestly, before you quote the next order.</p>

      <Card className="mt-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Invoice value (₹)">
            <input type="number" className="input" value={value} onChange={(e) => setValue(Number(e.target.value))} />
          </Field>
          <Field label="Annual borrowing rate">
            <input
              type="number"
              step="0.01"
              className="input"
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
            />
          </Field>
          <Field label="Your agreed-days baseline">
            <div className="mt-1 flex gap-2">
              {[45, 15].map((d) => (
                <button
                  key={d}
                  onClick={() => setBaseline(d as 15 | 45)}
                  className={`flex-1 rounded-md border px-3 py-2 text-sm font-semibold ${
                    baseline === d ? 'border-brand bg-brand/10 text-cobalt' : 'border-rule-hairline text-ink-secondary'
                  }`}
                >
                  {d}-day {d === 45 ? '(written contract)' : '(no contract)'}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Median / P75 days to pay (from the score)">
            <div className="mt-1 flex gap-2 font-mono text-sm">
              <span className="rounded-md bg-paper-inset px-3 py-2">median {median}</span>
              <span className="rounded-md bg-paper-inset px-3 py-2">P75 {p75}</span>
            </div>
          </Field>
        </div>
      </Card>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {options.map((o, i) => (
          <button key={o.label} onClick={() => setSelected(i)} className="text-left">
            <Card className={`h-full transition ${selected === i ? 'border-brand ring-2 ring-brand/40' : ''}`}>
              <p className="font-display font-semibold">{o.label}</p>
              <p className="mt-2 font-mono text-3xl font-bold text-warn">{formatPercent(o.buffer_pct, 2)}</p>
              <p className="mt-1 font-mono text-sm text-ink-secondary">{formatRupees(o.rupee_amount)}</p>
              <p className="mt-2 text-xs text-ink-secondary">
                {o.actual_days} days vs a {o.baseline_days}-day baseline
              </p>
            </Card>
          </button>
        ))}
      </div>

      <Card className="mt-6 bg-brand/5">
        <p className="font-mono text-sm text-cobalt">buffer % = c / (1 − c), where c = rate × excess days / 365</p>
      </Card>

      <div className="mt-6 flex justify-end">
        {requested ? (
          <p className="font-medium text-up">Request sent (SIMULATED).</p>
        ) : (
          <SecondaryButton onClick={() => setRequested(true)}>
            Ask buyer to opt into Verified 30-Day Early-Pay Escrow
          </SecondaryButton>
        )}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink-secondary">{label}</span>
      {children}
    </label>
  )
}
