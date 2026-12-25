import { motion } from 'framer-motion'
import { usePrefersReducedMotion } from '../lib/useReducedMotion'

interface StampProps {
  kind: 'late' | 'on-time' | 'review'
  text?: string
}

const STYLES: Record<StampProps['kind'], { color: string; defaultText: string; rotate: number }> = {
  late: { color: '#FB5B6E', defaultText: 'LATE', rotate: -6 },
  'on-time': { color: '#22D3A6', defaultText: 'PAID ON TIME', rotate: -4 },
  review: { color: '#F5B94D', defaultText: 'REVIEW', rotate: -5 },
}

export function Stamp({ kind, text }: StampProps) {
  const reducedMotion = usePrefersReducedMotion()
  const style = STYLES[kind]

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.4 }}
      animate={{ opacity: 1, scale: 1, rotate: style.rotate }}
      transition={{ duration: reducedMotion ? 0 : 0.3, ease: 'easeOut' }}
      className="inline-block select-none rounded-md border px-3 py-1 font-display text-sm font-bold uppercase tracking-widest backdrop-blur-sm"
      style={{
        color: style.color,
        borderColor: `${style.color}80`,
        backgroundColor: `${style.color}14`,
        boxShadow: `0 0 20px -4px ${style.color}80`,
      }}
    >
      {text ?? style.defaultText}
    </motion.div>
  )
}
