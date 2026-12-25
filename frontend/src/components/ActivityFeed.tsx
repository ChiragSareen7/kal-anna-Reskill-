import { useEffect, useState } from 'react'
import { api, type ActivityEvent } from '../lib/api'
import { formatDate, formatRupees } from '../lib/format'
import { Card } from './ui'

export function ActivityFeed({ limit = 8 }: { limit?: number }) {
  const [events, setEvents] = useState<ActivityEvent[] | null>(null)

  useEffect(() => {
    api
      .recentActivity(limit)
      .then(setEvents)
      .catch(() => setEvents([]))
  }, [limit])

  return (
    <Card className="p-0">
      <div className="flex items-center justify-between border-b border-rule-hairline px-5 py-3">
        <h3 className="eyebrow">Live Settlement Tape</h3>
        <span className="flex items-center gap-1.5 font-mono text-[10px] text-emerald">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald" />
          LIVE
        </span>
      </div>
      <div className="max-h-[520px] overflow-y-auto bg-paper-inset">
        {events === null ? (
          <p className="py-6 text-center text-sm text-ink-muted">Loading…</p>
        ) : events.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-muted">No recent activity.</p>
        ) : (
          events.map((e) => {
            const onTime = e.kind === 'PAYMENT_ON_TIME'
            return (
              <div
                key={e.id}
                className="flex items-start gap-2.5 border-b border-rule-hairline px-5 py-2.5 last:border-b-0"
              >
                <span
                  className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${onTime ? 'bg-emerald' : 'bg-vermilion'}`}
                />
                <div className="min-w-0">
                  <p className="text-[11px] leading-relaxed text-ink-secondary">{e.text}</p>
                  <p className="mt-0.5 font-mono text-[11px] font-bold tabular-nums">
                    <span className={onTime ? 'text-emerald' : 'text-vermilion'}>{formatRupees(e.amount)}</span>
                    {e.days != null ? <span className="text-ink"> · {e.days}d</span> : null}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-ink-muted">{formatDate(e.date)}</p>
                </div>
              </div>
            )
          })
        )}
      </div>
    </Card>
  )
}
