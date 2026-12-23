import { animate, useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import DrawPath from '../motion/DrawPath'

/** Półokrągły wskaźnik 0–1 rysowany w SVG. */
export default function Polokrag({ wartosc, opis }: { wartosc: number; opis: string }) {
  const w = Math.min(1, Math.max(0, wartosc))
  const luk = 'M 10 60 A 50 50 0 0 1 110 60'
  const bezRuchu = useReducedMotion()
  const wskazowka = useRef<SVGLineElement>(null)
  const kat = useRef(0)

  // wskazówka dochodzi do wartości na sprężynie, z lekkim przestrzeleniem
  useEffect(() => {
    const ustaw = (v: number) => {
      kat.current = v
      wskazowka.current?.setAttribute('transform', `rotate(${v} 60 60)`)
    }
    if (bezRuchu) return ustaw(w * 180)
    const a = animate(kat.current, w * 180, {
      type: 'spring',
      stiffness: 90,
      damping: 14,
      onUpdate: ustaw,
    })
    return () => a.stop()
  }, [w, bezRuchu])

  return (
    <svg viewBox="0 0 120 66" role="img" aria-label={opis} className="w-full">
      <defs>
        <linearGradient id="gradient-luku" x1="0" x2="1">
          <stop offset="0" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      <path d={luk} fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="9" strokeLinecap="round" />
      {w > 0 && (
        <DrawPath d={luk} do={w} fill="none" stroke="url(#gradient-luku)" strokeWidth="9" strokeLinecap="round" />
      )}
      <line
        ref={wskazowka}
        x1="60"
        y1="60"
        x2="27"
        y2="60"
        stroke="#a855f7"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="60" cy="60" r="4" fill="#a855f7" />
    </svg>
  )
}
