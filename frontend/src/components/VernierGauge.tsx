import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '../lib/useReducedMotion'

interface VernierGaugeProps {
  score: number
  min?: number
  max?: number
  label?: string
  variant?: 'full' | 'mini'
}

const SCORE_MIN_DEFAULT = 300
const SCORE_MAX_DEFAULT = 900
// Zone breakpoints mirror backend/app/core/scoring.py's _band_for thresholds
const MODERATE_BREAK = 550
const PROMPT_BREAK = 700

function pct(value: number, min: number, max: number): number {
  return ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * 100
}

export function VernierGauge({
  score,
  min = SCORE_MIN_DEFAULT,
  max = SCORE_MAX_DEFAULT,
  label,
  variant = 'full',
}: VernierGaugeProps) {
  const reducedMotion = usePrefersReducedMotion()
  const [displayScore, setDisplayScore] = useState(reducedMotion ? score : min)
  const needlePct = pct(score, min, max)
  const vermilionWidth = pct(MODERATE_BREAK, min, max)
  const ochreWidth = pct(PROMPT_BREAK, min, max) - vermilionWidth
  const emeraldWidth = 100 - vermilionWidth - ochreWidth
  const ticks = variant === 'full' ? [300, 400, 500, 600, 700, 800, 900] : [300, 600, 900]

  useEffect(() => {
    if (reducedMotion) {
      setDisplayScore(score)
      return
    }
    const start = performance.now()
    const duration = 1100
    const from = min
    let raf: number
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplayScore(Math.round(from + (score - from) * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [score, min, reducedMotion])

  const barHeight = variant === 'full' ? 'h-3' : 'h-1.5'

  return (
    <div className="w-full">
      {variant === 'full' ? (
        <div className="mb-3 flex items-baseline gap-1.5">
          <span className="font-mono text-[44px] font-bold leading-none tabular-nums text-ink">{displayScore}</span>
          <span className="font-mono text-[15px] leading-none text-ink-muted">/ {max}</span>
        </div>
      ) : null}

      <div className="relative">
        <div className={`flex w-full overflow-hidden rounded-[2px] border border-ink/10 ${barHeight}`}>
          <div style={{ width: `${vermilionWidth}%` }} className="bg-vermilion-bg" />
          <div style={{ width: `${ochreWidth}%` }} className="bg-ochre-bg" />
          <div style={{ width: `${emeraldWidth}%` }} className="bg-emerald-bg" />
        </div>

        <motion.div
          className="absolute top-1/2"
          style={{ marginTop: variant === 'full' ? -10 : -6 }}
          initial={reducedMotion ? { left: `${needlePct}%` } : { left: `${pct(min, min, max)}%` }}
          animate={{ left: `${needlePct}%` }}
          transition={{ duration: reducedMotion ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="-translate-x-1/2 bg-ink" style={{ width: 2, height: variant === 'full' ? 20 : 12 }} />
          <div
            className="-translate-x-1/2 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent border-t-ink"
            style={{ marginTop: -1 }}
          />
        </motion.div>

        {variant === 'full' ? (
          <div className="mt-1.5 flex justify-between font-mono text-[10px] text-ink-muted">
            {ticks.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        ) : null}
      </div>

      {label ? <p className="mt-2 text-xs font-medium text-ink-secondary">{label}</p> : null}
    </div>
  )
}
