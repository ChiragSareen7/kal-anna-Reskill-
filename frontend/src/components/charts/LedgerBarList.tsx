import { formatRupees } from '../../lib/format'

export interface LedgerBarRow {
  name: string
  amount: number
  color?: string
  tag?: string
  invoiceCount?: number
  avgDays?: number | null
}

/** A custom horizontal "precision ledger" bar list - replaces cramped
 * Recharts horizontal bars that squeeze long company names into a narrow
 * SVG axis. Each row is plain HTML: name + optional scope tag on the left,
 * a right-aligned mono rupee amount, and a crisp proportional bar beneath,
 * with a hover tooltip for invoice count / avg days. */
export function LedgerBarList({ data, defaultColor = '#234B7A' }: { data: LedgerBarRow[]; defaultColor?: string }) {
  if (data.length === 0) {
    return <p className="py-10 text-center text-sm text-ink-muted">Nothing to show yet.</p>
  }
  const max = Math.max(...data.map((d) => d.amount), 1)

  return (
    <div className="space-y-4">
      {data.map((d) => {
        const hasMeta = d.invoiceCount != null || d.avgDays != null
        return (
          <div key={d.name} className="group relative">
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate font-body text-[13px] font-medium text-ink">{d.name}</span>
                {d.tag ? (
                  <span className="shrink-0 rounded-[2px] border border-rule-hairline bg-paper-inset px-1 py-px font-mono text-[9px] font-semibold uppercase tracking-wide text-ink-muted">
                    {d.tag}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 font-mono text-[13px] font-semibold tabular-nums text-ink">
                {formatRupees(d.amount, { compact: true })}
              </span>
            </div>
            <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-[1px] bg-paper-inset">
              <div
                className="h-full rounded-[1px] transition-[filter] duration-200 group-hover:brightness-110"
                style={{ width: `${(d.amount / max) * 100}%`, backgroundColor: d.color ?? defaultColor }}
              />
            </div>
            {hasMeta ? (
              <div className="pointer-events-none absolute -top-8 left-0 z-10 hidden whitespace-nowrap rounded-[4px] border border-ink bg-ink px-2.5 py-1.5 font-mono text-[10px] text-[#FAF8F5] shadow-[3px_3px_0px_rgba(24,24,22,0.18)] group-hover:block">
                {d.invoiceCount != null ? `${d.invoiceCount} invoices` : null}
                {d.invoiceCount != null && d.avgDays != null ? ' · ' : null}
                {d.avgDays != null ? `${Math.round(d.avgDays)}d avg` : null}
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
