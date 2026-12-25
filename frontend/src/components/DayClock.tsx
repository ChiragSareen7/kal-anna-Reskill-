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
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#DDD6C8" strokeWidth={5} />
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={urgent ? '#C43A27' : '#181816'}
          strokeWidth={5}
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
          fill="#181816"
        >
          {daysLeft}
        </text>
        <text
          x={cx}
          y={cy + 20}
          textAnchor="middle"
          fontSize={size * 0.08}
          fill="#8A8478"
          className="font-mono uppercase"
        >
          days
        </text>
      </svg>
      <div className="mt-1 max-w-[12rem] text-center text-sm font-medium text-ink-secondary">{label}</div>
    </div>
  )
}
