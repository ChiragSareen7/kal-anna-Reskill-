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
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={6} />
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={urgent ? '#FB5B6E' : '#6C8CFF'}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={2 * Math.PI * r}
          strokeDashoffset={2 * Math.PI * r * Math.max(0, 1 - daysLeft / 180)}
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ filter: `drop-shadow(0 0 6px ${urgent ? '#FB5B6E80' : '#6C8CFF80'})` }}
        />
        <text
          x={cx}
          y={cy - 2}
          textAnchor="middle"
          className="font-mono"
          fontSize={size * 0.26}
          fontWeight={700}
          fill="#E7EBF3"
        >
          {daysLeft}
        </text>
        <text x={cx} y={cy + 20} textAnchor="middle" fontSize={size * 0.08} fill="#8891A7">
          days
        </text>
      </svg>
      <div className="mt-1 max-w-[12rem] text-center text-sm font-medium text-ink-soft">{label}</div>
    </div>
  )
}
