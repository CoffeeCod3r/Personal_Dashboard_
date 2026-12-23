import { motion } from 'framer-motion'
import { EASE } from './motion/ustawienia'

export default function PasekPostepu({ wartosc }: { wartosc: number }) {
  const procent = Math.round(wartosc * 100)
  return (
    <span className="flex items-center gap-3">
      <span
        role="progressbar"
        aria-valuenow={procent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"
      >
        <motion.span
          className="block h-full w-full rounded-full bg-linear-to-r from-accent to-accent-2"
          style={{ originX: 0 }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: wartosc }}
          transition={{ duration: 0.45, ease: EASE }}
        />
      </span>
      <span className="w-9 text-right text-[11px] text-muted">{procent}%</span>
    </span>
  )
}
