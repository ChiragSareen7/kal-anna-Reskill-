import { Card } from './ui'

export function AiInsightsCard({ insights, title = 'Bureau Note' }: { insights: string[]; title?: string }) {
  if (insights.length === 0) return null
  return (
    <Card className="border-l-4 border-l-cobalt">
      <h3 className="eyebrow text-cobalt">{title}</h3>
      <ul className="mt-3 space-y-2">
        {insights.map((text, i) => (
          <li key={i} className="flex gap-2 text-sm leading-relaxed text-ink">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cobalt" />
            {text}
          </li>
        ))}
      </ul>
      <p className="mt-3 font-mono text-[10px] text-ink-muted">
        Generated from this buyer's real payment data - cached analysis, not a live model call.
      </p>
    </Card>
  )
}
