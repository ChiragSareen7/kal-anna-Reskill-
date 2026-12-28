import { Printer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { contractsApi, type ContractDetail, type ExtractedFieldOut } from '../lib/contracts'
import { LedgerSheet, type LedgerSheetRow } from '../components/records/LedgerSheet'
import { FlagList } from '../components/records/FlagList'
import { ObligationSplit } from '../components/records/ObligationSplit'
import { ClauseTimeline } from '../components/records/ClauseTimeline'
import { Stamp } from '../components/Stamp'
import { Card, SecondaryButton } from '../components/ui'
import { formatRupees } from '../lib/format'

const OVERALL_STAMP: Record<'HIGH' | 'REVIEW' | 'CLEAR', { kind: 'late' | 'review' | 'on-time'; text: string }> = {
  HIGH: { kind: 'late', text: 'HIGH' },
  REVIEW: { kind: 'review', text: 'REVIEW' },
  CLEAR: { kind: 'on-time', text: 'CLEAR' },
}

function overallRisk(flags: ContractDetail['extraction']['flags']): 'HIGH' | 'REVIEW' | 'CLEAR' {
  if (flags.some((f) => f.severity === 'HIGH')) return 'HIGH'
  if (flags.some((f) => f.severity === 'MEDIUM')) return 'REVIEW'
  return 'CLEAR'
}

function displayPaymentTerms(value: unknown): string {
  const v = value as { days: number; trigger: string }
  const triggerLabel = v.trigger === 'invoice' ? 'invoice date' : v.trigger === 'acceptance' ? 'acceptance date' : 'an unspecified event'
  return `${v.days} days from the ${triggerLabel}`
}

function displayInterest(value: unknown): string {
  const v = value as { rate_pct: number; period: string }
  return `${v.rate_pct}% per ${v.period}`
}

function displayPenalties(value: unknown): string {
  const v = value as { present: boolean; capped: boolean }
  return v.present ? (v.capped ? 'Present, capped' : 'Present, uncapped') : 'Not found'
}

function displayPrice(value: unknown): string {
  return formatRupees(value as number)
}

function displayPriceChange(value: unknown): string {
  return value === 'unilateral' ? 'Unilateral - can change without the other party’s consent' : 'Requires mutual written consent'
}

function displayBool(value: unknown): string {
  return value ? 'Yes' : 'No'
}

export function ContractCard() {
  const { id } = useParams<{ id: string }>()
  const [data, setData] = useState<ContractDetail | null>(null)
  const [error, setError] = useState<string | null>(null)

  function reload() {
    if (!id) return
    contractsApi.detail(id).then(setData).catch(() => setError('Could not load this contract.'))
  }

  useEffect(() => {
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  async function handleCorrect(fieldName: string, correctedValue: string, note: string) {
    if (!id) return
    const updated = await contractsApi.addCorrection(id, fieldName, correctedValue, note || undefined)
    setData(updated)
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 text-center text-ink-secondary sm:px-6 lg:px-8">{error}</div>
    )
  }
  if (!data) {
    return <div className="mx-auto max-w-3xl px-4 py-10 text-center text-ink-secondary sm:px-6 lg:px-8">Loading…</div>
  }

  const { extraction, corrections } = data
  const risk = overallRisk(extraction.flags)
  const stamp = OVERALL_STAMP[risk]

  const fieldRows: LedgerSheetRow[] = [
    { key: 'buyer_party', label: 'Buyer', field: extraction.buyer_party },
    { key: 'supplier_party', label: 'Supplier', field: extraction.supplier_party },
    { key: 'contract_date', label: 'Contract date', field: extraction.contract_date },
    { key: 'scope', label: 'Scope', field: extraction.scope },
    { key: 'term', label: 'Term', field: extraction.term },
    { key: 'price', label: 'Price (excluding GST)', field: extraction.price, display: displayPrice },
    { key: 'price_change_clause', label: 'Price-change clause', field: extraction.price_change_clause, display: displayPriceChange },
    { key: 'payment_terms', label: 'Payment terms', field: extraction.payment_terms, display: displayPaymentTerms },
    { key: 'interest_on_delay', label: 'Interest on delay', field: extraction.interest_on_delay, display: displayInterest },
    { key: 'penalties', label: 'Penalties', field: extraction.penalties, display: displayPenalties },
    { key: 'delivery_timeline', label: 'Delivery timeline', field: extraction.delivery_timeline },
    { key: 'termination_notice', label: 'Termination notice', field: extraction.termination_notice },
    { key: 'governing_law', label: 'Governing law', field: extraction.governing_law },
    { key: 'dispute_resolution', label: 'Dispute resolution', field: extraction.dispute_resolution },
    { key: 'signatures_present', label: 'Signatures present', field: extraction.signatures_present, display: displayBool },
  ]

  const paymentDays =
    extraction.payment_terms.confidence !== 'MISSING' ? (extraction.payment_terms.value as { days: number }).days : null

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Stamp kind={stamp.kind} text={stamp.text} />
          <div className="min-w-0">
            <h1 className="break-words font-display text-3xl text-ink">{data.filename}</h1>
            <p className="font-mono text-xs text-ink-muted">Uploaded {new Date(data.uploaded_at).toLocaleString('en-IN')}</p>
          </div>
        </div>
        <SecondaryButton onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-1.5 text-xs print:hidden">
          <Printer size={13} /> Print contract card
        </SecondaryButton>
      </div>

      <Card className="mt-4">
        <h2 className="eyebrow">Plain-Language Summary</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink">{extraction.summary}</p>
      </Card>

      <div className="mt-3 rounded-[3px] border border-rule-strong bg-paper-inset px-4 py-3">
        <p className="text-xs font-medium leading-relaxed text-ink-secondary">
          Parsed by rules. Check the original document. This is not legal advice.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Card>
          <h2 className="eyebrow">Extracted Fields</h2>
          <div className="mt-3">
            <LedgerSheet rows={fieldRows} corrections={corrections} onCorrect={handleCorrect} />
          </div>
        </Card>
        <Card>
          <h2 className="eyebrow">Flags ({extraction.flags.length})</h2>
          <div className="mt-3">
            <FlagList flags={extraction.flags} />
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="eyebrow">Obligations</h2>
        <div className="mt-4">
          <ObligationSplit supplierObligations={extraction.supplier_obligations} buyerObligations={extraction.buyer_obligations} />
        </div>
      </Card>

      {extraction.requirements.length > 0 ? (
        <Card className="mt-6">
          <h2 className="eyebrow">Certifications &amp; Requirements</h2>
          <ul className="mt-3 space-y-2">
            {extraction.requirements.map((r: ExtractedFieldOut, i: number) => (
              <li key={i} className="text-sm leading-relaxed text-ink-secondary">
                {String(r.value)}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="mt-6">
        <h2 className="eyebrow">Clause Timeline</h2>
        <div className="mt-4">
          <ClauseTimeline
            contractDate={extraction.contract_date.value as string | null}
            paymentDays={paymentDays}
            deliveryTimeline={extraction.delivery_timeline.value as string | null}
            terminationNotice={extraction.termination_notice.value as string | null}
          />
        </div>
      </Card>
    </div>
  )
}
