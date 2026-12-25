import { useEffect, useState } from 'react'
import { api, type AppConfig, type MethodMetrics } from '../lib/api'
import { Card, Tag } from '../components/ui'
import { formatPercent, methodLabel } from '../lib/format'

export function Method() {
  const [metrics, setMetrics] = useState<MethodMetrics | null>(null)
  const [config, setConfig] = useState<AppConfig | null>(null)

  useEffect(() => {
    api.methodMetrics().then(setMetrics)
    api.config().then(setConfig)
  }, [])

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-ink">Method &amp; metrics</h1>
      <p className="mt-1 text-ink-soft">Answers to the hard questions, before they're asked.</p>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold">Match rate on the hero / ground-truth set</h2>
        {metrics ? (
          <>
            <p className="mt-2 font-mono text-3xl font-bold">{formatPercent(metrics.match_rate_overall)}</p>
            <div className="mt-3 space-y-1.5 text-sm">
              {Object.entries(metrics.match_rate_by_confidence).map(([method, rate]) => (
                <div key={method} className="flex justify-between">
                  <span className="text-ink-soft">{methodLabel(method)}</span>
                  <span className="font-mono font-medium">{formatPercent(rate)}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="mt-2 text-ink-soft">Loading…</p>
        )}
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold">Score formula</h2>
        <ul className="mt-2 space-y-1 font-mono text-sm text-ink-soft">
          <li>decay weight = 0.5 ^ (age_days / {config?.score_params.half_life_days ?? 180})</li>
          <li>value weight = log(1 + invoice_value)</li>
          <li>supplier weight cap = {config ? formatPercent(config.score_params.supplier_weight_cap, 0) : '30%'}</li>
          <li>shrinkage k = {config?.score_params.shrinkage_k ?? 10}</li>
          <li>
            mapped to {config?.score_params.score_min ?? 300}-{config?.score_params.score_max ?? 900} by a calibrated
            sigmoid
          </li>
        </ul>
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold">Legal basis</h2>
        <dl className="mt-2 space-y-2 text-sm">
          {config
            ? Object.entries(config.statute).map(([key, value]) => (
                <div key={key}>
                  <dt className="text-xs uppercase tracking-wide text-ink-soft">{key.replaceAll('_', ' ')}</dt>
                  <dd className="font-medium text-ink">{value}</dd>
                </div>
              ))
            : null}
        </dl>
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold">Minimum-N rule</h2>
        <p className="mt-2 text-sm text-ink-soft">
          No public score below {config?.minimum_n.suppliers ?? 5} suppliers and {config?.minimum_n.invoices ?? 30}{' '}
          invoices. Below that, the band shows PROVISIONAL.
        </p>
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold">Rates used, and their source</h2>
        <div className="mt-2 space-y-3 text-sm">
          {config?.bank_rate.map((r) => (
            <RateRow key={r.source} label="RBI Bank Rate" rate={r} />
          ))}
          {config?.tax_rate.map((r) => (
            <RateRow key={r.source} label="Tax rate" rate={r} />
          ))}
        </div>
      </Card>

      <p className="mt-6 text-center text-xs text-ink-soft">
        Data as of {metrics?.data_as_of ?? config?.demo_as_of_date}.
      </p>
    </div>
  )
}

function RateRow({ label, rate }: { label: string; rate: AppConfig['bank_rate'][number] }) {
  return (
    <div className="flex items-center justify-between rounded-md bg-white/5 px-3 py-2">
      <div>
        <p className="font-medium text-ink">
          {label}: {rate.rate_pct}%
        </p>
        <p className="text-xs text-ink-soft">
          {rate.source}, effective {rate.effective_from}
        </p>
      </div>
      <Tag tone={rate.verified ? 'up' : 'warn'}>{rate.verified ? 'Verified' : 'Source: unverified'}</Tag>
    </div>
  )
}
