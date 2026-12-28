import { ExternalLink, Printer } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  api,
  ApiError,
  type Buyer,
  type DisputeActor,
  type DisputeDetail,
  type DisputeEventType,
  type DisputeSummary,
  type Supplier,
} from '../lib/api'
import { Card, SecondaryButton } from '../components/ui'
import { formatDate } from '../lib/format'

type Owner = { gstin: string; name: string }

const EVENT_TYPES: DisputeEventType[] = ['RAISED', 'RESPONSE', 'EVIDENCE_ADDED', 'MEETING', 'PAYMENT', 'ESCALATED', 'CLOSED']
const MAX_TEXT_LENGTH = 500

const ACTOR_STYLE: Record<DisputeActor, string> = {
  SUPPLIER: 'text-emerald',
  BUYER: 'text-cobalt',
}

const STATUS_STAMP_CLASS: Record<DisputeSummary['status'], string> = {
  OPEN: 'border-cobalt/30 bg-cobalt/10 text-cobalt',
  ESCALATED: 'border-ochre/30 bg-ochre-bg text-ochre',
  CLOSED: 'border-emerald/30 bg-emerald-bg text-emerald',
}

function formatTimestamp(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function EscalationCard() {
  return (
    <Card className="print:hidden">
      <h2 className="eyebrow">How to Escalate</h2>
      <p className="mt-1 text-sm text-ink-secondary">
        Two government routes exist for an MSME payment dispute. Neither guarantees a particular outcome or timeline -
        they describe the process, not the result.
      </p>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <h3 className="font-display text-base text-ink">A. MSME Samadhaan Portal</h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-sm leading-relaxed text-ink-secondary">
            <li>File an online reference at the MSME Samadhaan portal, citing the invoice(s) and your Udyam registration.</li>
            <li>The reference is typically routed to the Micro and Small Enterprise Facilitation Council (MSEFC) for your state.</li>
            <li>The Council may attempt conciliation between both parties first.</li>
            <li>If conciliation doesn't resolve it, the matter may go to arbitration under the Arbitration and Conciliation Act.</li>
          </ol>
        </div>
        <div>
          <h3 className="font-display text-base text-ink">B. Online Dispute Resolution (ODR)</h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-sm leading-relaxed text-ink-secondary">
            <li>Some facilitation councils and private platforms now offer an online ODR track as an alternative to in-person hearings.</li>
            <li>Evidence (invoices, this shared timeline, bank records) is usually submitted digitally.</li>
            <li>A neutral conciliator or arbitrator is assigned to hear both sides.</li>
            <li>Any resulting award can be enforced the same way as a court decree, once the process is final.</li>
          </ol>
        </div>
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-muted">
        <ExternalLink size={12} /> Check the official portal for current steps.
      </p>
    </Card>
  )
}

function AddEventForm({
  disputeId,
  lastEventTimestamp,
  onAdded,
}: {
  disputeId: string
  lastEventTimestamp: string | null
  onAdded: (detail: DisputeDetail) => void
}) {
  const [actor, setActor] = useState<DisputeActor>('SUPPLIER')
  const [type, setType] = useState<DisputeEventType>('RESPONSE')
  const [timestamp, setTimestamp] = useState('')
  const [text, setText] = useState('')
  const [attachmentRef, setAttachmentRef] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const lastDate = lastEventTimestamp ? new Date(lastEventTimestamp) : null
  const chosenDate = timestamp ? new Date(timestamp) : null
  const isBeforeLastEvent = !!(chosenDate && lastDate && chosenDate.getTime() < lastDate.getTime())
  const isTooLong = text.length > MAX_TEXT_LENGTH

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!timestamp) {
      setError('Pick a date and time for this event.')
      return
    }
    if (isBeforeLastEvent) {
      setError('This event is earlier than the most recent event on this timeline. Events must be added in chronological order.')
      return
    }
    if (isTooLong) {
      setError(`Event text is ${text.length} characters long; the limit is ${MAX_TEXT_LENGTH}.`)
      return
    }
    setBusy(true)
    try {
      const detail = await api.addDisputeEvent(disputeId, {
        timestamp: new Date(timestamp).toISOString().slice(0, 19),
        actor,
        type,
        text,
        attachment_ref: attachmentRef.trim() || null,
      })
      onAdded(detail)
      setText('')
      setAttachmentRef('')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not add that event.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="print:hidden">
      <h2 className="eyebrow">Add an Event</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-medium text-ink-secondary">Actor</span>
          <select className="input" value={actor} onChange={(e) => setActor(e.target.value as DisputeActor)}>
            <option value="SUPPLIER">Supplier</option>
            <option value="BUYER">Buyer</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-medium text-ink-secondary">Event type</span>
          <select className="input" value={type} onChange={(e) => setType(e.target.value as DisputeEventType)}>
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-medium text-ink-secondary">Date and time</span>
          <input
            className={`input ${isBeforeLastEvent ? 'border-vermilion' : ''}`}
            type="datetime-local"
            value={timestamp}
            onChange={(e) => setTimestamp(e.target.value)}
          />
          {isBeforeLastEvent ? (
            <span className="mt-1 block text-xs text-vermilion">Earlier than the most recent event - pick a later time.</span>
          ) : null}
        </label>
        <label className="block sm:col-span-2">
          <span className="flex items-center justify-between text-xs font-medium text-ink-secondary">
            <span>What happened</span>
            <span className={isTooLong ? 'font-mono text-vermilion' : 'font-mono text-ink-muted'}>
              {text.length}/{MAX_TEXT_LENGTH}
            </span>
          </span>
          <textarea
            className="input min-h-[80px]"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX_TEXT_LENGTH + 50}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-medium text-ink-secondary">Attachment reference (optional)</span>
          <input
            className="input"
            placeholder="e.g. inspection-report.pdf"
            value={attachmentRef}
            onChange={(e) => setAttachmentRef(e.target.value)}
          />
        </label>
      </div>
      {error ? <p className="mt-2 text-xs font-medium text-vermilion">{error}</p> : null}
      <button
        type="submit"
        disabled={busy || isBeforeLastEvent || isTooLong}
        className="mt-3 rounded-[3px] bg-ink px-4 py-2 font-mono text-xs font-semibold text-paper-sheet disabled:opacity-40"
      >
        {busy ? 'Adding…' : 'Add event'}
      </button>
    </form>
  )
}

