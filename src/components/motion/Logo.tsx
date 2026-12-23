import { motion } from 'framer-motion'
import { Target } from 'lucide-react'
import { EASE } from './ustawienia'

/** Logo ze wspólnym layoutId, dzięki czemu przelatuje ze splasha na swoje miejsce. */
export default function Logo({ duze }: { duze?: boolean }) {
  return (
    <motion.span
      layoutId="logo"
      transition={{ duration: 0.3, ease: EASE }}
      className={`relative z-70 flex items-center gap-2 font-semibold whitespace-nowrap ${duze ? 'text-3xl' : 'text-lg'}`}
    >
      <Target size={duze ? 36 : 22} className="text-accent-2" />
      Cele 2027
    </motion.span>
  )
}
