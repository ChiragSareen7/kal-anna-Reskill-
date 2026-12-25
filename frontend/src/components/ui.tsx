import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { useState } from 'react'
import { GLOSSARY } from '../lib/format'

export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-[4px] border border-rule-hairline bg-paper-sheet p-6 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
      {...props}
    />
  )
}

export function PrimaryButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`rounded-[3px] bg-ink px-5 py-2.5 font-body font-semibold text-paper-sheet transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-offset disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-none ${className}`}
      {...props}
    />
  )
}

export function SecondaryButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`rounded-[3px] border border-ink bg-paper-sheet px-5 py-2.5 font-body font-semibold text-ink transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-offset-ink disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      {...props}
    />
  )
}

type Tone = 'up' | 'down' | 'warn' | 'brand' | 'neutral'

const TONE_CLASSES: Record<Tone, string> = {
  up: 'bg-emerald-bg text-emerald border-emerald/30',
  down: 'bg-vermilion-bg text-vermilion border-vermilion/30',
  warn: 'bg-ochre-bg text-ochre border-ochre/30',
  brand: 'bg-cobalt/10 text-cobalt border-cobalt/30',
  neutral: 'bg-paper-inset text-ink-secondary border-rule-hairline',
}

export function Tag({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-[3px] border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  )
}

export function GlossaryTerm({ term }: { term: keyof typeof GLOSSARY }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        className="cursor-help border-b border-dashed border-ink-muted font-medium text-ink"
        aria-describedby={`glossary-${term}`}
      >
        {term}
      </button>
      {open ? (
        <span
          id={`glossary-${term}`}
          role="tooltip"
          className="absolute bottom-full left-1/2 z-20 mb-2 w-56 -translate-x-1/2 rounded-[3px] border border-ink bg-ink px-3 py-2 text-xs font-normal leading-snug text-paper-sheet shadow-stack"
        >
          {GLOSSARY[term]}
        </span>
      ) : null}
    </span>
  )
}

export function AsOfNote({ asOf, methodHref = '/method' }: { asOf: string; methodHref?: string }) {
  return (
    <p className="font-mono text-xs text-ink-muted">
      As of {asOf}.{' '}
      <a href={methodHref} className="text-cobalt underline decoration-dotted underline-offset-2">
        View methodology
      </a>
    </p>
  )
}

export function Banner({ tone, children }: { tone: 'warn' | 'down' | 'brand'; children: ReactNode }) {
  const toneClasses: Record<string, string> = {
    warn: 'border-ochre/30 bg-ochre-bg text-ochre',
    down: 'border-vermilion/30 bg-vermilion-bg text-vermilion',
    brand: 'border-cobalt/30 bg-cobalt/10 text-cobalt',
  }
  return <div className={`rounded-[3px] border px-4 py-3 text-sm ${toneClasses[tone]}`}>{children}</div>
}

export function StatPill({ label, value, tone = 'neutral' }: { label: string; value: ReactNode; tone?: Tone }) {
  const dotClasses: Record<Tone, string> = {
    up: 'bg-emerald',
    down: 'bg-vermilion',
    warn: 'bg-ochre',
    brand: 'bg-cobalt',
    neutral: 'bg-ink-muted',
  }
  return (
    <div className="flex items-center gap-2">
      <span className={`h-1.5 w-1.5 rounded-full ${dotClasses[tone]}`} />
      <span className="text-xs text-ink-secondary">{label}</span>
      <span className="font-mono text-xs font-semibold text-ink">{value}</span>
    </div>
  )
}

/** A full-width accounting ledger strip: N columns divided by hairline
 * rules, inside a sheet frame with a 2px ink top rule - used for the top
 * KPI row on Control Center, Buyer Center, and the landing page's macro
 * stats strip. */
const STRIP_COLUMNS: Record<number, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-4',
}

export function LedgerStrip({
  children,
  columns,
  className = '',
}: {
  children: ReactNode
  columns: number
  className?: string
}) {
  return (
    <div
      className={`grid border-t-2 border-ink bg-paper-sheet ${STRIP_COLUMNS[columns] ?? 'grid-cols-1'} ${className}`}
    >
      {children}
    </div>
  )
}

export function LedgerStripItem({
  label,
  value,
  caption,
  tone = 'neutral',
}: {
  label: string
  value: ReactNode
  caption?: string
  tone?: Tone
}) {
  const valueTone: Record<Tone, string> = {
    up: 'text-emerald',
    down: 'text-vermilion',
    warn: 'text-ochre',
    brand: 'text-cobalt',
    neutral: 'text-ink',
  }
  return (
    <div className="border-l border-rule-hairline px-5 py-4 first:border-l-0">
      <p className="eyebrow">{label}</p>
      <p className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${valueTone[tone]}`}>{value}</p>
      {caption ? <p className="mt-1 text-[11px] text-ink-muted">{caption}</p> : null}
    </div>
  )
}
