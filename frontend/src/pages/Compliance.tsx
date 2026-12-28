import { Calendar, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api, ApiError, type Buyer, type ComplianceItemOut, type ComplianceResponse, type Supplier } from '../lib/api'
import { DayCliffBar } from '../components/DayCliffBar'
import { Stamp } from '../components/Stamp'
import { Card } from '../components/ui'
import { formatDate } from '../lib/format'

type Owner = { gstin: string; name: string }

const STATUS_DOT: Record<ComplianceItemOut['status'], string> = {
  OK: 'bg-emerald',
  DUE_SOON: 'bg-ochre',
  OVERDUE: 'bg-vermilion',
  DONE: 'bg-ink-muted',
}

function stampForStatus(status: ComplianceItemOut['status']): { kind: 'late' | 'on-time' | 'review' | 'neutral'; text: string } {
  switch (status) {
    case 'OK':
      return { kind: 'on-time', text: 'ON TRACK' }
    case 'DUE_SOON':
      return { kind: 'review', text: 'DUE SOON' }
    case 'OVERDUE':
      return { kind: 'late', text: 'OVERDUE' }
    case 'DONE':
      return { kind: 'neutral', text: 'DONE' }
  }
}

function MonthStrip({ data }: { data: ComplianceResponse }) {
  const asOf = new Date(data.as_of + 'T00:00:00')
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(asOf.getFullYear(), asOf.getMonth() + i, 1)
    return { year: d.getFullYear(), month: d.getMonth(), label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }) }
  })

  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
      {months.map((m) => {
        const itemsInMonth = data.items.filter((it) => {
          const d = new Date(it.due_date + 'T00:00:00')
          return d.getFullYear() === m.year && d.getMonth() === m.month
        })
        return (
          <div key={`${m.year}-${m.month}`} className="rounded-[3px] border border-rule-hairline bg-paper-sheet px-2 py-2.5 text-center">
            <p className="font-mono text-[10px] uppercase tracking-wide text-ink-muted">{m.label}</p>
            <div className="mt-1.5 flex min-h-[10px] flex-wrap items-center justify-center gap-1">
              {itemsInMonth.map((it) => (
                <span
                  key={it.id}
                  title={`${it.title} - ${it.status}`}
                  className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[it.status]}`}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function UploadControl({
  gstin,
  item,
  onUpdated,
}: {
  gstin: string
  item: ComplianceItemOut
  onUpdated: (item: ComplianceItemOut) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File) {
    setBusy(true)
    setError(null)
    try {
      const updated = await api.uploadComplianceDocument(gstin, item.id, file)
      onUpdated(updated)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Upload failed.')
    } finally {
      setBusy(false)
    }
  }

  async function handleMarkDone() {
    setBusy(true)
    setError(null)
    try {
      const updated = await api.markComplianceDone(gstin, item.id)
      onUpdated(updated)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not mark as done.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex items-center gap-2">
        {item.document_ref ? (
          <span className="font-mono text-[10px] text-ink-muted">{item.document_ref}</span>
        ) : !item.done ? (
          <button
            onClick={handleMarkDone}
            disabled={busy}
            className="font-mono text-[10px] font-semibold text-cobalt underline decoration-dotted underline-offset-2 disabled:opacity-50"
          >
            Mark done
          </button>
        ) : null}
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleFile(file)
            e.target.value = ''
          }}
        />
        <button
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="flex items-center gap-1.5 rounded-[3px] border border-rule-hairline bg-paper-inset px-2.5 py-1 font-mono text-[10px] font-semibold text-ink hover:border-ink disabled:opacity-50"
        >
          <Upload size={11} /> {busy ? 'Uploading…' : item.document_ref ? 'Replace' : 'Upload'}
        </button>
      </div>
      {error ? <p className="text-[10px] text-vermilion">{error}</p> : null}
    </div>
  )
}

export function Compliance() {
  const [owners, setOwners] = useState<Owner[]>([])
  const [selected, setSelected] = useState<string>('')
  const [data, setData] = useState<ComplianceResponse | null>(null)

  useEffect(() => {
    Promise.all([api.buyers(), api.suppliers()]).then(([buyers, suppliers]: [Buyer[], Supplier[]]) => {
      const combined = [...buyers.map((b) => ({ gstin: b.gstin, name: b.name })), ...suppliers.map((s) => ({ gstin: s.gstin, name: s.name }))]
      setOwners(combined)
      setSelected(combined[0]?.gstin ?? '')
    })
  }, [])

  useEffect(() => {
    if (!selected) return
    setData(null)
    api.compliance(selected).then(setData)
  }, [selected])

  const nextItem = data?.items.find((i) => i.id === data.next_due_item_id) ?? null

  function applyUpdate(updated: ComplianceItemOut) {
    setData((prev) => (prev ? { ...prev, items: prev.items.map((i) => (i.id === updated.id ? updated : i)) } : prev))
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-ink">Compliance Calendar</h1>
          <p className="mt-1 text-ink-secondary">Udyam, returns and certifications, tracked against the frozen demo date.</p>
        </div>
        <select className="input mt-0 w-64" value={selected} onChange={(e) => setSelected(e.target.value)}>
          {owners.map((o) => (
            <option key={o.gstin} value={o.gstin}>
              {o.name}
            </option>
          ))}
        </select>
      </div>

      {!data ? (
        <p className="py-10 text-center text-ink-secondary">Loading…</p>
      ) : (
        <>
          <Card className="mt-6">
            <h2 className="eyebrow">Next 12 Months</h2>
            <div className="mt-4">
              <MonthStrip data={data} />
            </div>
          </Card>

          <Card className="mt-4">
            <div className="flex items-center justify-between">
              <h2 className="eyebrow">Next Item Due</h2>
              <a
                href={api.complianceCalendarUrl(selected)}
                className="flex items-center gap-1.5 rounded-[3px] border border-rule-hairline bg-paper-inset px-3 py-1.5 font-mono text-[11px] font-semibold text-ink hover:border-ink"
              >
                <Calendar size={13} /> Add to calendar (.ics)
              </a>
            </div>
            {nextItem ? (
              <div className="mt-4">
                <p className="font-display text-lg text-ink">{nextItem.title}</p>
                <div className="mt-3 max-w-md">
                  <DayCliffBar
                    avgDays={Math.max(0, data.due_soon_days - nextItem.days_until_due)}
                    legalCapDays={data.due_soon_days}
                    maxDays={data.due_soon_days * 2}
                    capLabel="Due Soon Threshold"
                    valueLabel={() => {
                      const n = Math.abs(nextItem.days_until_due)
                      const unit = n === 1 ? 'Day' : 'Days'
                      return nextItem.days_until_due < 0 ? `Overdue by ${n} ${unit}` : `Due in ${n} ${unit}`
                    }}
                    overLabel={(d) => `${d}d past the due-soon threshold`}
                    underLabel={(d) => `${d}d before the due-soon threshold`}
                  />
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-secondary">Everything for this owner is marked done.</p>
            )}
          </Card>

          <h2 className="mt-8 font-display text-2xl text-ink">Document vault ({data.items.length})</h2>
          <Card className="mt-3 p-0">
            <ul className="divide-y divide-rule-hairline">
              {data.items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="eyebrow text-ink-muted">{item.type.replaceAll('_', ' ')}</span>
                      <Stamp kind={stampForStatus(item.status).kind} text={stampForStatus(item.status).text} />
                    </div>
                    <p className="mt-1 text-sm font-medium text-ink">{item.title}</p>
                    <p className="font-mono text-[11px] text-ink-muted">Due {formatDate(item.due_date)}</p>
                  </div>
                  <UploadControl gstin={selected} item={item} onUpdated={applyUpdate} />
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  )
}
