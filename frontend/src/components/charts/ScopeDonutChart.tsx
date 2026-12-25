import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatRupees } from '../../lib/format'

const SCOPE_COLORS: Record<string, string> = {
  INCLUDE: '#22D3A6',
  REVIEW: '#F5B94D',
  EXCLUDE: '#8891A7',
}

const SCOPE_LABELS: Record<string, string> = {
  INCLUDE: 'In scope (Micro/Small)',
  REVIEW: 'Review (Trading/unknown)',
  EXCLUDE: 'Excluded (Medium)',
}

export function ScopeDonutChart({ breakdown, height = 220 }: { breakdown: Record<string, number>; height?: number }) {
  const data = Object.entries(breakdown)
    .filter(([, value]) => value > 0)
    .map(([key, value]) => ({ key, name: SCOPE_LABELS[key] ?? key, value }))

  if (data.length === 0) {
    return <p className="py-10 text-center text-sm text-ink-soft">No outstanding invoices.</p>
  }

  return (
    <div className="flex items-center gap-4">
      <div style={{ height, width: height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="60%"
              outerRadius="90%"
              paddingAngle={2}
              strokeWidth={0}
            >
              {data.map((d) => (
                <Cell key={d.key} fill={SCOPE_COLORS[d.key] ?? '#6C8CFF'} />
              ))}
            </Pie>
            <Tooltip
              formatter={(v: number) => [formatRupees(v), 'Outstanding']}
              contentStyle={{
                background: '#171F32',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8,
                color: '#E7EBF3',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="space-y-2 text-xs">
        {data.map((d) => (
          <div key={d.key} className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: SCOPE_COLORS[d.key] ?? '#6C8CFF' }}
            />
            <span className="text-ink-soft">{d.name}</span>
            <span className="font-mono font-semibold text-ink">{formatRupees(d.value, { compact: true })}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
