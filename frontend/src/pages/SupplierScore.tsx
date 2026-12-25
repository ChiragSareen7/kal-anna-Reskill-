import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, type BuyerScoreWithHistogram } from '../lib/api'
import { HERO_BUYER_GSTIN } from '../app/DemoContext'
import { ScoreDial } from '../components/ScoreDial'
import { AiInsightsCard } from '../components/AiInsightsCard'
import { AsOfNote, Banner, Card, Tag } from '../components/ui'
import { formatPercent, scoreBandLabel } from '../lib/format'

export function SupplierScore() {
  const [data, setData] = useState<BuyerScoreWithHistogram | null>(null)

  useEffect(() => {
    api.buyerScore(HERO_BUYER_GSTIN).then(setData)
  }, [])

  if (!data) return <p className="py-10 text-center text-ink-soft">Loading…</p>
  const { score, histogram, insights } = data
  const belowMinimumN = score.n_suppliers < 5 || score.n_invoices < 30

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-ink">{score.buyer_name}</h1>
      <p className="mt-1 text-ink-soft">
        {score.median_days != null
          ? `Apex Auto pays in ${score.median_days} days on average. The legal limit is 45.`
          : 'Not enough confirmed data yet to describe typical payment speed.'}
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-[auto_1fr]">
        <Card className="flex flex-col items-center justify-center">
          <ScoreDial score={score.score} label={scoreBandLabel(score.band)} />
          <Tag tone={score.confidence === 'ESTABLISHED' ? 'up' : 'warn'}>{score.confidence}</Tag>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          <StatTile label="Median days to pay" value={score.median_days != null ? `${score.median_days}` : '—'} />
          <StatTile
            label="Paid within 45 days"
            value={score.pct_within_45 != null ? formatPercent(score.pct_within_45) : '—'}
          />
          <StatTile label="Verified invoices" value={score.n_invoices.toLocaleString('en-IN')} />
          <StatTile
            label="90-day trend"
            value={
              score.trend_90d_days != null ? `${score.trend_90d_days > 0 ? '+' : ''}${score.trend_90d_days} days` : '—'
            }
            tone={score.trend_90d_days != null && score.trend_90d_days > 0 ? 'down' : 'up'}
          />
        </div>
      </div>

      {belowMinimumN ? (
        <div className="mt-6">
          <Banner tone="warn">
            Provisional score. Shown from {score.n_suppliers} supplier(s). A public number needs at least 5 suppliers
            and 30 invoices.
          </Banner>
        </div>
      ) : null}

      {insights.length ? (
        <div className="mt-6">
          <AiInsightsCard insights={insights} />
        </div>
      ) : null}

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold">Days to pay, by invoice</h2>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={histogram}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: '#8891A7' }} />
              <YAxis tick={{ fontSize: 11, fill: '#8891A7' }} allowDecimals={false} />
              <ReferenceLine
                x="30-45"
                stroke="#22D3A6"
                strokeDasharray="4 4"
                label={{ value: '45-day line', fontSize: 10, fill: '#22D3A6' }}
              />
              <Tooltip
                formatter={(v) => [`${v} invoices`, 'Count']}
                contentStyle={{
                  background: '#171F32',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 8,
                  color: '#E7EBF3',
                }}
              />
              <Bar dataKey="count" fill="#6C8CFF" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="mt-4">
        <AsOfNote asOf={score.as_of} />
      </div>
    </div>
  )
}

function StatTile({ label, value, tone }: { label: string; value: string; tone?: 'up' | 'down' }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">{label}</p>
      <p
        className={`mt-1 font-mono text-2xl font-bold tabular-nums ${tone === 'down' ? 'text-down' : tone === 'up' ? 'text-up' : 'text-ink'}`}
      >
        {value}
      </p>
    </Card>
  )
}
