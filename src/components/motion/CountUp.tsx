import { animate, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Liczba } from '../Wartosc'
import { EASE } from './ustawienia'

/** Liczba dolicza się od 0 (a po zmianie – od poprzedniej wartości). */
export default function CountUp({ n, zl = false }: { n: number; zl?: boolean }) {
  const bezRuchu = useReducedMotion()
  const [widoczna, setWidoczna] = useState(0)
  const ostatnia = useRef(0)

  useEffect(() => {
    if (bezRuchu) return
    const a = animate(ostatnia.current, n, {
      duration: 0.8,
      ease: EASE,
      onUpdate: (v) => {
        ostatnia.current = v
        setWidoczna(Math.round(v * 100) / 100)
      },
      onComplete: () => setWidoczna(n),
    })
    return () => a.stop()
  }, [n, bezRuchu])

  return <Liczba n={bezRuchu ? n : widoczna} zl={zl} />
}
