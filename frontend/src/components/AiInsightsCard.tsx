import { Sparkles } from 'lucide-react'
import { Card } from './ui'

export function AiInsightsCard({ insights, title = 'AI Insights' }: { insights: string[]; title?: string }) {
  if (insights.length === 0) return null
  return (
    <Card className="border-brand/20 bg-gradient-to-br from-brand/10 via-base-raised/80 to-base-raised/80">
      <div className="flex items-center gap-2">
        <Sparkles size={16} strokeWidth={1.75} className="text-brand-light" />
        <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-brand-light">{title}</h3>
      </div>
      <ul className="mt-3 space-y-2">
        {insights.map((text, i) => (
          <li key={i} className="flex gap-2 text-sm leading-relaxed text-ink">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
            {text}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-ink-soft">
        Generated from this buyer's real payment data - cached analysis, not a live model call.
      </p>
    </Card>
  )
}
