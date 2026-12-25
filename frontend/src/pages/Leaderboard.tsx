import { Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, type LeaderboardEntry } from '../lib/api'
import { AsOfNote, Card, Tag } from '../components/ui'
import { scoreBandLabel } from '../lib/format'

function bandTone(band: string): 'up' | 'warn' | 'down' {
  if (band === 'PROMPT_PAYER') return 'up'
  if (band === 'MODERATE_RISK') return 'warn'
  return 'down'
}

function barColor(band: string): string {
  if (band === 'PROMPT_PAYER') return 'bg-up'
  if (band === 'MODERATE_RISK') return 'bg-warn'
  return 'bg-down'
}

export function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null)
  const [asOf, setAsOf] = useState<string>('')

  useEffect(() => {
    api.leaderboard().then(setEntries)
    api.config().then((c) => setAsOf(c.demo_as_of_date))
  }, [])

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex items-center gap-2">
        <Trophy size={22} className="text-warn" strokeWidth={1.75} />
        <h1 className="font-display text-3xl font-bold text-ink">Buyer leaderboard</h1>
      </div>
      <p className="mt-1 text-ink-soft">
        Every buyer in the system, ranked by Payer Score. Check a buyer here before you accept their next order.
      </p>

      {!entries ? (
        <p className="mt-8 py-10 text-center text-ink-soft">Loading…</p>
      ) : (
        <Card className="mt-6 divide-y divide-white/5">
          {entries.map((e, i) => (
            <div key={e.gstin} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
              <span className="w-6 shrink-0 text-center font-mono text-sm font-bold text-ink-soft">#{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display font-semibold text-ink">{e.name}</p>
                <p className="truncate text-xs text-ink-soft">{e.sector}</p>
                <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/5">
                  <div
                    className={`h-full rounded-full ${barColor(e.band)}`}
                    style={{ width: `${((e.score - 300) / 600) * 100}%` }}
                  />
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-mono text-2xl font-bold tabular-nums text-ink">{e.score}</p>
                <Tag tone={bandTone(e.band)}>{scoreBandLabel(e.band)}</Tag>
              </div>
              {e.confidence === 'PROVISIONAL' ? <Tag tone="neutral">PROVISIONAL</Tag> : null}
            </div>
          ))}
        </Card>
      )}

      <div className="mt-4">
        <AsOfNote asOf={asOf} />
      </div>
    </div>
  )
}
