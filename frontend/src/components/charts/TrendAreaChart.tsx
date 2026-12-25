import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatRupees } from '../../lib/format'

interface TrendAreaChartProps {
  data: { month: string; amount: number }[]
  color?: string
  height?: number
  everyOther?: boolean
}

function formatMonth(month: string): string {
  const [year, m] = month.split('-')
  const date = new Date(Number(year), Number(m) - 1, 1)
  return date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
}

export function TrendAreaChart({ data, color = '#136149', height = 220, everyOther = false }: TrendAreaChartProps) {
  if (data.length === 0) {
    return <p className="py-10 text-center text-sm text-ink-muted">Not enough history yet.</p>
  }
  const chartData = data.map((d, i) => ({ ...d, label: formatMonth(d.month), i }))
  const gradientId = `trend-${color.replace('#', '')}`
  const maxLabels = everyOther ? 6 : 10
  const tickInterval = Math.max(0, Math.ceil(chartData.length / maxLabels) - 1)

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.12} />
              <stop offset="95%" stopColor={color} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 3" stroke="#DDD6C8" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#57534A' }}
            axisLine={{ stroke: '#DDD6C8' }}
            tickLine={false}
            interval={tickInterval}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#57534A' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => formatRupees(v, { compact: true })}
            width={68}
          />
          <Tooltip
            formatter={(v: number) => [formatRupees(v), 'Amount']}
            contentStyle={{
              background: '#FFFDF9',
              border: '1px solid #DDD6C8',
              borderRadius: 3,
              color: '#181816',
              fontFamily: 'IBM Plex Mono',
            }}
            labelStyle={{ color: '#57534A' }}
          />
          <Area type="monotone" dataKey="amount" stroke={color} strokeWidth={1.5} fill={`url(#${gradientId})`} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
