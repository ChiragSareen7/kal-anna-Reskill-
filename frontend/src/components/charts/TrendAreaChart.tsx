import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatRupees, formatRupeesTick } from '../../lib/format'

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

function formatMonthFull(month: string): string {
  const [year, m] = month.split('-')
  const date = new Date(Number(year), Number(m) - 1, 1)
  return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }).toUpperCase()
}

function TrendTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: { payload: { month: string; amount: number } }[]
}) {
  if (!active || !payload?.length) return null
  const { month, amount } = payload[0].payload
  return (
    <div className="rounded-[4px] border border-ink bg-ink px-3 py-2 shadow-[3px_3px_0px_rgba(24,24,22,0.18)]">
      <p className="font-mono text-[10px] tracking-wide text-[#A8A29E]">{formatMonthFull(month)}</p>
      <p className="mt-0.5 font-mono text-sm font-bold text-[#FAF8F5]">{formatRupees(amount)}</p>
    </div>
  )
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
        <AreaChart data={chartData} margin={{ top: 20, right: 20, left: 4, bottom: 8 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.12} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: '#57534A' }}
            axisLine={{ stroke: '#DDD6C8' }}
            tickLine={false}
            interval={tickInterval}
          />
          <YAxis
            tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono', fill: '#57534A' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => formatRupeesTick(v)}
            width={64}
          />
          <Tooltip content={<TrendTooltip />} />
          <Area type="monotone" dataKey="amount" stroke={color} strokeWidth={1.5} fill={`url(#${gradientId})`} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
