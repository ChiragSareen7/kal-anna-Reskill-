import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import { formatPercent, formatRupees } from '../../lib/format'

const SCOPE_COLORS: Record<string, string> = {
  INCLUDE: '#136149',
  REVIEW: '#B26612',
  EXCLUDE: '#8A8478',
}

const SCOPE_LABELS: Record<string, string> = {
  INCLUDE: 'In scope (Micro/Small)',
  REVIEW: 'Review (Trading/unknown)',
  EXCLUDE: 'Excluded (Medium)',
}

export function ScopeDonutChart({ breakdown, height = 180 }: { breakdown: Record<string, number>; height?: number }) {
  const data = Object.entries(breakdown)
    .filter(([, value]) => value > 0)
    .map(([key, value]) => ({ key, name: SCOPE_LABELS[key] ?? key, value }))

  if (data.length === 0) {
    return <p className="py-10 text-center text-sm text-ink-muted">No outstanding invoices.</p>
  }

  const total = data.reduce((sum, d) => sum + d.value, 0)

  return (
    <div className="flex items-center gap-5">
      <div className="relative shrink-0" style={{ height, width: height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={62}
              outerRadius={82}
              paddingAngle={2}
              strokeWidth={0}
            >
              {data.map((d) => (
                <Cell key={d.key} fill={SCOPE_COLORS[d.key] ?? '#234B7A'} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-lg font-bold tabular-nums text-ink">
            {formatRupees(total, { compact: true })}
          </span>
          <span className="eyebrow text-[9px]">Total</span>
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-3 text-xs">
        {data.map((d) => (
          <div key={d.key} className="flex items-center justify-between gap-4">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: SCOPE_COLORS[d.key] ?? '#234B7A' }}
              />
              <span className="truncate text-ink-secondary">{d.name}</span>
            </span>
            <span className="flex shrink-0 items-baseline gap-2 whitespace-nowrap font-mono">
              <span className="text-[10px] text-ink-muted">{formatPercent(d.value / total, 1)}</span>
              <span className="font-semibold text-ink">{formatRupees(d.value, { compact: true })}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
