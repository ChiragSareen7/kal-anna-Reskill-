import { useEffect, useState } from 'react'
import { api, type AtRiskResponse, type BuyerScore } from '../lib/api'
import { HERO_BUYER_GSTIN, useDemo } from '../app/DemoContext'
import { VernierGauge } from '../components/VernierGauge'
import { Stamp } from '../components/Stamp'
import { Card, PrimaryButton } from '../components/ui'
import { formatRupees, stampForBand } from '../lib/format'

export function Badge() {
  const { scoreBeforePayout } = useDemo()
  const [after, setAfter] = useState<BuyerScore | null>(null)
  const [atRisk, setAtRisk] = useState<AtRiskResponse | null>(null)

  useEffect(() => {
    api.buyerScore(HERO_BUYER_GSTIN).then((d) => setAfter(d.score))
    api.cfoAtRisk(HERO_BUYER_GSTIN).then(setAtRisk)
  }, [])

  function downloadForm26() {
    if (!atRisk) return
    const rows = [
      ['Invoice No', 'Supplier', 'Amount', 'Scope', 'Disallowable (if unpaid at year end)'],
      ...atRisk.items
        .filter((i) => i.scope_flag === 'INCLUDE')
        .map((i) => [i.invoice_no, i.supplier_name, i.amount.toFixed(2), i.scope_flag, i.amount.toFixed(2)]),
    ]
    const csv = rows.map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'form26-item33-preview.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const improved = scoreBeforePayout && after ? after.score > scoreBeforePayout.score : false

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl text-ink">Score update</h1>
      <p className="mt-1 text-ink-secondary">
        Suppliers get paid faster. Buyers get a score. Kal Aana makes "kal aana" expensive.
      </p>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <Card className="flex flex-col items-center">
          <p className="eyebrow">Before</p>
          <div className="mt-4 w-full max-w-xs">
            <VernierGauge score={scoreBeforePayout?.score ?? 540} />
          </div>
        </Card>
        <Card className="flex flex-col items-center">
          <p className="eyebrow">After</p>
          {after ? (
            <div className="mt-4 w-full max-w-xs">
              <VernierGauge score={after.score} />
            </div>
          ) : (
            <p className="py-10 text-ink-muted">Loading…</p>
          )}
        </Card>
      </div>

      {improved ? (
        <div className="mt-6 flex justify-center">
          <Stamp kind="on-time" text="VERIFIED PROMPT PAYER" />
        </div>
      ) : after ? (
        <div className="mt-6 flex justify-center">
          <Stamp kind={stampForBand(after.band).kind} text={stampForBand(after.band).text} />
        </div>
      ) : null}

      <Card className="mt-6">
        <p className="font-display text-xl text-ink">Form No. 26, item 33 (preview)</p>
        <p className="mt-1 text-sm text-ink-secondary">
          Disallowable amount for invoices unpaid at year-end, and the interest, per supplier.
        </p>
        <div className="mt-4 flex justify-end">
          <PrimaryButton onClick={downloadForm26}>Export CSV</PrimaryButton>
        </div>
      </Card>

      {atRisk ? (
        <p className="mt-4 text-center font-mono text-xs text-ink-muted">
          Current at-risk total: {formatRupees(atRisk.total_at_risk_amount)}. Deferred this year:{' '}
          {formatRupees(atRisk.total_deferral_amount)}.
        </p>
      ) : null}
    </div>
  )
}
