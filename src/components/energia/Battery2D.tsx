import { useId, useRef, type KeyboardEvent, type PointerEvent } from 'react'

const SEGMENTY = 10
const kolory = (l: number) => (l >= 70 ? ['#8b5cf6', '#a855f7'] : l >= 40 ? ['#a855f7', '#ec4899'] : ['#f43f5e', '#fb7185'])

/** Pozioma bateria: 10 segmentów po 10%, ustawiana dotknięciem albo przeciągnięciem. */
export default function Battery2D({
  poziom,
  onZmiana,
  onKoniec,
}: {
  poziom: number | null
  onZmiana: (l: number) => void
  onKoniec: (l: number) => void
}) {
  const id = useId()
  const ostatni = useRef<number | null>(null)
  const l = poziom ?? 0
  const [od, doo] = kolory(l)

  function zPozycji(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width / 0.94 // ostatnie 6% to biegun
    const nowy = x < 0.04 ? 0 : Math.min(100, Math.max(10, Math.ceil(x * SEGMENTY) * 10))
    if (nowy !== ostatni.current) {
      ostatni.current = nowy
      onZmiana(nowy)
    }
  }

  function klawisz(e: KeyboardEvent) {
    const krok = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 10 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -10 : 0
    if (!krok) return
    e.preventDefault()
    const nowy = Math.min(100, Math.max(0, l + krok))
    onZmiana(nowy)
    onKoniec(nowy)
  }

  return (
    <svg
      viewBox="0 0 212 72"
      role="slider"
      tabIndex={0}
      aria-label="Bateria energii"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={l}
      aria-valuetext={poziom === null ? 'nie ustawiona' : `${l}%`}
      onKeyDown={klawisz}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        ostatni.current = null
        zPozycji(e)
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && zPozycji(e)}
      onPointerUp={() => ostatni.current !== null && onKoniec(ostatni.current)}
      className="w-full min-w-0 cursor-pointer touch-none select-none"
      style={{ filter: l > 0 ? `drop-shadow(0 0 8px ${doo}88)` : undefined }}
    >
      <defs>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="8" x2="192" y1="0" y2="0">
          <stop offset="0" stopColor={od} />
          <stop offset="1" stopColor={doo} />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <rect x="4" y="4" width="192" height="64" rx="10" />
        </clipPath>
      </defs>
      <rect x="1" y="1" width="198" height="70" rx="14" fill="#110d24" stroke="rgb(255 255 255 / 0.2)" strokeWidth="2" />
      <rect x="201" y="22" width="10" height="28" rx="4" fill="rgb(255 255 255 / 0.2)" />
      {Array.from({ length: SEGMENTY }, (_, i) => {
        const x = 8 + i * 18.6
        return (
          <g key={i}>
            <rect x={x} y="9" width="15.6" height="54" rx="4" fill="rgb(255 255 255 / 0.05)" />
            <rect
              x={x}
              y="9"
              width="15.6"
              height="54"
              rx="4"
              fill={`url(#${id}g)`}
              style={{ opacity: i * 10 < l ? 1 : 0, transition: `opacity 0.15s ${i * 30}ms` }}
            />
          </g>
        )
      })}
      {l === 100 && (
        <g clipPath={`url(#${id}c)`} style={{ pointerEvents: 'none' }}>
          <rect className="blysk" x="-60" y="0" width="50" height="72" fill="rgb(255 255 255 / 0.45)" />
        </g>
      )}
    </svg>
  )
}
