interface DayClockProps {
  daysLeft: number
  label?: string
  size?: number
}

export function DayClock({ daysLeft, label = 'Days to 31 March', size = 140 }: DayClockProps) {
  const r = size / 2 - 8
  const cx = size / 2
  const cy = size / 2
  const urgent = daysLeft <= 14

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#E7DFC9" strokeWidth={6} />
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={urgent ? '#E4572E' : '#14213D'}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={2 * Math.PI * r}
          strokeDashoffset={2 * Math.PI * r * Math.max(0, 1 - daysLeft / 180)}
          transform={`rotate(-90 ${cx} ${cy})`}
        />
        <text
          x={cx}
          y={cy - 2}
          textAnchor="middle"
          className="font-mono"
          fontSize={size * 0.26}
          fontWeight={700}
          fill="#1C1B19"
        >
          {daysLeft}
        </text>
        <text x={cx} y={cy + 20} textAnchor="middle" fontSize={size * 0.08} fill="#524E46">
          days
        </text>
      </svg>
      <div className="mt-1 max-w-[12rem] text-center text-sm font-medium text-ink-soft">{label}</div>
    </div>
  )
}
