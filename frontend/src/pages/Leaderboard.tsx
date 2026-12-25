import { Search, Trophy } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, type LeaderboardEntry } from '../lib/api'
import { Stamp } from '../components/Stamp'
import { VernierGauge } from '../components/VernierGauge'
import { AsOfNote, Card, Tag } from '../components/ui'
import { stampForBand } from '../lib/format'

type SortKey = 'score' | 'name'

export function Leaderboard() {
  const navigate = useNavigate()
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null)
  const [asOf, setAsOf] = useState<string>('')
  const [query, setQuery] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('score')

  useEffect(() => {
    api.leaderboard().then(setEntries)
    api.config().then((c) => setAsOf(c.demo_as_of_date))
  }, [])

  const filtered = useMemo(() => {
    if (!entries) return []
    const q = query.trim().toLowerCase()
    const rows = q
      ? entries.filter(
          (e) =>
            e.name.toLowerCase().includes(q) || e.sector.toLowerCase().includes(q) || e.gstin.toLowerCase().includes(q),
        )
      : entries
    return [...rows].sort((a, b) => (sortKey === 'score' ? b.score - a.score : a.name.localeCompare(b.name)))
  }, [entries, query, sortKey])

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex items-center gap-2">
        <Trophy size={20} className="text-ochre" strokeWidth={1.5} />
        <h1 className="font-display text-4xl text-ink">Buyer Leaderboard</h1>
      </div>
      <p className="mt-1 text-ink-secondary">
        A directory of every buyer in the system, ranked by Payer Score. Check one before you accept their next order.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink pb-3">
        <div className="relative w-full max-w-xs">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            className="input mt-0 pl-8"
            placeholder="Search by name, sector or GSTIN"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-1 font-mono text-xs">
          <button
            onClick={() => setSortKey('score')}
            className={`rounded-[3px] px-2.5 py-1 ${sortKey === 'score' ? 'bg-ink text-paper-sheet' : 'text-ink-secondary'}`}
          >
            Sort: Score
          </button>
          <button
            onClick={() => setSortKey('name')}
            className={`rounded-[3px] px-2.5 py-1 ${sortKey === 'name' ? 'bg-ink text-paper-sheet' : 'text-ink-secondary'}`}
          >
            Sort: Name
          </button>
        </div>
      </div>

      {!entries ? (
        <p className="mt-8 py-10 text-center text-ink-secondary">Loading…</p>
      ) : (
        <Card className="mt-0 divide-y divide-rule-hairline rounded-t-none p-0">
          {filtered.map((e, i) => {
            const stamp = stampForBand(e.band)
            return (
              <button
                key={e.gstin}
                onClick={() => navigate('/pre-po')}
                className="flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-paper-inset"
              >
                <span className="w-6 shrink-0 text-center font-mono text-sm font-bold text-ink-muted">#{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-display text-lg text-ink">{e.name}</p>
                    {e.confidence === 'PROVISIONAL' ? <Tag tone="neutral">PROVISIONAL</Tag> : null}
                  </div>
                  <p className="truncate font-mono text-[11px] text-ink-muted">{e.sector}</p>
                  <div className="mt-2 max-w-[220px]">
                    <VernierGauge score={e.score} variant="mini" />
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <Stamp kind={stamp.kind} text={stamp.text} />
                </div>
              </button>
            )
          })}
          {filtered.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-muted">No buyers match "{query}".</p>
          ) : null}
        </Card>
      )}

      <div className="mt-4">
        <AsOfNote asOf={asOf} />
      </div>
    </div>
  )
}
