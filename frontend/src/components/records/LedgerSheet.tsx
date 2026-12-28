import { useState } from 'react'
import type { ContractCorrectionOut, ExtractedFieldOut } from '../../lib/contracts'
import { SourceToggle } from './SourceToggle'

const CONFIDENCE_LABEL: Record<ExtractedFieldOut['confidence'], string> = {
  HIGH: 'High confidence',
  MEDIUM: 'Medium confidence',
  LOW: 'Low confidence',
  MISSING: 'Not found',
}

const CONFIDENCE_CLASS: Record<ExtractedFieldOut['confidence'], string> = {
  HIGH: 'text-emerald',
  MEDIUM: 'text-cobalt',
  LOW: 'text-ochre',
  MISSING: 'text-ink-muted',
}

export interface LedgerSheetRow {
  key: string
  label: string
  field: ExtractedFieldOut
  display?: (value: unknown) => string
}

function RowCorrection({
  row,
  correction,
  onSubmit,
}: {
  row: LedgerSheetRow
  correction?: ContractCorrectionOut
  onSubmit?: (fieldName: string, correctedValue: string, note: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState('')
  const [note, setNote] = useState('')

  if (!onSubmit) return null

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="mt-1.5 font-mono text-[10px] font-semibold text-ink-muted underline decoration-dotted underline-offset-2 hover:text-ink print:hidden"
      >
        {correction ? 'Edit your correction' : 'Suggest a correction'}
      </button>
    )
  }

  return (
    <div className="mt-2 rounded-[3px] border border-rule-hairline bg-paper-inset p-2.5 print:hidden">
      <input
        className="input mt-0 text-xs"
        placeholder="Correct value"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <input
        className="input mt-1.5 text-xs"
        placeholder="Note (optional) - why is this different?"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="mt-1.5 flex gap-2">
        <button
          type="button"
          onClick={() => {
            if (!value.trim()) return
            onSubmit(row.key, value.trim(), note.trim())
            setEditing(false)
            setValue('')
            setNote('')
          }}
          className="rounded-[3px] bg-ink px-2.5 py-1 font-mono text-[10px] font-semibold text-paper-sheet"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="rounded-[3px] border border-rule-hairline px-2.5 py-1 font-mono text-[10px] font-semibold text-ink-secondary"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

/** The extracted fields rendered as a ledger sheet: one row per field,
 * each showing its confidence as text (never colour alone), a "view
 * source" toggle, and - if the user has corrected it - their correction
 * shown beside the parser's own value, never replacing it. */
export function LedgerSheet({
  rows,
  corrections = [],
  onCorrect,
}: {
  rows: LedgerSheetRow[]
  corrections?: ContractCorrectionOut[]
  onCorrect?: (fieldName: string, correctedValue: string, note: string) => void
}) {
  return (
    <div className="divide-y divide-rule-hairline">
      {rows.map((row) => {
        const correction = corrections.find((c) => c.field_name === row.key)
        const displayValue =
          row.field.confidence === 'MISSING' || row.field.value == null
            ? 'Not found in the document'
            : row.display
              ? row.display(row.field.value)
              : String(row.field.value)

        return (
          <div key={row.key} className="py-3.5 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <p className="eyebrow">{row.label}</p>
              <p className={`font-mono text-[10px] font-semibold uppercase tracking-wide ${CONFIDENCE_CLASS[row.field.confidence]}`}>
                {CONFIDENCE_LABEL[row.field.confidence]}
              </p>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-ink">{displayValue}</p>

            {correction ? (
              <div className="mt-2 rounded-[3px] border border-cobalt/30 bg-cobalt/5 px-3 py-2">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wide text-cobalt">Edited by you</p>
                <p className="mt-0.5 text-sm text-ink">{String(correction.corrected_value)}</p>
                {correction.note ? <p className="mt-0.5 text-xs text-ink-secondary">{correction.note}</p> : null}
              </div>
            ) : null}

            {row.field.source_text ? <SourceToggle clauseRef={row.field.clause_ref} sourceText={row.field.source_text} /> : null}
            <RowCorrection row={row} correction={correction} onSubmit={onCorrect} />
          </div>
        )
      })}
    </div>
  )
}
