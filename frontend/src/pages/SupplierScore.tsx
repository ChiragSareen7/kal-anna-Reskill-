import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, type BuyerScoreWithHistogram } from '../lib/api'
import { HERO_BUYER_GSTIN } from '../app/DemoContext'
import { VernierGauge } from '../components/VernierGauge'
import { Stamp } from '../components/Stamp'
import { AiInsightsCard } from '../components/AiInsightsCard'
import { AsOfNote, Banner, Card, LedgerStrip, LedgerStripItem, Tag } from '../components/ui'
import { formatPercent, stampForBand } from '../lib/format'

export function SupplierScore() {
  const [data, setData] = useState<BuyerScoreWithHistogram | null>(null)

  useEffect(() => {
    api.buyerScore(HERO_BUYER_GSTIN).then(setData)
  }, [])

  if (!data) return <p className="py-10 text-center text-ink-muted">Loading…</p>
  const { score, histogram, insights } = data
  const belowMinimumN = score.n_suppliers < 5 || score.n_invoices < 30
  const stamp = stampForBand(score.band, score.median_days)

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl text-ink">{score.buyer_name}</h1>
      <p className="mt-1 text-ink-secondary">
        {score.median_days != null
          ? `Apex Auto pays in ${score.median_days} days on average. The legal limit is 45.`
          : 'Not enough confirmed data yet to describe typical payment speed.'}
      </p>

      <Card className="mt-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="w-full max-w-xs">
            <VernierGauge score={score.score} />
          </div>
          <div className="flex flex-col items-end gap-2">
            <Stamp kind={stamp.kind} text={stamp.text} />
            <Tag tone={score.confidence === 'ESTABLISHED' ? 'up' : 'warn'}>{score.confidence}</Tag>
          </div>
        </div>
      </Card>

      <LedgerStrip columns={4} className="mt-6 border border-rule-hairline">
        <LedgerStripItem label="Median days to pay" value={score.median_days != null ? `${score.median_days}` : '—'} />
        <LedgerStripItem
          label="Paid within 45 days"
          value={score.pct_within_45 != null ? formatPercent(score.pct_within_45) : '—'}
        />
        <LedgerStripItem label="Verified invoices" value={score.n_invoices.toLocaleString('en-IN')} />
        <LedgerStripItem
          label="90-day trend"
          value={
            score.trend_90d_days != null ? `${score.trend_90d_days > 0 ? '+' : ''}${score.trend_90d_days} days` : '—'
          }
          tone={score.trend_90d_days != null && score.trend_90d_days > 0 ? 'down' : 'up'}
        />
      </LedgerStrip>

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
        <h2 className="font-display text-xl text-ink">Days to pay, by invoice</h2>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={histogram}>
              <CartesianGrid strokeDasharray="2 3" stroke="#DDD6C8" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: '#57534A' }}
                axisLine={{ stroke: '#DDD6C8' }}
                tickLine={false}
              />
              <YAxis tick={{ fontSize: 11, fill: '#57534A' }} allowDecimals={false} axisLine={false} tickLine={false} />
              <ReferenceLine
                x="30-45"
                stroke="#136149"
                strokeDasharray="4 4"
                label={{ value: '45-day line', fontSize: 10, fill: '#136149' }}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const { label, count } = payload[0].payload as { label: string; count: number }
                  return (
                    <div className="rounded-[4px] border border-ink bg-ink px-3 py-2 shadow-[3px_3px_0px_rgba(24,24,22,0.18)]">
                      <p className="font-mono text-[10px] tracking-wide text-[#A8A29E]">{label} DAYS</p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-[#FAF8F5]">
                        {count} invoice{count === 1 ? '' : 's'}
                      </p>
                    </div>
                  )
                }}
              />
              <Bar dataKey="count" fill="#234B7A" radius={[2, 2, 0, 0]} />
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
