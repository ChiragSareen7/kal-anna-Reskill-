interface DayCliffBarProps {
  avgDays: number
  legalCapDays?: number
  maxDays?: number
}

/** A horizontal timeline showing how far average payment time runs past
 * the MSMED Act's legal deadline - the "Day-45 Legal Cliff". */
export function DayCliffBar({ avgDays, legalCapDays = 45, maxDays = 120 }: DayCliffBarProps) {
  const avgPct = Math.min(100, (avgDays / maxDays) * 100)
  const capPct = Math.min(100, (legalCapDays / maxDays) * 100)
  const overCap = avgDays > legalCapDays

  return (
    <div>
      <div className="relative h-2 w-full rounded-[2px] bg-paper-inset">
        <div
          className={`absolute left-0 top-0 h-full rounded-[2px] ${overCap ? 'bg-vermilion' : 'bg-emerald'}`}
          style={{ width: `${avgPct}%` }}
        />
        <div className="absolute top-0 h-full border-l-2 border-dashed border-ink" style={{ left: `${capPct}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[10px] text-ink-muted">
        <span className={overCap ? 'font-semibold text-vermilion' : 'font-semibold text-emerald'}>
          Avg Pay: {Math.round(avgDays)} Days
        </span>
        <span>Day {legalCapDays} (MSMED Legal Cap)</span>
      </div>
    </div>
  )
}
