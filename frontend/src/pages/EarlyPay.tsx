import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, type AtRiskResponse, type EarlyPayPreviewResponse } from '../lib/api'
import { HERO_BUYER_GSTIN, useDemo } from '../app/DemoContext'
import { Card, PrimaryButton } from '../components/ui'
import { formatRupeesSigned, formatRupees } from '../lib/format'

export function EarlyPay() {
  const navigate = useNavigate()
  const { setPayoutSelection } = useDemo()
  const [atRisk, setAtRisk] = useState<AtRiskResponse | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [preview, setPreview] = useState<EarlyPayPreviewResponse | null>(null)

  useEffect(() => {
    api.cfoAtRisk(HERO_BUYER_GSTIN).then((data) => {
      setAtRisk(data)
      setSelected(new Set(data.items.slice(0, 3).map((i) => i.invoice_no)))
    })
  }, [])

  useEffect(() => {
    if (selected.size === 0) {
      setPreview(null)
      return
    }
    api.earlyPayPreview(Array.from(selected)).then(setPreview)
  }, [selected])

  if (!atRisk) return <p className="py-10 text-center text-ink-secondary">Loading…</p>

  function toggle(invoiceNo: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(invoiceNo)) next.delete(invoiceNo)
      else next.add(invoiceNo)
      return next
    })
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl text-ink">Early-pay simulator</h1>
      <p className="mt-1 text-ink-secondary">
        This is a timing deferral, not permanent tax savings. We show the net, including when it's negative.
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_320px]">
        <Card className="divide-y divide-rule-hairline">
          {atRisk.items.map((item) => (
            <label key={item.invoice_no} className="flex cursor-pointer items-center gap-3 py-3 first:pt-0 last:pb-0">
              <input
                type="checkbox"
                checked={selected.has(item.invoice_no)}
                onChange={() => toggle(item.invoice_no)}
                className="h-4 w-4 accent-ink"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-sm font-medium text-ink">{item.invoice_no}</p>
                <p className="truncate text-xs text-ink-secondary">{item.supplier_name}</p>
              </div>
              <span className="font-mono text-sm font-semibold tabular-nums">{formatRupees(item.amount)}</span>
            </label>
          ))}
        </Card>

        <div className="space-y-4">
          <Card>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">Net benefit</p>
            <p
              className={`mt-1 font-mono text-3xl font-bold tabular-nums ${preview && preview.total_net_benefit < 0 ? 'text-down' : 'text-up'}`}
            >
              {preview ? formatRupeesSigned(preview.total_net_benefit) : '—'}
            </p>
          </Card>
          {preview ? (
            <Card className="space-y-1.5 text-sm">
              <Row label="Tax deferred avoided" value={sum(preview, 'avoided_timing_cost')} />
              <Row label="Section 16 interest avoided" value={sum(preview, 'avoided_s16_interest')} />
              <Row label="Financing cost" value={-sum(preview, 'financing_cost')} />
              <Row label="SaaS fee" value={-sum(preview, 'saas_fee')} />
            </Card>
          ) : null}
          <Card className="bg-brand/5">
            <p className="font-mono text-xs text-cobalt">
              net = avoided timing cost + avoided s.16 interest − (financing cost + SaaS fee)
            </p>
          </Card>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <PrimaryButton
          disabled={selected.size === 0}
          onClick={() => {
            setPayoutSelection(Array.from(selected))
            navigate('/payout')
          }}
        >
          Continue to payout
        </PrimaryButton>
      </div>
    </div>
  )
}

function sum(preview: EarlyPayPreviewResponse, key: keyof EarlyPayPreviewResponse['previews'][number]): number {
  return preview.previews.reduce((acc, p) => acc + (p[key] as number), 0)
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between">
      <span className="text-ink-secondary">{label}</span>
      <span className="font-mono font-medium">{formatRupeesSigned(value)}</span>
    </div>
  )
}
