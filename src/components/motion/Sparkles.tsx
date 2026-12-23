import { motion, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { EASE } from './ustawienia'

/** Fioletowe iskierki wylatujące ze środka rodzica. */
export default function Sparkles({ ile = 24, zasieg = 170 }: { ile?: number; zasieg?: number }) {
  const bezRuchu = useReducedMotion()
  const [iskry] = useState(() =>
    Array.from({ length: ile }, (_, i) => {
      const kat = (i / ile) * Math.PI * 2 + Math.random() * 0.4
      const r = zasieg * (0.55 + Math.random() * 0.45)
      return { x: Math.cos(kat) * r, y: Math.sin(kat) * r, bok: 3 + Math.random() * 5 }
    }),
  )
  if (bezRuchu) return null
  return (
    <div className="pointer-events-none absolute top-1/2 left-1/2" aria-hidden="true">
      {iskry.map((s, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-accent-2"
          style={{ width: s.bok, height: s.bok }}
          initial={{ x: 0, y: 0, opacity: 1 }}
          animate={{ x: s.x, y: s.y, opacity: 0 }}
          transition={{ duration: 0.45 + (i % 3) * 0.2, ease: EASE, delay: 0.1 }}
        />
      ))}
    </div>
  )
}
