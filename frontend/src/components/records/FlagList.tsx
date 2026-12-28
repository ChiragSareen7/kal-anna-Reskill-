import type { FlagOut, FlagSeverity } from '../../lib/contracts'
import { Stamp } from '../Stamp'
import { SourceToggle } from './SourceToggle'

const SEVERITY_ORDER: Record<FlagSeverity, number> = { HIGH: 0, MEDIUM: 1, INFO: 2 }
const SEVERITY_LABEL: Record<FlagSeverity, string> = { HIGH: 'HIGH', MEDIUM: 'REVIEW', INFO: 'INFO' }
const SEVERITY_KIND: Record<FlagSeverity, 'late' | 'review' | 'neutral'> = { HIGH: 'late', MEDIUM: 'review', INFO: 'neutral' }

function codeToTitle(code: string): string {
  return code
    .toLowerCase()
    .split('_')
    .map((w) => w[0]?.toUpperCase() + w.slice(1))
    .join(' ')
}

/** Flags sorted by severity (HIGH first), each stating its severity as
 * text on the stamp itself - never colour alone - with its own
 * plain-language message and a link to the source clause it came from. */
export function FlagList({ flags }: { flags: FlagOut[] }) {
  if (flags.length === 0) {
    return <p className="text-sm text-ink-secondary">No flags raised on this contract.</p>
  }

  const sorted = [...flags].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])

  return (
    <div className="space-y-3">
      {sorted.map((flag, i) => (
        <div key={`${flag.code}-${i}`} className="rounded-[3px] border border-rule-hairline bg-paper-sheet p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Stamp kind={SEVERITY_KIND[flag.severity]} text={SEVERITY_LABEL[flag.severity]} />
            <span className="font-mono text-[10px] uppercase tracking-wide text-ink-muted">{codeToTitle(flag.code)}</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink">{flag.message}</p>
          {flag.source_text ? <SourceToggle clauseRef={flag.clause_ref} sourceText={flag.source_text} /> : null}
        </div>
      ))}
    </div>
  )
}
