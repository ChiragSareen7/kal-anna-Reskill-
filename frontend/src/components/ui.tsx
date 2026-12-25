import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { useState } from 'react'
import { GLOSSARY } from '../lib/format'

export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`rounded-lg border border-ink/10 bg-white/60 p-6 shadow-card ${className}`} {...props} />
}

export function PrimaryButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`rounded-md bg-orange px-5 py-2.5 font-display font-semibold text-white transition hover:bg-orange-dark disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  )
}

export function SecondaryButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`rounded-md border border-ink/20 bg-white/70 px-5 py-2.5 font-display font-semibold text-ink transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  )
}

export function Tag({ tone, children }: { tone: 'green' | 'amber' | 'orange' | 'navy'; children: ReactNode }) {
  const toneClasses: Record<string, string> = {
    green: 'bg-green/10 text-green-dark border-green/30',
    amber: 'bg-amber/10 text-amber-dark border-amber/30',
    orange: 'bg-orange/10 text-orange-dark border-orange/30',
    navy: 'bg-navy/10 text-navy border-navy/30',
  }
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium ${toneClasses[tone]}`}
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
          className="absolute bottom-full left-1/2 z-20 mb-2 w-56 -translate-x-1/2 rounded-md bg-ink px-3 py-2 text-xs font-normal leading-snug text-paper shadow-card"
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
      <a href={methodHref} className="underline decoration-dotted underline-offset-2">
        View methodology
      </a>
    </p>
  )
}

export function Banner({ tone, children }: { tone: 'amber' | 'orange' | 'navy'; children: ReactNode }) {
  const toneClasses: Record<string, string> = {
    amber: 'border-amber/40 bg-amber/10 text-amber-dark',
    orange: 'border-orange/40 bg-orange/10 text-orange-dark',
    navy: 'border-navy/30 bg-navy/5 text-navy',
  }
  return <div className={`rounded-md border px-4 py-3 text-sm ${toneClasses[tone]}`}>{children}</div>
}
