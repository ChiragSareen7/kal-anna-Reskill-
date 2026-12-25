import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type PayoutResponse } from '../lib/api'
import { HERO_BUYER_GSTIN, useDemo } from '../app/DemoContext'
import { Card, PrimaryButton } from '../components/ui'
import { formatRupees } from '../lib/format'

export function Payout() {
  const { payoutSelection, setScoreBeforePayout } = useDemo()
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState<PayoutResponse | null>(null)

  async function confirm() {
    setProcessing(true)
    const before = await api.buyerScore(HERO_BUYER_GSTIN)
    setScoreBeforePayout(before.score)
    const r = await api.simulatePayout(payoutSelection)
    setResult(r)
    setProcessing(false)
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl text-ink">NBFC payout</h1>
      <p className="mt-1 text-ink-secondary">SIMULATED. No money moves.</p>

      <Card className="mt-6">
        <p className="font-display font-semibold">Summary</p>
        <p className="mt-2 text-sm text-ink-secondary">{payoutSelection.length} invoice(s) · Partner NBFC (Demo)</p>

        {!result ? (
          <div className="mt-5">
            {processing ? (
              <div>
                <p className="text-sm text-ink-secondary">Processing…</p>
                <div className="mt-2 h-1.5 w-full animate-pulse rounded-full bg-brand/40" />
              </div>
            ) : (
              <PrimaryButton onClick={confirm} disabled={payoutSelection.length === 0}>
                Confirm and pay
              </PrimaryButton>
            )}
          </div>
        ) : (
          <div className="mt-5 rounded-md bg-up/10 p-4">
            <p className="font-display font-semibold text-up">Success</p>
            <p className="mt-1 text-sm text-ink">{result.message}</p>
            <p className="mt-1 font-mono text-sm font-semibold">{formatRupees(result.total_amount)} settled</p>
          </div>
        )}
      </Card>

      {result ? (
        <div className="mt-6 flex justify-end">
          <Link to="/badge">
            <PrimaryButton>See the score update</PrimaryButton>
          </Link>
        </div>
      ) : null}
    </div>
  )
}
