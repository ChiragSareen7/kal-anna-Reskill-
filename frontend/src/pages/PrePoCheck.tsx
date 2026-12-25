import { useState } from 'react'
import { api, ApiError, type BuyerScoreWithHistogram } from '../lib/api'
import { HERO_BUYER_GSTIN } from '../app/DemoContext'
import { Card, PrimaryButton, Tag, AsOfNote, Banner } from '../components/ui'
import { ScoreDial } from '../components/ScoreDial'
import { formatPercent, scoreBandLabel } from '../lib/format'

export function PrePoCheck() {
  const [gstin, setGstin] = useState(HERO_BUYER_GSTIN)
  const [result, setResult] = useState<BuyerScoreWithHistogram | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [loading, setLoading] = useState(false)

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
    <div className="mx-auto max-w-2xl py-6">
      <h1 className="font-display text-3xl font-bold text-ink">Check a buyer before you accept the PO</h1>
      <p className="mt-1 text-ink-soft">Enter the buyer's GSTIN. Try the hero GSTIN, or any other one.</p>

      <div className="mt-6 flex gap-2">
        <input className="input mt-0 flex-1" value={gstin} onChange={(e) => setGstin(e.target.value)} />
        <PrimaryButton onClick={check} disabled={loading}>
          {loading ? 'Checking…' : 'Check'}
        </PrimaryButton>
      </div>

      {notFound ? (
        <div className="mt-6">
          <Banner tone="amber">
            Not enough verified data. A score becomes available once a buyer has at least 3 suppliers sharing data.
          </Banner>
        </div>
      ) : null}

      {result ? (
        <Card className="mt-6 flex flex-col items-center text-center">
          <h2 className="font-display text-xl font-bold">{result.score.buyer_name}</h2>
          <ScoreDial score={result.score.score} label={scoreBandLabel(result.score.band)} />
          <Tag tone={result.score.confidence === 'ESTABLISHED' ? 'green' : 'amber'}>{result.score.confidence}</Tag>
          {result.score.pct_within_45 != null ? (
            <p className="mt-3 text-sm text-ink-soft">
              {formatPercent(result.score.pct_within_45)} of invoices paid within 45 days
            </p>
          ) : null}
          <div className="mt-3">
            <AsOfNote asOf={result.score.as_of} />
          </div>
        </Card>
      ) : null}
    </div>
  )
}
