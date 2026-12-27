import { useEffect, useRef, useState } from 'react'

const format = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2, useGrouping: 'always' })
const formatZl = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' })
const CYFRY = Array.from({ length: 10 }, (_, i) => i)

/** Jedna cyfra: niewidoczne „0” trzyma miejsce i linię tekstu, nad nim przewija się kolumna. */
function Cyfra({ c }: { c: number }) {
  return (
    <span className="relative inline-block tabular-nums">
      <span className="invisible">0</span>
      <span className="absolute inset-0 overflow-hidden">
        <span className="odometer block h-full" style={{ transform: `translateY(${-c * 100}%)` }}>
          {CYFRY.map((i) => (
            <span key={i} className="block h-full">
              {i}
            </span>
          ))}
        </span>
      </span>
    </span>
  )
}

/** Liczba jak licznik w samochodzie; po wzroście świeci na zielono, po spadku długu na fioletowo. */
export default function Odometer({ n, zl, dlug }: { n: number; zl: boolean; dlug?: boolean }) {
  const [start, setStart] = useState(false)
  const [swiatlo, setSwiatlo] = useState('')
  const poprzednia = useRef(n)

  useEffect(() => {
    // pierwszy obraz to same zera, potem cyfry dojeżdżają do wartości
    const k = requestAnimationFrame(() => setStart(true))
    return () => cancelAnimationFrame(k)
  }, [])

  useEffect(() => {
    const byla = poprzednia.current
    poprzednia.current = n
    const klasa = dlug ? (n < byla ? 'swieci-fiolet' : '') : n > byla ? 'swieci-zielen' : ''
    if (!klasa) return
    setSwiatlo(klasa)
    const t = setTimeout(() => setSwiatlo(''), 1200)
    return () => clearTimeout(t)
  }, [n, dlug])

  const tekst = (zl ? formatZl : format).format(n)
  const przecinek = tekst.indexOf(',')
  return (
    <span className={`warstwa ${swiatlo}`}>
      <span className="sr-only">{tekst}</span>
      <span aria-hidden="true">
        {[...tekst].map((znak, i) => (
          // klucz od końca: jedności zostają jednościami, gdy przybywa cyfr
          <span key={tekst.length - i} className={przecinek >= 0 && i >= przecinek ? 'text-[0.65em] text-muted' : ''}>
            {znak >= '0' && znak <= '9' ? <Cyfra c={start ? Number(znak) : 0} /> : znak}
          </span>
        ))}
      </span>
    </span>
  )
}
