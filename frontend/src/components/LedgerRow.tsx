import type { ReactNode } from 'react'

interface LedgerRowProps {
  label: ReactNode
  sublabel?: ReactNode
  value: ReactNode
  tag?: ReactNode
}

export function LedgerRow({ label, sublabel, value, tag }: LedgerRowProps) {
  return (
    <div className="flex items-baseline gap-3 border-b border-ink/10 py-3 last:border-b-0">
      <div className="min-w-0 shrink-0">
        <div className="font-mono text-sm font-medium text-ink">{label}</div>
        {sublabel ? <div className="text-xs text-ink-soft">{sublabel}</div> : null}
      </div>
      <div className="h-px flex-1 border-b border-dotted border-ink/30" />
      {tag}
      <div className="shrink-0 font-mono text-base font-semibold tabular-nums text-ink">{value}</div>
    </div>
  )
}
