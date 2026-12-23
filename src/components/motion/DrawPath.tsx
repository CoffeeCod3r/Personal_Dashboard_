import { motion, useReducedMotion } from 'framer-motion'
import type { ComponentProps } from 'react'
import { EASE } from './ustawienia'

type Props = ComponentProps<typeof motion.path> & { do?: number; czas?: number }

/** Ścieżka SVG, która rysuje się od początku do `do` (0–1). */
export default function DrawPath({ do: cel = 1, czas = 0.45, ...reszta }: Props) {
  const bezRuchu = useReducedMotion()
  return (
    <motion.path
      initial={{ pathLength: bezRuchu ? cel : 0, opacity: 0 }}
      animate={{ pathLength: cel, opacity: 1 }}
      transition={{ duration: bezRuchu ? 0.2 : czas, ease: EASE }}
      {...reszta}
    />
  )
}
