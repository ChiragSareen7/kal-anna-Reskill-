import { motion } from 'framer-motion'
import { usePrefersReducedMotion } from '../lib/useReducedMotion'

type StampKind = 'late' | 'on-time' | 'review' | 'neutral'

const STYLES: Record<StampKind, { ink: string; bg: string; border: string; rotate: number }> = {
  late: { ink: '#C43A27', bg: '#FBECE9', border: '#C43A27', rotate: -1.5 },
  'on-time': { ink: '#136149', bg: '#E9F4EF', border: '#136149', rotate: 1 },
  review: { ink: '#8F500D', bg: '#FBF3E4', border: '#8F500D', rotate: -1 },
  neutral: { ink: '#57534A', bg: '#EFECE3', border: '#B8AFA0', rotate: 0.5 },
}

export function Stamp({ kind, text }: { kind: StampKind; text: string }) {
  const reducedMotion = usePrefersReducedMotion()
  const style = STYLES[kind]

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.14 }}
      animate={{ opacity: 1, scale: 1, rotate: style.rotate }}
      transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="inline-block select-none whitespace-nowrap rounded-[3px] border-[1.5px] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.08em]"
      style={{ color: style.ink, borderColor: style.border, backgroundColor: style.bg }}
    >
      {text}
    </motion.div>
  )
}
