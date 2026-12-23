import { motion } from 'framer-motion'
import { useState, type ReactNode } from 'react'

/** Podskakuje (1 → 1.2 → 1), gdy zmieni się `klucz`, ale nie przy pierwszym pokazaniu. */
export default function Podskok({ klucz, children }: { klucz: string | number; children: ReactNode }) {
  const [pierwszy] = useState(klucz)
  const [zmieniony, setZmieniony] = useState(false)
  if (klucz !== pierwszy && !zmieniony) setZmieniony(true)
  return (
    <motion.span
      key={klucz}
      className="inline-block origin-left"
      animate={zmieniony ? { scale: [1, 1.2, 1] } : undefined}
      transition={{ duration: 0.35 }}
    >
      {children}
    </motion.span>
  )
}
