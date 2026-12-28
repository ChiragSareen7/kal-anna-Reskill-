import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, type DeductionsResponse, type Supplier } from '../lib/api'
import { LedgerBarList } from '../components/charts/LedgerBarList'
import { Stamp } from '../components/Stamp'
import { Card, LedgerStrip, LedgerStripItem } from '../components/ui'
import { formatRupees, stampForDeductionClass } from '../lib/format'

export function Deductions() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [selected, setSelected] = useState<string>('')
  const [data, setData] = useState<DeductionsResponse | null>(null)

  useEffect(() => {
    api.suppliers().then((list) => {
      setSuppliers(list)
      setSelected(list[0]?.gstin ?? '')
    })
  }, [])

  useEffect(() => {
    if (!selected) return
    setData(null)
    api.deductions(selected).then(setData)
  }, [selected])

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-ink">Deduction Tracker</h1>
          <p className="mt-1 text-ink-secondary">
            Where the invoice value and the bank credit don't match, and whether that gap is explained.
          </p>
        </div>
        <select className="input mt-0 w-64" value={selected} onChange={(e) => setSelected(e.target.value)}>
          {suppliers.map((s) => (
            <option key={s.gstin} value={s.gstin}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {!data ? (
        <p className="py-10 text-center text-ink-secondary">Loading…</p>
      ) : (
        <>
          <LedgerStrip columns={3} className="mt-6 border border-rule-hairline">
            <LedgerStripItem label="Total deducted" value={formatRupees(data.total_deducted)} tone="warn" />
            <LedgerStripItem label="Unexplained total" value={formatRupees(data.unexplained_total)} tone="down" />
            <LedgerStripItem label="Buyers with unexplained shortfalls" value={data.buyers_with_unexplained_count} />
          </LedgerStrip>

          <Card className="mt-6">
            <h2 className="eyebrow">Unexplained Shortfall by Buyer</h2>
            <div className="mt-5">
              <LedgerBarList
                data={[...data.by_buyer]
                  .sort((a, b) => b.unexplained_total - a.unexplained_total)
                  .map((b) => ({
                    name: b.buyer_name,
                    amount: b.unexplained_total,
                    color: b.unexplained_total > 0 ? '#C43A27' : '#8A8478',
                    invoiceCount: b.row_count,
                  }))}
                defaultColor="#8A8478"
              />
            </div>
          </Card>

          <div className="mt-8 flex items-center justify-between">
            <h2 className="font-display text-2xl text-ink">Every flagged invoice ({data.rows.length})</h2>
            <a
              href={api.deductionsExportUrl(selected)}
              className="flex items-center gap-1.5 rounded-[3px] border border-rule-hairline bg-paper-inset px-3 py-1.5 text-xs font-semibold text-ink hover:border-ink"
            >
              <Download size={13} /> Export CSV
            </a>
          </div>

          <Card className="mt-3 max-h-[560px] overflow-auto p-0">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="sticky top-0 bg-paper-sheet text-ink-secondary">
                <tr>
                  <th className="px-4 py-2 font-medium">Invoice</th>
                  <th className="px-4 py-2 font-medium">Buyer</th>
                  <th className="px-4 py-2 font-medium">Expected</th>
                  <th className="px-4 py-2 font-medium">Credited</th>
                  <th className="px-4 py-2 font-medium">Shortfall</th>
                  <th className="px-4 py-2 font-medium">Class</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => {
                  const stamp = stampForDeductionClass(row.deduction_class)
                  return (
                    <tr key={row.invoice_no} className="border-t border-rule-hairline align-top">
                      <td className="px-4 py-2.5 font-mono text-ink">{row.invoice_no}</td>
                      <td className="px-4 py-2.5 text-ink-secondary">{row.buyer_name}</td>
                      <td className="px-4 py-2.5 font-mono text-ink-secondary">{formatRupees(row.expected_credit)}</td>
                      <td className="px-4 py-2.5 font-mono text-ink">{formatRupees(row.actual_credited)}</td>
                      <td className="px-4 py-2.5 font-mono font-semibold text-vermilion">{formatRupees(row.shortfall)}</td>
                      <td className="px-4 py-2.5">
                        <Stamp kind={stamp.kind} text={stamp.text} />
                      </td>
                    </tr>
                  )
                })}
                {data.rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-ink-muted">
                      No shortfalls on record for this supplier.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </Card>

          <p className="mt-4 text-xs leading-relaxed text-ink-muted">
            Unexplained means the bank paid less than the invoice and the app found no reason. Ask the buyer for a
            written explanation.
          </p>
        </>
      )}
    </div>
  )
}
