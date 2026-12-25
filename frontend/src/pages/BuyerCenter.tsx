import { ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Buyer, type BuyerOverviewResponse } from '../lib/api'
import { ActivityFeed } from '../components/ActivityFeed'
import { AmountBarChart } from '../components/charts/AmountBarChart'
import { ScopeDonutChart } from '../components/charts/ScopeDonutChart'
import { TrendAreaChart } from '../components/charts/TrendAreaChart'
import { Card, LedgerStrip, LedgerStripItem, Tag } from '../components/ui'
import { formatRupees } from '../lib/format'

function scopeTone(flag: string): 'up' | 'warn' | 'neutral' {
  if (flag === 'INCLUDE') return 'up'
  if (flag === 'REVIEW') return 'warn'
  return 'neutral'
}

export function BuyerCenter() {
  const [buyers, setBuyers] = useState<Buyer[]>([])
  const [selected, setSelected] = useState<string>('')
  const [overview, setOverview] = useState<BuyerOverviewResponse | null>(null)

  useEffect(() => {
    api.buyers().then((list) => {
      setBuyers(list)
      setSelected(list[0]?.gstin ?? '')
    })
  }, [])

  useEffect(() => {
    if (!selected) return
    setOverview(null)
    api.buyerOverview(selected).then(setOverview)
  }, [selected])

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-ink">Buyer Center</h1>
          <p className="mt-1 text-ink-secondary">
            Every supplier you buy from, what's happening with each, and the tax picture.
          </p>
        </div>
        <select className="input mt-0 w-64" value={selected} onChange={(e) => setSelected(e.target.value)}>
          {buyers.map((b) => (
            <option key={b.gstin} value={b.gstin}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {!overview ? (
        <p className="py-10 text-center text-ink-secondary">Loading…</p>
      ) : (
        <>
          {overview.total_deferral_amount > 0 ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-l-4 border-l-ochre bg-ochre-bg px-5 py-4">
              <p className="text-sm text-ink">
                <span className="font-mono font-bold text-ochre">{formatRupees(overview.total_deferral_amount)}</span>{' '}
                in tax deductions at risk under Section 37(2)(g) if unpaid by 31 March.
              </p>
              <Link
                to="/early-pay"
                className="flex shrink-0 items-center gap-1.5 rounded-[3px] bg-ink px-4 py-2 font-mono text-xs font-semibold text-paper-sheet transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-offset"
              >
                Simulate Early-Pay Financing <ArrowRight size={13} />
              </Link>
            </div>
          ) : null}

          <LedgerStrip columns={4} className="mt-6 border border-rule-hairline">
            <LedgerStripItem label="Total outstanding" value={formatRupees(overview.total_outstanding)} tone="down" />
            <LedgerStripItem label="Total paid to date" value={formatRupees(overview.total_paid_amount)} tone="up" />
            <LedgerStripItem
              label="Tax deferred (37(2)(g))"
              value={formatRupees(overview.total_deferral_amount)}
              tone="warn"
              caption="Deferred, not lost - recovered when paid"
            />
            <LedgerStripItem
              label="Section 16 interest accrued"
              value={formatRupees(overview.total_s16_interest_accrued)}
              tone="down"
              caption="On overdue in-scope invoices, non-deductible"
            />
          </LedgerStrip>

          <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <Card>
              <h2 className="font-display text-sm uppercase tracking-wide text-ink-secondary">
                Outstanding by supplier
              </h2>
              <div className="mt-2">
                <AmountBarChart
                  data={overview.suppliers.slice(0, 8).map((s) => ({
                    name: s.supplier_name,
                    amount: s.total_outstanding,
                    color: s.scope_flag === 'INCLUDE' ? '#234B7A' : s.scope_flag === 'REVIEW' ? '#B26612' : '#8A8478',
                  }))}
                />
              </div>
            </Card>
            <Card>
              <h2 className="font-display text-sm uppercase tracking-wide text-ink-secondary">
                Outstanding by tax scope
              </h2>
              <div className="mt-4">
                <ScopeDonutChart breakdown={overview.scope_breakdown} height={180} />
              </div>
            </Card>
          </div>

          <Card className="mt-4">
            <h2 className="font-display text-sm uppercase tracking-wide text-ink-secondary">
              Money paid out, by month
            </h2>
            <div className="mt-2">
              <TrendAreaChart data={overview.monthly_paid_trend} color="#234B7A" everyOther />
            </div>
          </Card>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
            <div>
              <h2 className="font-display text-lg text-ink">Your suppliers ({overview.suppliers.length})</h2>
              <Card className="mt-3 max-h-[560px] overflow-y-auto p-0">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-paper-sheet text-ink-secondary">
                    <tr>
                      <th className="px-4 py-2 font-medium">Supplier</th>
                      <th className="px-4 py-2 font-medium">Scope</th>
                      <th className="px-4 py-2 font-medium">Outstanding</th>
                      <th className="px-4 py-2 font-medium">Paid</th>
                      <th className="px-4 py-2 font-medium">Avg days</th>
                      <th className="px-4 py-2 font-medium">Invoices</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.suppliers.map((s) => (
                      <tr key={s.supplier_gstin} className="border-t border-rule-hairline">
                        <td className="px-4 py-2">
                          <p className="font-medium text-ink">{s.supplier_name}</p>
                          <p className="text-[11px] text-ink-secondary">
                            {s.udyam_type} · {s.activity}
                          </p>
                        </td>
                        <td className="px-4 py-2">
                          <Tag tone={scopeTone(s.scope_flag)}>{s.scope_flag}</Tag>
                        </td>
                        <td className="px-4 py-2 font-mono text-down">{formatRupees(s.total_outstanding)}</td>
                        <td className="px-4 py-2 font-mono text-ink">{formatRupees(s.total_paid)}</td>
                        <td className="px-4 py-2 font-mono text-ink-secondary">{s.avg_days_to_pay ?? '—'}d</td>
                        <td className="px-4 py-2 font-mono text-ink-secondary">{s.invoice_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </div>
            <div className="space-y-6">
              <ActivityFeed limit={10} />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
