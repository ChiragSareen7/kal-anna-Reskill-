import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type AtRiskResponse, type CfoAlert } from '../lib/api'
import { HERO_BUYER_GSTIN } from '../app/DemoContext'
import { DayClock } from '../components/DayClock'
import { Banner, Card, PrimaryButton, Tag } from '../components/ui'
import { formatRupees } from '../lib/format'

type SortKey = 'days_left_to_due_date' | 'amount'

function scopeTone(flag: CfoAlert['scope_flag']): 'green' | 'amber' | 'navy' {
  if (flag === 'INCLUDE') return 'green'
  if (flag === 'REVIEW') return 'amber'
  return 'navy'
}

export function CfoShield() {
  const [data, setData] = useState<AtRiskResponse | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('days_left_to_due_date')

  useEffect(() => {
    api.cfoAtRisk(HERO_BUYER_GSTIN).then(setData)
  }, [])

  if (!data) return <p className="py-10 text-center text-ink-soft">Loading…</p>

  const items = [...data.items].sort((a, b) =>
    sortKey === 'amount' ? b.amount - a.amount : a.days_left_to_due_date - b.days_left_to_due_date,
  )

  return (
    <div className="mx-auto max-w-4xl py-6">
      <h1 className="font-display text-3xl font-bold text-ink">CFO Shield</h1>
      <p className="mt-1 text-ink-soft">
        Same data as the supplier side. Here it's a tax-risk problem, not a quote problem.
      </p>

      <Card className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-start sm:justify-between">
        <DayClock daysLeft={data.days_to_year_end} />
        <div className="flex-1 text-center sm:text-left">
          <p className="font-display text-lg font-semibold">
            Items at risk: <span className="text-orange-dark">{data.items.length}</span>
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{formatRupees(data.total_at_risk_amount)}</p>
          <p className="text-xs text-ink-soft">amount at risk, in scope for Section 37(2)(g)</p>
          <p className="mt-2 font-mono text-sm text-ink-soft">
            Tax deferred if unpaid at year-end:{' '}
            <span className="font-semibold text-ink">{formatRupees(data.total_deferral_amount)}</span>
          </p>
        </div>
      </Card>

      {data.data_quality_banner ? (
        <div className="mt-4">
          <Banner tone="amber">{data.data_quality_banner}</Banner>
        </div>
      ) : null}

      <div className="mt-6 flex items-center justify-between">
        <div className="flex gap-2 text-xs">
          <Tag tone="green">INCLUDE: Micro & Small</Tag>
          <Tag tone="amber">REVIEW: Trading / unknown</Tag>
          <Tag tone="navy">EXCLUDE: Medium</Tag>
        </div>
        <select
          className="rounded-md border border-ink/20 bg-white px-2 py-1 text-xs"
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as SortKey)}
        >
          <option value="days_left_to_due_date">Sort by days left</option>
          <option value="amount">Sort by amount</option>
        </select>
      </div>

      <Card className="mt-3 divide-y divide-ink/10">
        {items.map((item) => (
          <div key={item.invoice_no} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <div className="min-w-0">
              <p className="truncate font-mono text-sm font-medium text-ink">{item.invoice_no}</p>
              <p className="truncate text-xs text-ink-soft">
                {item.supplier_name} · {item.udyam_type_on_txn_date}
              </p>
            </div>
            <Tag tone={scopeTone(item.scope_flag)}>{item.scope_flag}</Tag>
            <span
              className={`shrink-0 font-mono text-xs font-semibold ${item.days_left_to_due_date < 0 ? 'text-orange-dark' : 'text-ink-soft'}`}
            >
              {item.days_left_to_due_date < 0
                ? `${Math.abs(item.days_left_to_due_date)}d overdue`
                : `${item.days_left_to_due_date}d left`}
            </span>
            <span className="shrink-0 font-mono text-sm font-semibold tabular-nums">{formatRupees(item.amount)}</span>
          </div>
        ))}
      </Card>

      <div className="mt-6 flex justify-end">
        <Link to="/early-pay">
          <PrimaryButton>Pay early via partner NBFC</PrimaryButton>
        </Link>
      </div>
    </div>
  )
}
