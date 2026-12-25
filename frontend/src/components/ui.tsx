import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { useState } from 'react'
import { GLOSSARY } from '../lib/format'

export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`glass rounded-2xl p-6 shadow-card ${className}`} {...props} />
}

export function PrimaryButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`rounded-lg bg-gradient-to-r from-brand to-brand-light px-5 py-2.5 font-display font-semibold text-[#060810] shadow-glow shadow-brand/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none ${className}`}
      {...props}
    />
  )
}

export function SecondaryButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`rounded-lg border border-white/15 bg-white/5 px-5 py-2.5 font-display font-semibold text-ink transition hover:border-white/25 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      {...props}
    />
  )
}

type Tone = 'up' | 'down' | 'warn' | 'brand' | 'neutral'

const TONE_CLASSES: Record<Tone, string> = {
  up: 'bg-up/10 text-up border-up/30',
  down: 'bg-down/10 text-down border-down/30',
  warn: 'bg-warn/10 text-warn border-warn/30',
  brand: 'bg-brand/10 text-brand-light border-brand/30',
  neutral: 'bg-white/5 text-ink-soft border-white/10',
}

export function Tag({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium ${TONE_CLASSES[tone]}`}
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
        className="cursor-help border-b border-dashed border-ink-soft font-medium text-ink"
        aria-describedby={`glossary-${term}`}
      >
        {term}
      </button>
      {open ? (
        <span
          id={`glossary-${term}`}
          role="tooltip"
          className="glass absolute bottom-full left-1/2 z-20 mb-2 w-56 -translate-x-1/2 rounded-md px-3 py-2 text-xs font-normal leading-snug text-ink shadow-card"
        >
          {GLOSSARY[term]}
        </span>
      ) : null}
    </span>
  )
}

export function AsOfNote({ asOf, methodHref = '/method' }: { asOf: string; methodHref?: string }) {
  return (
    <p className="text-xs text-ink-soft">
      As of {asOf}.{' '}
      <a href={methodHref} className="text-brand-light underline decoration-dotted underline-offset-2">
        View methodology
      </a>
    </p>
  )
}

export function Banner({ tone, children }: { tone: 'warn' | 'down' | 'brand'; children: ReactNode }) {
  const toneClasses: Record<string, string> = {
    warn: 'border-warn/30 bg-warn/10 text-warn',
    down: 'border-down/30 bg-down/10 text-down',
    brand: 'border-brand/30 bg-brand/10 text-brand-light',
  }
  return <div className={`rounded-xl border px-4 py-3 text-sm ${toneClasses[tone]}`}>{children}</div>
}

export function StatPill({ label, value, tone = 'neutral' }: { label: string; value: ReactNode; tone?: Tone }) {
  const dotClasses: Record<Tone, string> = {
    up: 'bg-up shadow-glow shadow-up/60',
    down: 'bg-down shadow-glow shadow-down/60',
    warn: 'bg-warn shadow-glow shadow-warn/60',
    brand: 'bg-brand shadow-glow shadow-brand/60',
    neutral: 'bg-ink-soft',
  }
  return (
    <div className="flex items-center gap-2">
      <span className={`h-1.5 w-1.5 rounded-full ${dotClasses[tone]}`} />
      <span className="text-xs text-ink-soft">{label}</span>
      <span className="font-mono text-xs font-semibold text-ink">{value}</span>
    </div>
  )
}
