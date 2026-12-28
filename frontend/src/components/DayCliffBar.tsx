interface DayCliffBarProps {
  avgDays: number
  legalCapDays?: number
  maxDays?: number
  /** Text above the dashed cap marker. Defaults to "Day {legalCapDays} Cap". */
  capLabel?: string
  /** Left-side value label. Defaults to "Avg Pay: {days} Days". */
  valueLabel?: (days: number) => string
  /** Right-side label when avgDays has crossed past the cap. Defaults to
   * "+{delta}d over legal limit". */
  overLabel?: (delta: number) => string
  /** Right-side label when avgDays is still short of the cap. Defaults to
   * "{delta}d under legal limit". */
  underLabel?: (delta: number) => string
}

/** A horizontal timeline showing how far a value runs past some cap - used
 * as the "Day-45 Legal Cliff" (days to pay vs. the MSMED Act's legal
 * deadline) and, with custom labels, as a compliance due-date countdown. */
export function DayCliffBar({
  avgDays,
  legalCapDays = 45,
  maxDays = 120,
  capLabel,
  valueLabel,
  overLabel,
  underLabel,
}: DayCliffBarProps) {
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
          {capLabel ?? `Day ${legalCapDays} Cap`}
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
          {(valueLabel ?? ((d: number) => `Avg Pay: ${Math.round(d)} Days`))(avgDays)}
        </span>
        <span className="text-ink-muted">
          {overCap
            ? (overLabel ?? ((d: number) => `+${d}d over legal limit`))(deltaDays)
            : (underLabel ?? ((d: number) => `${d}d under legal limit`))(deltaDays)}
        </span>
      </div>
    </div>
  )
}
