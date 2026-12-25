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
  const deltaDays = Math.round(Math.abs(avgDays - legalCapDays))

  return (
    <div className="pt-4">
      <div className="relative h-2.5 w-full rounded-[2px] bg-paper-inset">
        <div
          className="absolute -top-4 -translate-x-1/2 whitespace-nowrap font-mono text-[9.5px] font-semibold uppercase tracking-wide text-ink-muted"
          style={{ left: `${capPct}%` }}
        >
          Day {legalCapDays} Cap
        </div>
        <div
          className={`absolute left-0 top-0 h-full rounded-[2px] ${overCap ? 'bg-vermilion' : 'bg-emerald'}`}
          style={{ width: `${avgPct}%` }}
        />
        <div
          className="absolute -top-1 bottom-[-4px] border-l-2 border-dashed border-ink"
          style={{ left: `${capPct}%` }}
        />
      </div>
      <div className="mt-2 flex items-baseline justify-between font-mono text-[11px]">
        <span className={overCap ? 'font-bold text-vermilion' : 'font-bold text-emerald'}>
          Avg Pay: {Math.round(avgDays)} Days
        </span>
        <span className="text-ink-muted">
          {overCap ? `+${deltaDays}d over legal limit` : `${deltaDays}d under legal limit`}
        </span>
      </div>
    </div>
  )
}
