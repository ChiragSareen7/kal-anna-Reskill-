import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { formatRupees } from '../../lib/format'

interface AmountBarChartProps {
  data: { name: string; amount: number; color?: string }[]
  height?: number
  defaultColor?: string
}

export function AmountBarChart({ data, height = 260, defaultColor = '#234B7A' }: AmountBarChartProps) {
  if (data.length === 0) {
    return <p className="py-10 text-center text-sm text-ink-muted">Nothing to show yet.</p>
  }
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 56, left: 4, bottom: 4 }}>
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 11, fill: '#57534A' }}
            axisLine={{ stroke: '#DDD6C8' }}
            tickLine={false}
            width={155}
          />
          <Bar dataKey="amount" radius={[0, 2, 2, 0]} maxBarSize={16}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.color ?? defaultColor} />
            ))}
            <LabelList
              dataKey="amount"
              position="right"
              formatter={(v: number) => formatRupees(v, { compact: true })}
              style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fill: '#181816', fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
