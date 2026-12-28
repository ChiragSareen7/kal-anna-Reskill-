import { useState } from 'react'

/** A "view source" toggle: shows the exact sentence a value was extracted
 * from, so nothing on a Contract Card is ever a bare claim with no
 * evidence behind it. */
export function SourceToggle({ clauseRef, sourceText }: { clauseRef: string; sourceText: string }) {
  const [open, setOpen] = useState(false)
  if (!sourceText) return null

  return (
    <div className="mt-1.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="font-mono text-[10px] font-semibold text-cobalt underline decoration-dotted underline-offset-2 print:hidden"
        aria-expanded={open}
      >
        {open ? 'Hide source' : 'View source'}
        {clauseRef ? ` (${clauseRef})` : ''}
      </button>
      {/* Always visible when printed, regardless of the on-screen toggle state - a printed card should carry its evidence. */}
      <blockquote
        className={`mt-1.5 border-l-2 border-rule-strong bg-paper-inset px-3 py-2 text-xs italic leading-relaxed text-ink-secondary ${open ? 'block' : 'hidden print:block'}`}
      >
        &ldquo;{sourceText}&rdquo;
      </blockquote>
    </div>
  )
}
