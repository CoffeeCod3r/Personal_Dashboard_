import { animate, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useEfekty } from '../three-d/efekty'
import { Liczba } from '../Wartosc'
import Odometer from './Odometer'
import { EASE } from './ustawienia'

/** Liczba dolicza się od 0 (a po zmianie – od poprzedniej wartości). */
export default function CountUp({ n, zl = false, dlug }: { n: number; zl?: boolean; dlug?: boolean }) {
  const { animacje } = useEfekty()
  const bezRuchu = useReducedMotion()
  const [widoczna, setWidoczna] = useState(0)
  const ostatnia = useRef(0)

  useEffect(() => {
    if (bezRuchu) return
    // w trakcie doliczania tyle miejsc po przecinku, ile ma wartość docelowa (liczby sztuk – bez ułamków)
    const skala = 10 ** Math.min(2, String(n).split('.')[1]?.length ?? 0)
    const a = animate(ostatnia.current, n, {
      duration: 0.8,
      ease: EASE,
      onUpdate: (v) => {
        ostatnia.current = v
        setWidoczna(Math.round(v * skala) / skala)
      },
      onComplete: () => setWidoczna(n),
    })
    return () => a.stop()
  }, [n, bezRuchu])

  if (animacje) return <Odometer n={n} zl={zl} dlug={dlug} />
  return <Liczba n={bezRuchu ? n : widoczna} zl={zl} />
}
