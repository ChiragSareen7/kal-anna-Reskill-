import { useEffect, useState } from 'react'
import { api, ApiError, type BuyerScoreWithHistogram, type Buyer } from '../lib/api'
import { HERO_BUYER_GSTIN } from '../app/DemoContext'
import { Card, PrimaryButton, Tag, AsOfNote, Banner } from '../components/ui'
import { AiInsightsCard } from '../components/AiInsightsCard'
import { ScoreDial } from '../components/ScoreDial'
import { formatPercent, scoreBandLabel } from '../lib/format'

export function PrePoCheck() {
  const [gstin, setGstin] = useState(HERO_BUYER_GSTIN)
  const [buyers, setBuyers] = useState<Buyer[]>([])
  const [result, setResult] = useState<BuyerScoreWithHistogram | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.buyers().then(setBuyers)
  }, [])

  async function check() {
    setLoading(true)
    setResult(null)
    setNotFound(false)
    try {
      const data = await api.buyerScore(gstin.trim())
      setResult(data)
    } catch (e) {
      if (e instanceof ApiError) setNotFound(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-ink">Check a buyer before you accept the PO</h1>
      <p className="mt-1 text-ink-soft">
        Enter the buyer's GSTIN, or pick a known one. Try an unknown GSTIN to see the honest "not enough data" state.
      </p>

      <div className="mt-6 flex gap-2">
        <input className="input mt-0 flex-1" value={gstin} onChange={(e) => setGstin(e.target.value)} />
        <PrimaryButton onClick={check} disabled={loading}>
          {loading ? 'Checking…' : 'Check'}
        </PrimaryButton>
      </div>

      {buyers.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {buyers.map((b) => (
            <button
              key={b.gstin}
              onClick={() => setGstin(b.gstin)}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-ink-soft transition hover:border-white/20 hover:text-ink"
            >
              {b.name}
            </button>
          ))}
        </div>
      ) : null}

      {notFound ? (
        <div className="mt-6">
          <Banner tone="warn">
            Not enough verified data. A score becomes available once a buyer has at least 3 suppliers sharing data.
          </Banner>
        </div>
      ) : null}

      {result ? (
        <>
          <Card className="mt-6 flex flex-col items-center text-center">
            <h2 className="font-display text-xl font-bold">{result.score.buyer_name}</h2>
            <ScoreDial score={result.score.score} label={scoreBandLabel(result.score.band)} />
            <Tag tone={result.score.confidence === 'ESTABLISHED' ? 'up' : 'warn'}>{result.score.confidence}</Tag>
            {result.score.pct_within_45 != null ? (
              <p className="mt-3 text-sm text-ink-soft">
                {formatPercent(result.score.pct_within_45)} of invoices paid within 45 days
              </p>
            ) : null}
            <div className="mt-3">
              <AsOfNote asOf={result.score.as_of} />
            </div>
          </Card>
          {result.insights.length ? (
            <div className="mt-4">
              <AiInsightsCard insights={result.insights} />
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
