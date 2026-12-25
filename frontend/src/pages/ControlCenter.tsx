import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Supplier, type SupplierOverviewResponse } from '../lib/api'
import { ActivityFeed } from '../components/ActivityFeed'
import { LedgerBarList } from '../components/charts/LedgerBarList'
import { TrendAreaChart } from '../components/charts/TrendAreaChart'
import { Stamp } from '../components/Stamp'
import { Card, LedgerStrip, LedgerStripItem, Tag } from '../components/ui'
import { formatRupees, stampForBand } from '../lib/format'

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
    <div className="mx-auto max-w-[1280px] px-6 py-6 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-ink">Control Center</h1>
          <p className="mt-1 text-ink-secondary">Every buyer you sell to, in one place.</p>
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
        <p className="py-10 text-center text-ink-secondary">Loading…</p>
      ) : (
        <>
          <LedgerStrip columns={3} className="mt-6 border border-rule-hairline">
            <LedgerStripItem label="Total outstanding" value={formatRupees(overview.total_outstanding)} tone="down" />
            <LedgerStripItem label="Total paid to date" value={formatRupees(overview.total_paid_amount)} tone="up" />
            <LedgerStripItem label="Total invoices" value={overview.total_invoice_count.toLocaleString('en-IN')} />
          </LedgerStrip>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Card>
              <h2 className="eyebrow">Outstanding by Buyer</h2>
              <div className="mt-5">
                <LedgerBarList
                  data={overview.buyers.map((b) => ({
                    name: b.buyer_name,
                    amount: b.outstanding_amount,
                    color: b.band === 'PROMPT_PAYER' ? '#136149' : b.band === 'MODERATE_RISK' ? '#B26612' : '#C43A27',
                    invoiceCount: b.paid_invoice_count + b.open_invoice_count,
                  }))}
                />
              </div>
            </Card>
            <Card>
              <h2 className="eyebrow">Money Received, by Month</h2>
              <div className="mt-2">
                <TrendAreaChart data={overview.monthly_received_trend} color="#136149" everyOther />
              </div>
            </Card>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
            <div>
              <h2 className="font-display text-2xl text-ink">Your buyers ({overview.buyers.length})</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {overview.buyers.map((b) => (
                  <Card
                    key={b.buyer_gstin}
                    className="transition-all duration-200 hover:-translate-y-0.5 hover:border-ink hover:shadow-[4px_4px_0px_#DDD6C8]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-xl leading-snug text-ink">{b.buyer_name}</p>
                        <div className="mt-1.5">
                          <Stamp kind={stampForBand(b.band).kind} text={stampForBand(b.band).text} />
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-3xl font-bold tabular-nums text-ink">{b.score}</span>
                    </div>
                    <div className="mt-4 flex justify-between font-mono text-xs text-ink-secondary">
                      <span>Outstanding</span>
                      <span className="font-semibold text-ink">{formatRupees(b.outstanding_amount)}</span>
                    </div>
                    <div className="mt-1 flex justify-between font-mono text-xs text-ink-secondary">
                      <span>Invoices (paid / open)</span>
                      <span className="text-ink">
                        {b.paid_invoice_count} / {b.open_invoice_count}
                      </span>
                    </div>
                    {b.insights[0] ? (
                      <div className="mt-3 border-t border-dashed border-rule-strong pt-3">
                        <p className="eyebrow text-cobalt">Bureau Note</p>
                        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{b.insights[0]}</p>
                      </div>
                    ) : null}
                    <Link to="/pre-po" className="mt-3 inline-block font-mono text-xs font-semibold text-cobalt">
                      Inspect full dossier →
                    </Link>
                  </Card>
                ))}
              </div>

              <div className="mt-8 flex items-center justify-between">
                <h2 className="font-display text-2xl text-ink">Payment history</h2>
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
                    className="flex items-center gap-1.5 rounded-[3px] border border-rule-hairline bg-paper-inset px-3 py-1.5 text-xs font-semibold text-ink hover:border-ink"
                  >
                    <Download size={13} /> Export
                  </button>
                </div>
              </div>
              <Card className="mt-3 max-h-[480px] overflow-y-auto p-0">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-paper-sheet text-ink-secondary">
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
                      <tr key={row.invoice_no} className="border-t border-rule-hairline">
                        <td className="px-4 py-2 font-mono text-ink">{row.invoice_no}</td>
                        <td className="px-4 py-2 text-ink-secondary">{row.buyer_name}</td>
                        <td className="px-4 py-2 font-mono text-ink">{formatRupees(row.value)}</td>
                        <td className="px-4 py-2">
                          <Tag tone={row.status === 'PAID' ? 'up' : 'warn'}>{row.status}</Tag>
                        </td>
                        <td className="px-4 py-2 font-mono text-ink-secondary">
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
