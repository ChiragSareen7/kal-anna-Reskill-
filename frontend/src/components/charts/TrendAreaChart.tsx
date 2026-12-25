import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatRupees } from '../../lib/format'

interface TrendAreaChartProps {
  data: { month: string; amount: number }[]
  color?: string
  height?: number
}

function formatMonth(month: string): string {
  const [year, m] = month.split('-')
  const date = new Date(Number(year), Number(m) - 1, 1)
  return date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
}

export function TrendAreaChart({ data, color = '#6C8CFF', height = 220 }: TrendAreaChartProps) {
  if (data.length === 0) {
    return <p className="py-10 text-center text-sm text-ink-soft">Not enough history yet.</p>
  }
  const chartData = data.map((d) => ({ ...d, label: formatMonth(d.month) }))
  const gradientId = `trend-${color.replace('#', '')}`

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.4} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8891A7' }} axisLine={false} tickLine={false} />
          <YAxis
            tick={{ fontSize: 11, fill: '#8891A7' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => formatRupees(v, { compact: true })}
            width={60}
          />
          <Tooltip
            formatter={(v: number) => [formatRupees(v), 'Amount']}
            contentStyle={{
              background: '#171F32',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 8,
              color: '#E7EBF3',
            }}
            labelStyle={{ color: '#8891A7' }}
          />
          <Area type="monotone" dataKey="amount" stroke={color} strokeWidth={2} fill={`url(#${gradientId})`} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
