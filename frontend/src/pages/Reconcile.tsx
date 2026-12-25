import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type MatchedRow, type UnmatchedQueueItem } from '../lib/api'
import { useDemo } from '../app/DemoContext'
import { MatchMeter } from '../components/MatchMeter'
import { Card, PrimaryButton, SecondaryButton, Tag } from '../components/ui'
import { formatRupees, methodLabel } from '../lib/format'

type Tab = 'matched' | 'unmatched' | 'batch'

function confidenceTone(confidence: number): 'up' | 'warn' | 'down' {
  if (confidence >= 0.9) return 'up'
  if (confidence >= 0.7) return 'warn'
  return 'down'
}

export function Reconcile() {
  const { lastRun } = useDemo()
  const [matches, setMatches] = useState<MatchedRow[]>([])
  const [unmatched, setUnmatched] = useState<UnmatchedQueueItem[]>([])
  const [tab, setTab] = useState<Tab>('matched')
  const [loading, setLoading] = useState(true)

  async function refresh() {
    const [m, u] = await Promise.all([api.reconcileMatches(), api.reconcileUnmatched()])
    setMatches(m)
    setUnmatched(u)
    setLoading(false)
  }

  useEffect(() => {
    refresh()
  }, [])

  const total = matches.length + unmatched.length
  const batch = matches.filter((m) => m.method === 'SUBSET_SUM')

  async function confirm(txnId: string) {
    await api.confirmUnmatched(txnId)
    await refresh()
  }
  async function reject(txnId: string) {
    await api.rejectUnmatched(txnId)
    await refresh()
  }

  if (loading) return <p className="py-10 text-center text-ink-secondary">Loading…</p>

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl text-ink">Reconciliation review</h1>
      <p className="mt-1 text-ink-secondary">Math decides. AI only suggests. Every match shows its confidence.</p>

      <Card className="mt-6">
        <MatchMeter matched={matches.length} total={total} />
        {lastRun ? (
          <p className="mt-2 text-xs text-ink-secondary">
            Last run: {lastRun.match_count} matches from {lastRun.unmatched_count + lastRun.matched_invoice_count}{' '}
            invoices ({(lastRun.match_rate * 100).toFixed(0)}% match rate).
          </p>
        ) : null}
      </Card>

      <div className="mt-6 flex gap-2 border-b border-ink/10">
        {(['matched', 'unmatched', 'batch'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold capitalize ${
              tab === t ? 'border-brand text-cobalt' : 'border-transparent text-ink-secondary hover:text-ink'
            }`}
          >
            {t === 'batch'
              ? `Batch (${batch.length})`
              : t === 'matched'
                ? `Matched (${matches.length})`
                : `Unmatched (${unmatched.length})`}
          </button>
        ))}
      </div>

      {tab === 'matched' ? (
        <Card className="mt-4 divide-y divide-rule-hairline">
          {matches.length === 0 ? <p className="text-sm text-ink-secondary">No matches yet.</p> : null}
          {matches.map((m) => (
            <div
              key={`${m.txn_id}-${m.invoice_no}`}
              className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate font-mono text-sm font-medium text-ink">{m.invoice_no}</p>
                <p className="truncate text-xs text-ink-secondary">{m.supplier_name}</p>
              </div>
              <Tag tone={confidenceTone(m.confidence)}>
                {methodLabel(m.method)} · {m.confidence.toFixed(1)}
              </Tag>
              <span className="shrink-0 font-mono text-sm font-semibold tabular-nums">
                {formatRupees(m.allocated_amount)}
              </span>
            </div>
          ))}
        </Card>
      ) : null}

      {tab === 'batch' ? (
        <Card className="mt-4 divide-y divide-rule-hairline">
          {batch.length === 0 ? <p className="text-sm text-ink-secondary">No batch payments in this run.</p> : null}
          {batch.map((m) => (
            <div
              key={`${m.txn_id}-${m.invoice_no}`}
              className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate font-mono text-sm font-medium text-ink">{m.invoice_no}</p>
                <p className="truncate text-xs text-ink-secondary">Txn {m.txn_id}</p>
              </div>
              <span className="shrink-0 font-mono text-sm font-semibold tabular-nums">
                {formatRupees(m.allocated_amount)}
              </span>
            </div>
          ))}
        </Card>
      ) : null}

      {tab === 'unmatched' ? (
        <Card className="mt-4 divide-y divide-rule-hairline">
          {unmatched.length === 0 ? <p className="text-sm text-ink-secondary">Nothing unmatched.</p> : null}
          {unmatched.map((u) => (
            <div key={u.txn_id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-sm font-medium text-ink">Txn {u.txn_id}</p>
                <Tag tone="warn">AI suggestion · 0.5</Tag>
              </div>
              <p className="mt-1 text-sm text-ink-secondary">{u.ai_suggestion_text}</p>
              {u.status === 'PENDING' ? (
                <div className="mt-2 flex gap-2">
                  <PrimaryButton className="px-3 py-1.5 text-sm" onClick={() => confirm(u.txn_id)}>
                    Confirm
                  </PrimaryButton>
                  <SecondaryButton className="px-3 py-1.5 text-sm" onClick={() => reject(u.txn_id)}>
                    Reject
                  </SecondaryButton>
                </div>
              ) : (
                <p className="mt-1 text-xs font-semibold uppercase text-ink-secondary">{u.status}</p>
              )}
            </div>
          ))}
        </Card>
      ) : null}

      <p className="mt-6 text-xs text-ink-secondary">Suggested by AI, confirmed by you. Math is deterministic.</p>
      <div className="mt-6 flex justify-end">
        <Link to="/supplier">
          <PrimaryButton>See the payer score</PrimaryButton>
        </Link>
      </div>
    </div>
  )
}
