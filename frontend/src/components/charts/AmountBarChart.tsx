import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatRupees } from '../../lib/format'

interface AmountBarChartProps {
  data: { name: string; amount: number; color?: string }[]
  height?: number
  defaultColor?: string
}

export function AmountBarChart({ data, height = 240, defaultColor = '#6C8CFF' }: AmountBarChartProps) {
  if (data.length === 0) {
    return <p className="py-10 text-center text-sm text-ink-soft">Nothing to show yet.</p>
  }
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: '#8891A7' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => formatRupees(v, { compact: true })}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 11, fill: '#E7EBF3' }}
            axisLine={false}
            tickLine={false}
            width={130}
          />
          <Tooltip
            formatter={(v: number) => [formatRupees(v), 'Amount']}
            contentStyle={{
              background: '#171F32',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 8,
              color: '#E7EBF3',
            }}
            cursor={{ fill: 'rgba(255,255,255,0.03)' }}
          />
          <Bar dataKey="amount" radius={[0, 4, 4, 0]} maxBarSize={22}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.color ?? defaultColor} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
