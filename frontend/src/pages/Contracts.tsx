import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError, type Buyer, type Supplier } from '../lib/api'
import { contractsApi, type ContractListItem } from '../lib/contracts'
import { UploadZone } from '../components/records/UploadZone'
import { Stamp } from '../components/Stamp'
import { Card } from '../components/ui'
import { formatDate } from '../lib/format'

type Owner = { gstin: string; name: string }

const SEVERITY_STAMP: Record<ContractListItem['highest_severity'], { kind: 'late' | 'review' | 'on-time' | 'neutral'; text: string }> = {
  HIGH: { kind: 'late', text: 'HIGH' },
  MEDIUM: { kind: 'review', text: 'REVIEW' },
  INFO: { kind: 'on-time', text: 'CLEAR' },
  CLEAR: { kind: 'on-time', text: 'CLEAR' },
}

const MONTH_NAMES = [
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december',
]

/** Parses the parser's own "1 April 2026" date format into UTC date
 * parts - never through `new Date(string)`, whose loose parsing reads
 * such a string as local midnight, which then drifts a day when later
 * read back out in UTC (as `toISOString` always does). Keeping the whole
 * computation in UTC from parse to output avoids that drift entirely. */
function parseExtractedDate(value: string): { year: number; month: number; day: number } | null {
  const match = value.match(/(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})/)
  if (!match) return null
  const day = Number(match[1])
  const month = MONTH_NAMES.indexOf(match[2].toLowerCase())
  const year = Number(match[3])
  if (month === -1) return null
  return { year, month, day }
}

/** "12 months" + "1 April 2026" -> an approximate end date. Month/year
 * arithmetic only - good enough for a vault table, not a legal deadline
 * calculator. Returns null if either piece can't be parsed. */
function computeTermEnd(contractDate: string | null, term: string | null): string | null {
  if (!contractDate || !term) return null
  const parts = parseExtractedDate(contractDate)
  if (!parts) return null
  const match = term.match(/(\d+)\s*(day|week|month|year)/i)
  if (!match) return null
  const amount = Number(match[1])
  const unit = match[2].toLowerCase()

  const end = new Date(Date.UTC(parts.year, parts.month, parts.day))
  if (unit.startsWith('day')) end.setUTCDate(end.getUTCDate() + amount)
  else if (unit.startsWith('week')) end.setUTCDate(end.getUTCDate() + amount * 7)
  else if (unit.startsWith('month')) end.setUTCMonth(end.getUTCMonth() + amount)
  else if (unit.startsWith('year')) end.setUTCFullYear(end.getUTCFullYear() + amount)
  if (Number.isNaN(end.getTime())) return null
  return end.toISOString().slice(0, 10)
}

export function Contracts() {
  const navigate = useNavigate()
  const [owners, setOwners] = useState<Owner[]>([])
  const [selected, setSelected] = useState<string>('')
  const [contracts, setContracts] = useState<ContractListItem[] | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([api.buyers(), api.suppliers()]).then(([buyers, suppliers]: [Buyer[], Supplier[]]) => {
      const combined = [...buyers.map((b) => ({ gstin: b.gstin, name: b.name })), ...suppliers.map((s) => ({ gstin: s.gstin, name: s.name }))]
      setOwners(combined)
      setSelected(combined[0]?.gstin ?? '')
    })
  }, [])

  function reload(gstin: string) {
    setContracts(null)
    contractsApi.list(gstin).then(setContracts)
  }

  useEffect(() => {
    if (!selected) return
    reload(selected)
  }, [selected])

  async function handleFile(file: File) {
    setUploading(true)
    setUploadError(null)
    try {
      await contractsApi.upload(selected, file)
      reload(selected)
    } catch (e) {
      setUploadError(e instanceof ApiError ? e.message : 'Upload failed.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-ink">Contract Vault</h1>
          <p className="mt-1 text-ink-secondary">Upload a supply contract and get a rule-based, sourced read-out of its terms.</p>
        </div>
        <select
          className="input mt-0 w-64"
          aria-label="Contract owner"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          {owners.map((o) => (
            <option key={o.gstin} value={o.gstin}>
              {o.name}
            </option>
          ))}
        </select>
      </div>

      <Card className="mt-6">
        <h2 className="eyebrow">Upload a Contract</h2>
        <div className="mt-3">
          <UploadZone onFile={handleFile} busy={uploading} />
        </div>
        {uploadError ? <p className="mt-2 text-xs font-medium text-vermilion">{uploadError}</p> : null}
      </Card>

      <h2 className="mt-8 font-display text-2xl text-ink">Contracts on file ({contracts === null ? '…' : contracts.length})</h2>
      <Card className="mt-3 overflow-auto p-0">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="bg-paper-sheet text-ink-secondary">
            <tr>
              <th className="px-4 py-2 font-medium">Supplier</th>
              <th className="px-4 py-2 font-medium">Buyer</th>
              <th className="px-4 py-2 font-medium">Term end</th>
              <th className="px-4 py-2 font-medium">Flags</th>
              <th className="px-4 py-2 font-medium">Highest severity</th>
            </tr>
          </thead>
          <tbody>
            {contracts === null ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-ink-muted">
                  Loading…
                </td>
              </tr>
            ) : contracts.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-ink-muted">
                  No contracts uploaded yet for this owner.
                </td>
              </tr>
            ) : (
              contracts.map((c) => {
                const termEnd = computeTermEnd(c.contract_date, c.term)
                const stamp = SEVERITY_STAMP[c.highest_severity]
                const flagTotal = c.stats.high + c.stats.medium + c.stats.info
                return (
                  <tr
                    key={c.id}
                    onClick={() => navigate(`/contracts/${c.id}`)}
                    className="cursor-pointer border-t border-rule-hairline hover:bg-paper-inset"
                  >
                    <td className="px-4 py-2.5 text-ink">{c.supplier ?? '—'}</td>
                    <td className="px-4 py-2.5 text-ink-secondary">{c.buyer ?? '—'}</td>
                    <td className="px-4 py-2.5 font-mono text-ink-secondary">{termEnd ? formatDate(termEnd) : '—'}</td>
                    <td className="px-4 py-2.5 font-mono text-ink">{flagTotal}</td>
                    <td className="px-4 py-2.5">
                      <Stamp kind={stamp.kind} text={stamp.text} />
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </Card>

      <p className="mt-4 text-xs leading-relaxed text-ink-muted">
        Parsed by rules, not a model. Every field and flag points back to the exact sentence it came from - this is not
        legal advice.
      </p>
    </div>
  )
}
