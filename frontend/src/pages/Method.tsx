import { useEffect, useState } from 'react'
import { api, type AppConfig, type MethodMetrics } from '../lib/api'
import { Tag } from '../components/ui'
import { formatPercent, methodLabel } from '../lib/format'

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[3rem_1fr] gap-4 border-t border-rule-hairline py-8 first:border-t-0 first:pt-0 sm:grid-cols-[4rem_1fr]">
      <span className="font-mono text-2xl text-ink-muted">{n}</span>
      <div>
        <h2 className="font-display text-2xl text-ink">{title}</h2>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  )
}

export function Method() {
  const [metrics, setMetrics] = useState<MethodMetrics | null>(null)
  const [config, setConfig] = useState<AppConfig | null>(null)

  useEffect(() => {
    api.methodMetrics().then(setMetrics)
    api.config().then(setConfig)
  }, [])

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <p className="eyebrow text-cobalt">Bureau Whitepaper</p>
      <h1 className="mt-2 font-display text-4xl text-ink">Method &amp; Metrics</h1>
      <p className="mt-1 text-ink-secondary">Answers to the hard questions, before they're asked.</p>

      <div className="mt-8">
        <Section n="01" title="Match rate on the hero / ground-truth set">
          {metrics ? (
            <>
              <p className="font-mono text-4xl font-bold text-ink">{formatPercent(metrics.match_rate_overall)}</p>
              <div className="mt-3 space-y-1.5 text-sm">
                {Object.entries(metrics.match_rate_by_confidence).map(([method, rate]) => (
                  <div key={method} className="flex justify-between border-b border-dotted border-rule-hairline py-1">
                    <span className="text-ink-secondary">{methodLabel(method)}</span>
                    <span className="font-mono font-medium text-ink">{formatPercent(rate)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-ink-secondary">Loading…</p>
          )}
        </Section>

        <Section n="02" title="Score formula">
          <ul className="space-y-1.5 rounded-[3px] bg-paper-inset p-4 font-mono text-sm text-ink-secondary">
            <li>decay weight = 0.5 ^ (age_days / {config?.score_params.half_life_days ?? 180})</li>
            <li>value weight = log(1 + invoice_value)</li>
            <li>supplier weight cap = {config ? formatPercent(config.score_params.supplier_weight_cap, 0) : '30%'}</li>
            <li>shrinkage k = {config?.score_params.shrinkage_k ?? 10}</li>
            <li>
              mapped to {config?.score_params.score_min ?? 300}-{config?.score_params.score_max ?? 900} by a calibrated
              sigmoid
            </li>
          </ul>
        </Section>

        <Section n="03" title="Legal basis">
          <dl className="space-y-3 text-sm">
            {config
              ? Object.entries(config.statute).map(([key, value]) => (
                  <div key={key}>
                    <dt className="eyebrow">{key.replaceAll('_', ' ')}</dt>
                    <dd className="mt-0.5 font-medium text-ink">{value}</dd>
                  </div>
                ))
              : null}
          </dl>
        </Section>

        <Section n="04" title="Minimum-N rule">
          <p className="text-sm text-ink-secondary">
            No public score below {config?.minimum_n.suppliers ?? 5} suppliers and {config?.minimum_n.invoices ?? 30}{' '}
            invoices. Below that, the band shows PROVISIONAL.
          </p>
        </Section>

        <Section n="05" title="Rates used, and their source">
          <div className="space-y-3 text-sm">
            {config?.bank_rate.map((r) => (
              <RateRow key={r.source} label="RBI Bank Rate" rate={r} />
            ))}
            {config?.tax_rate.map((r) => (
              <RateRow key={r.source} label="Tax rate" rate={r} />
            ))}
          </div>
        </Section>

        <Section n="06" title="The Contract Parser">
          <p className="text-sm text-ink-secondary">
            Rule-based, not a model. Every field it extracts is matched by regex and keyword patterns configured in{' '}
            <code className="font-mono text-xs text-ink">config/contract_rules.json</code> - there is no AI call, and
            nothing is sent anywhere. The same input always produces the same output.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-[3px] bg-paper-inset p-4">
              <p className="eyebrow text-emerald">What it reads</p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                Parties, dates, price, payment terms, interest, penalties, delivery, termination, governing law,
                dispute resolution, signatures, and "shall" obligations by subject.
              </p>
            </div>
            <div className="rounded-[3px] bg-paper-inset p-4">
              <p className="eyebrow text-ochre">What it flags</p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                Payment terms above the 45-day MSMED cap, a clock that starts at invoice date rather than acceptance,
                uncapped penalties, unilateral price changes, missing signatures or an interest clause, and defined
                terms that don't resolve to one name.
              </p>
            </div>
            <div className="rounded-[3px] bg-paper-inset p-4">
              <p className="eyebrow text-vermilion">What it doesn't do</p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                It never guesses. Text it can't confidently match returns a MISSING or LOW-confidence field, not a
                best-effort value - and it is never a substitute for legal advice.
              </p>
            </div>
          </div>
        </Section>
      </div>

      <p className="mt-2 border-t-2 border-ink pt-4 text-center font-mono text-xs text-ink-muted">
        Data as of {metrics?.data_as_of ?? config?.demo_as_of_date}.
      </p>
    </div>
  )
}

function RateRow({ label, rate }: { label: string; rate: AppConfig['bank_rate'][number] }) {
  return (
    <div className="flex items-center justify-between rounded-[3px] bg-paper-inset px-4 py-3">
      <div>
        <p className="font-medium text-ink">
          {label}: {rate.rate_pct}%
        </p>
        <p className="font-mono text-xs text-ink-muted">
          {rate.source}, effective {rate.effective_from}
        </p>
      </div>
      <Tag tone={rate.verified ? 'up' : 'warn'}>{rate.verified ? 'Verified' : 'Source: unverified'}</Tag>
    </div>
  )
}