export function Disputes() {
  const [, setOwners] = useState<Owner[]>([])
  const [allDisputes, setAllDisputes] = useState<DisputeSummary[]>([])
  const [selectedId, setSelectedId] = useState<string>('')
  const [detail, setDetail] = useState<DisputeDetail | null>(null)
  const [names, setNames] = useState<Record<string, string>>({})
  const [asOf, setAsOf] = useState<string>('')

  useEffect(() => {
    api.config().then((c) => setAsOf(c.demo_as_of_date))
    Promise.all([api.buyers(), api.suppliers()]).then(([buyers, suppliers]: [Buyer[], Supplier[]]) => {
      const owners = [...buyers.map((b) => ({ gstin: b.gstin, name: b.name })), ...suppliers.map((s) => ({ gstin: s.gstin, name: s.name }))]
      setOwners(owners)
      setNames(Object.fromEntries(owners.map((o) => [o.gstin, o.name])))

      Promise.all(owners.map((o) => api.disputes(o.gstin))).then((lists) => {
        const merged = new Map<string, DisputeSummary>()
        for (const list of lists) {
          for (const d of list) merged.set(d.id, d)
        }
        const disputes = [...merged.values()]
        setAllDisputes(disputes)
        setSelectedId(disputes[0]?.id ?? '')
      })
    })
  }, [])

  useEffect(() => {
    if (!selectedId) return
    setDetail(null)
    api.disputeDetail(selectedId).then(setDetail)
  }, [selectedId])

  const selectedSummary = useMemo(() => allDisputes.find((d) => d.id === selectedId), [allDisputes, selectedId])

  function refresh(updated: DisputeDetail) {
    setDetail(updated)
    setAllDisputes((prev) =>
      prev.map((d) =>
        d.id === updated.id
          ? { ...d, status: updated.status, days_open: updated.days_open, days_since_last_event: updated.days_since_last_event, event_count: updated.events.length }
          : d,
      ),
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="font-display text-4xl text-ink">Shared Dispute Timeline</h1>
          <p className="mt-1 text-ink-secondary">One timeline, both parties, the same events - nothing shown to one side only.</p>
        </div>
        <select
          className="input mt-0 w-72"
          aria-label="Dispute"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          {allDisputes.map((d) => (
            <option key={d.id} value={d.id}>
              {d.subject}
            </option>
          ))}
        </select>
      </div>

      {!detail || !selectedSummary ? (
        <p className="py-10 text-center text-ink-secondary print:hidden">Loading…</p>
      ) : (
        <>
          <Card className="mt-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="eyebrow">
                  {names[detail.supplier_gstin] ?? detail.supplier_gstin} vs. {names[detail.buyer_gstin] ?? detail.buyer_gstin}
                </p>
                <h2 className="mt-1 font-display text-xl text-ink">{detail.subject}</h2>
              </div>
              <span className={`rounded-[3px] border px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wide ${STATUS_STAMP_CLASS[detail.status]}`}>
                {detail.status}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs text-ink-muted">
              <span>Supplier: {names[detail.supplier_gstin] ?? detail.supplier_gstin}</span>
              <span>Buyer: {names[detail.buyer_gstin] ?? detail.buyer_gstin}</span>
              <span>Days open: {detail.days_open}</span>
              <span>Last activity: {detail.days_since_last_event}d ago</span>
            </div>
          </Card>

          <Card className="mt-4">
            <div className="flex items-center justify-between print:hidden">
              <h2 className="eyebrow">Timeline ({detail.events.length} events)</h2>
              <SecondaryButton onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-1.5 text-xs">
                <Printer size={13} /> Print or save timeline
              </SecondaryButton>
            </div>
            <ol className="mt-4 space-y-0">
              {detail.events.map((event, i) => (
                <li key={i} className="flex gap-4 border-l-2 border-rule-hairline py-3 pl-4 first:pt-0 last:border-l-transparent last:pb-0">
                  <div className="w-20 shrink-0">
                    <p className={`font-mono text-xs font-bold uppercase tracking-wide ${ACTOR_STYLE[event.actor]}`}>{event.actor}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-ink-muted">{event.type.replaceAll('_', ' ')}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[11px] text-ink-muted">{formatTimestamp(event.timestamp)}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink">{event.text}</p>
                    {event.attachment_ref ? (
                      <p className="mt-0.5 font-mono text-[10px] text-cobalt">📎 {event.attachment_ref}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <div className="mt-4">
            <Card>
              <AddEventForm
                disputeId={detail.id}
                lastEventTimestamp={detail.events.at(-1)?.timestamp ?? null}
                onAdded={refresh}
              />
            </Card>
          </div>

          <div className="mt-4">
            <EscalationCard />
          </div>

          <p className="mt-4 text-xs text-ink-muted print:hidden">As of {asOf ? formatDate(asOf) : '…'} (the frozen demo date, not today's real date).</p>
        </>
      )}
    </div>
  )
}
