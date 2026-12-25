import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, type ActivityEvent } from '../lib/api'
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
    <Card>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-soft">Live activity</h3>
        <span className="flex items-center gap-1.5 text-xs text-up">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-up shadow-glow shadow-up/60" />
          Live
        </span>
      </div>
      <div className="mt-3 space-y-0.5">
        {events === null ? (
          <p className="py-6 text-center text-sm text-ink-soft">Loading…</p>
        ) : events.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-soft">No recent activity.</p>
        ) : (
          events.map((e) => (
            <div key={e.id} className="flex items-start gap-2 border-b border-white/5 py-2.5 last:border-b-0">
              {e.kind === 'PAYMENT_ON_TIME' ? (
                <ArrowUpRight size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-up" />
              ) : (
                <ArrowDownRight size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-down" />
              )}
              <p className="text-xs leading-relaxed text-ink-soft">{e.text}</p>
            </div>
          ))
        )}
      </div>
    </Card>
  )
}
