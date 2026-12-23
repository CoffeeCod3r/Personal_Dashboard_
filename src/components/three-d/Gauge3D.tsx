import { animate, useReducedMotion } from 'framer-motion'
import { useEffect, useId, useRef } from 'react'
import Polokrag from '../pulpit/Polokrag'
import { useEfekty } from './efekty'

const luk = 'M 12 66 A 48 48 0 0 1 108 66'
const DLUGOSC = Math.PI * 48

/** Półokrągły wskaźnik 0–1 jak tarcza na biurku: warstwy łuku, podziałka i wskazówka-klin. */
export default function Gauge3D({ wartosc, opis }: { wartosc: number; opis: string }) {
  const { trzyD } = useEfekty()
  const bezRuchu = useReducedMotion()
  const id = useId()
  const w = Math.min(1, Math.max(0, wartosc))
  const wskazowka = useRef<SVGGElement>(null)
  const postep = useRef<SVGPathElement>(null)
  const teraz = useRef(0)

  useEffect(() => {
    if (!trzyD) return
    const ustaw = (v: number) => {
      teraz.current = v
      wskazowka.current?.setAttribute('transform', `rotate(${v * 180} 60 66)`)
      postep.current?.setAttribute('stroke-dasharray', `${Math.max(0, Math.min(1, v)) * DLUGOSC} 999`)
    }
    if (bezRuchu) return ustaw(w)
    const a = animate(teraz.current, w, { type: 'spring', stiffness: 90, damping: 14, onUpdate: ustaw })
    return () => a.stop()
  }, [w, trzyD, bezRuchu])

  if (!trzyD) return <Polokrag wartosc={wartosc} opis={opis} />

  return (
    <div style={{ perspective: 500 }}>
      <svg viewBox="0 0 120 78" role="img" aria-label={opis} className="w-full overflow-visible" style={{ transform: 'rotateX(18deg)' }}>
        <defs>
          <linearGradient id={`${id}g`} x1="0" x2="1">
            <stop offset="0" stopColor="#7c3aed" />
            <stop offset="1" stopColor="#c084fc" />
          </linearGradient>
          <radialGradient id={`${id}k`} cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#f4f2ff" />
            <stop offset="0.35" stopColor="#c084fc" />
            <stop offset="1" stopColor="#4c1d95" />
          </radialGradient>
        </defs>
        {/* cień pod tarczą, tło i wewnętrzny rowek */}
        <path d={luk} transform="translate(0 4)" fill="none" stroke="rgb(0 0 0 / 0.45)" strokeWidth="11" strokeLinecap="round" />
        <path d={luk} fill="none" stroke="#2a2250" strokeWidth="11" strokeLinecap="round" />
        <path d={luk} transform="translate(0 1.5)" fill="none" stroke="#100c22" strokeWidth="7" strokeLinecap="round" />
        <path
          ref={postep}
          d={luk}
          fill="none"
          stroke={`url(#${id}g)`}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray="0 999"
          opacity={w > 0 ? 1 : 0}
          style={{ filter: 'drop-shadow(0 0 4px rgb(168 85 247 / 0.9))' }}
        />
        {Array.from({ length: 31 }, (_, i) => (
          <line
            key={i}
            x1="3"
            y1="66"
            x2={i % 5 === 0 ? 6.5 : 5}
            y2="66"
            stroke="rgb(255 255 255 / 0.25)"
            strokeWidth="0.6"
            transform={`rotate(${i * 6} 60 66)`}
          />
        ))}
        <g ref={wskazowka}>
          <polygon points="22,66 60,62.5 60,69.5" transform="translate(0 2.5)" fill="rgb(0 0 0 / 0.4)" />
          <polygon points="22,66 60,62.5 60,66" fill="#d8b4fe" />
          <polygon points="22,66 60,66 60,69.5" fill="#7c3aed" />
        </g>
        <circle cx="60" cy="68" r="7" fill="rgb(0 0 0 / 0.4)" />
        <circle cx="60" cy="66" r="7" fill={`url(#${id}k)`} />
      </svg>
    </div>
  )
}
