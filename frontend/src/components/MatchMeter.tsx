import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '../lib/useReducedMotion'

interface MatchMeterProps {
  matched: number
  total: number
  segments?: number
}

export function MatchMeter({ matched, total, segments = 20 }: MatchMeterProps) {
  const reducedMotion = usePrefersReducedMotion()
  const targetFraction = total > 0 ? matched / total : 0
  const [fraction, setFraction] = useState(reducedMotion ? targetFraction : 0)
  const [count, setCount] = useState(reducedMotion ? matched : 0)

  useEffect(() => {
    if (reducedMotion) {
      setFraction(targetFraction)
      setCount(matched)
      return
    }
    const start = performance.now()
    const duration = 2000
    let raf: number
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      setFraction(targetFraction * t)
      setCount(Math.round(matched * t))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matched, total, reducedMotion])

  const filledSegments = Math.round(fraction * segments)

  return (
    <div>
      <div className="flex items-end gap-2">
        <span className="font-mono text-4xl font-bold tabular-nums text-ink">{count}</span>
        <span className="pb-1 font-mono text-lg text-ink-soft">/ {total} matched</span>
      </div>
      <div className="mt-3 flex gap-[3px]">
        {Array.from({ length: segments }).map((_, i) => (
          <div
            key={i}
            className="h-5 flex-1 rounded-[2px] border border-white/10"
            style={{
              backgroundColor: i < filledSegments ? '#22D3A6' : 'rgba(255,255,255,0.03)',
              boxShadow: i < filledSegments ? '0 0 8px -1px rgba(34,211,166,0.6)' : 'none',
              transition: reducedMotion ? 'none' : 'background-color 120ms linear, box-shadow 120ms linear',
            }}
          />
        ))}
      </div>
    </div>
  )
}
