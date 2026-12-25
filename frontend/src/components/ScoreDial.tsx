import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '../lib/useReducedMotion'

interface ScoreDialProps {
  score: number
  min?: number
  max?: number
  label?: string
  size?: number
}

const SCORE_MIN_DEFAULT = 300
const SCORE_MAX_DEFAULT = 900

function angleForScore(score: number, min: number, max: number): number {
  const clamped = Math.min(max, Math.max(min, score))
  const fraction = (clamped - min) / (max - min)
  return -90 + fraction * 180
}

function colorForScore(score: number, min: number, max: number): string {
  const fraction = (score - min) / (max - min)
  if (fraction < 0.4) return '#FB5B6E'
  if (fraction < 0.65) return '#F5B94D'
  return '#22D3A6'
}

export function ScoreDial({
  score,
  min = SCORE_MIN_DEFAULT,
  max = SCORE_MAX_DEFAULT,
  label,
  size = 260,
}: ScoreDialProps) {
  const reducedMotion = usePrefersReducedMotion()
  const [displayScore, setDisplayScore] = useState(reducedMotion ? score : min)
  const targetAngle = angleForScore(score, min, max)
  const glowColor = colorForScore(score, min, max)
  const cx = size / 2
  const cy = size / 2
  const r = size / 2 - 18

  useEffect(() => {
    if (reducedMotion) {
      setDisplayScore(score)
      return
    }
    const start = performance.now()
    const duration = 1200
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score, reducedMotion])

  const arcPath = describeArc(cx, cy, r, -90, 90)

  return (
    <div className="flex flex-col items-center" style={{ width: size }}>
      <svg width={size} height={size / 2 + 30} viewBox={`0 0 ${size} ${size / 2 + 30}`}>
        <defs>
          <linearGradient id="dial-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FB5B6E" />
            <stop offset="50%" stopColor="#F5B94D" />
            <stop offset="100%" stopColor="#22D3A6" />
          </linearGradient>
          <filter id="dial-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path d={arcPath} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={16} strokeLinecap="round" />
        <path
          d={arcPath}
          fill="none"
          stroke="url(#dial-gradient)"
          strokeWidth={14}
          strokeLinecap="round"
          opacity={0.95}
          filter="url(#dial-glow)"
        />
        <motion.line
          x1={cx}
          y1={cy}
          x2={cx}
          y2={cy - r + 6}
          stroke="#E7EBF3"
          strokeWidth={3}
          strokeLinecap="round"
          style={{ transformOrigin: `${cx}px ${cy}px` }}
          animate={{ rotate: targetAngle }}
          initial={{ rotate: reducedMotion ? targetAngle : -90 }}
          transition={{ duration: reducedMotion ? 0 : 1.2, ease: [0.16, 1, 0.3, 1] }}
        />
        <circle cx={cx} cy={cy} r={7} fill="#E7EBF3" />
        <circle cx={cx} cy={cy} r={3} fill={glowColor} />
      </svg>
      <div className="-mt-2 text-center">
        <div
          className="font-mono text-5xl font-semibold tabular-nums text-ink"
          style={{ textShadow: `0 0 24px ${glowColor}55` }}
        >
          {displayScore}
        </div>
        <div className="font-mono text-xs text-ink-soft">/ {max}</div>
        {label ? <div className="mt-1 text-sm font-medium text-ink-soft">{label}</div> : null}
      </div>
    </div>
  )
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  return `M ${start.x} ${start.y} A ${r} ${r} 0 0 0 ${end.x} ${end.y}`
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const angleRad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(angleRad), y: cy + r * Math.sin(angleRad) }
}
