import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Supplier, type SupplierOverviewResponse } from '../lib/api'
import { ActivityFeed } from '../components/ActivityFeed'
import { AmountBarChart } from '../components/charts/AmountBarChart'
import { TrendAreaChart } from '../components/charts/TrendAreaChart'
import { Card, Tag } from '../components/ui'
import { formatRupees, scoreBandLabel } from '../lib/format'

function bandTone(band: string): 'up' | 'warn' | 'down' {
  if (band === 'PROMPT_PAYER') return 'up'
  if (band === 'MODERATE_RISK') return 'warn'
  return 'down'
}

export function ControlCenter() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [selected, setSelected] = useState<string>('')
  const [overview, setOverview] = useState<SupplierOverviewResponse | null>(null)
  const [filterBuyer, setFilterBuyer] = useState<string>('all')

  useEffect(() => {
    api.suppliers().then((list) => {
      setSuppliers(list)
      const shree = list.find((s) => s.supplier_id === 'shree_precision')
      setSelected((shree ?? list[0])?.gstin ?? '')
    })
  }, [])

  useEffect(() => {
    if (!selected) return
    setOverview(null)
    api.supplierOverview(selected).then(setOverview)
  }, [selected])

  const history = overview?.payment_history.filter((p) => filterBuyer === 'all' || p.buyer_name === filterBuyer) ?? []

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">Control Center</h1>
          <p className="mt-1 text-ink-soft">Every buyer you sell to, in one place.</p>
        </div>
        <select className="input mt-0 w-64" value={selected} onChange={(e) => setSelected(e.target.value)}>
          {suppliers.map((s) => (
            <option key={s.gstin} value={s.gstin}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {!overview ? (
        <p className="py-10 text-center text-ink-soft">Loading…</p>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Card>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">Total outstanding</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-down">
                {formatRupees(overview.total_outstanding)}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">Total paid to date</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-up">
                {formatRupees(overview.total_paid_amount)}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">Total invoices</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-ink">
                {overview.total_invoice_count.toLocaleString('en-IN')}
              </p>
            </Card>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Card>
              <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-ink-soft">
                Outstanding by buyer
              </h2>
              <div className="mt-2">
                <AmountBarChart
                  data={overview.buyers.map((b) => ({
                    name: b.buyer_name.replace(' Ltd (Demo)', '').replace(' Pvt Ltd (Demo)', ''),
                    amount: b.outstanding_amount,
                    color: b.band === 'PROMPT_PAYER' ? '#22D3A6' : b.band === 'MODERATE_RISK' ? '#F5B94D' : '#FB5B6E',
                  }))}
                />
              </div>
            </Card>
            <Card>
              <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-ink-soft">
                Money received, by month
              </h2>
              <div className="mt-2">
                <TrendAreaChart data={overview.monthly_received_trend} color="#22D3A6" />
              </div>
            </Card>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">Your buyers ({overview.buyers.length})</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {overview.buyers.map((b) => (
                  <Card key={b.buyer_gstin}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display font-semibold text-ink">{b.buyer_name}</p>
                        <Tag tone={bandTone(b.band)}>{scoreBandLabel(b.band)}</Tag>
                      </div>
                      <span className="font-mono text-2xl font-bold tabular-nums text-ink">{b.score}</span>
                    </div>
                    <div className="mt-3 flex justify-between text-xs text-ink-soft">
                      <span>Outstanding</span>
                      <span className="font-mono font-semibold text-ink">{formatRupees(b.outstanding_amount)}</span>
                    </div>
                    <div className="mt-1 flex justify-between text-xs text-ink-soft">
                      <span>Invoices (paid / open)</span>
                      <span className="font-mono text-ink">
                        {b.paid_invoice_count} / {b.open_invoice_count}
                      </span>
                    </div>
                    {b.insights[0] ? (
                      <p className="mt-3 border-t border-white/5 pt-3 text-xs italic leading-relaxed text-ink-soft">
                        {b.insights[0]}
                      </p>
                    ) : null}
                    <Link to="/pre-po" className="mt-3 inline-block text-xs font-semibold text-brand-light">
                      View full score →
                    </Link>
                  </Card>
                ))}
              </div>

              <div className="mt-8 flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-ink">Payment history</h2>
                <div className="flex items-center gap-2">
                  <select
                    className="input mt-0 text-xs"
                    value={filterBuyer}
                    onChange={(e) => setFilterBuyer(e.target.value)}
                  >
                    <option value="all">All buyers</option>
                    {overview.buyers.map((b) => (
                      <option key={b.buyer_gstin} value={b.buyer_name}>
                        {b.buyer_name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-ink hover:border-white/20"
                  >
                    <Download size={13} /> Export
                  </button>
                </div>
              </div>
              <Card className="mt-3 max-h-[480px] overflow-y-auto p-0">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-base-raised text-ink-soft">
                    <tr>
                      <th className="px-4 py-2 font-medium">Invoice</th>
                      <th className="px-4 py-2 font-medium">Buyer</th>
                      <th className="px-4 py-2 font-medium">Amount</th>
                      <th className="px-4 py-2 font-medium">Status</th>
                      <th className="px-4 py-2 font-medium">Days</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((row) => (
                      <tr key={row.invoice_no} className="border-t border-white/5">
                        <td className="px-4 py-2 font-mono text-ink">{row.invoice_no}</td>
                        <td className="px-4 py-2 text-ink-soft">{row.buyer_name}</td>
                        <td className="px-4 py-2 font-mono text-ink">{formatRupees(row.value)}</td>
                        <td className="px-4 py-2">
                          <Tag tone={row.status === 'PAID' ? 'up' : 'warn'}>{row.status}</Tag>
                        </td>
                        <td className="px-4 py-2 font-mono text-ink-soft">
                          {row.status === 'PAID' ? `${row.days_to_pay}d` : `${row.days_elapsed}d so far`}
                        </td>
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
