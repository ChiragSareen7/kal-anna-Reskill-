import { motion } from 'framer-motion'
import { usePrefersReducedMotion } from '../lib/useReducedMotion'

interface StampProps {
  kind: 'late' | 'on-time' | 'review'
  text?: string
}

const STYLES: Record<StampProps['kind'], { color: string; defaultText: string; rotate: number }> = {
  late: { color: '#E4572E', defaultText: 'LATE', rotate: -8 },
  'on-time': { color: '#2F7D5B', defaultText: 'PAID ON TIME', rotate: -6 },
  review: { color: '#E0A526', defaultText: 'REVIEW', rotate: -5 },
}

export function Stamp({ kind, text }: StampProps) {
  const reducedMotion = usePrefersReducedMotion()
  const style = STYLES[kind]

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.4 }}
      animate={{ opacity: 1, scale: 1, rotate: style.rotate }}
      transition={{ duration: reducedMotion ? 0 : 0.3, ease: 'easeOut' }}
      className="inline-block select-none rounded-sm border-[3px] px-3 py-1 font-display text-sm font-bold uppercase tracking-widest"
      style={{ color: style.color, borderColor: style.color }}
    >
      {text ?? style.defaultText}
    </motion.div>
  )
}
