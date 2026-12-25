import type { ReactNode } from 'react'

interface LedgerRowProps {
  label: ReactNode
  sublabel?: ReactNode
  value: ReactNode
  tag?: ReactNode
}

export function LedgerRow({ label, sublabel, value, tag }: LedgerRowProps) {
  return (
    <div className="flex items-center gap-3 border-b border-rule-hairline py-3 last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="truncate font-mono text-sm font-medium text-ink">{label}</div>
        {sublabel ? <div className="truncate text-xs text-ink-secondary">{sublabel}</div> : null}
      </div>
      {tag}
      <div className="shrink-0 font-mono text-base font-semibold tabular-nums text-ink">{value}</div>
    </div>
  )
}
