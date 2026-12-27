import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { Zap } from 'lucide-react'
import { useEffect, useId, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { useEfekty } from './efekty'

const GORA = 24
const DOL = 128
const kolory = (l: number) => (l >= 70 ? ['#8b5cf6', '#c084fc'] : l >= 40 ? ['#a855f7', '#ec4899'] : ['#f43f5e', '#fb7185'])

/** Bateria jako walec z płynem; poziom ustawia się dotknięciem albo przeciągnięciem w pionie. */
export default function Battery3D({
  poziom,
  onZmiana,
  onKoniec,
}: {
  poziom: number | null
  onZmiana: (l: number) => void
  onKoniec: (l: number) => void
}) {
  const id = useId()
  const { ruch } = useEfekty()
  const l = poziom ?? 0
  const [ciemny, jasny] = kolory(l)
  const ostatni = useRef<number | null>(null)
  const cel = useMotionValue(l)
  const plynny = useSpring(cel, { stiffness: 90, damping: 12 })
  const y = useTransform(plynny, (v) => DOL - (Math.max(0, Math.min(100, v)) / 100) * (DOL - GORA))
  useEffect(() => cel.set(l), [l, cel])

  function zPozycji(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    const sy = ((e.clientY - r.top) / r.height) * 148
    const nowy = Math.min(100, Math.max(0, Math.ceil(((DOL - sy) / (DOL - GORA)) * 10) * 10))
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
    <div className="relative flex min-w-0 flex-1 justify-center">
      {poziom !== null && l <= 20 && (
        <span aria-hidden="true" className={`absolute inset-4 rounded-full bg-minus/40 blur-xl ${ruch ? 'puls' : ''}`} />
      )}
      <svg
        viewBox="0 0 100 148"
        role="slider"
        tabIndex={0}
        aria-label="Bateria energii"
        aria-orientation="vertical"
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
        className="relative h-40 cursor-pointer touch-none select-none"
      >
        <clipPath id={`${id}c`}>
          <path d={`M14 ${GORA} a36 9 0 0 1 72 0 V${DOL} a36 9 0 0 1 -72 0 Z`} />
        </clipPath>
        <ellipse cx="50" cy="141" rx="38" ry="6" fill="rgb(0 0 0 / 0.5)" />
        {/* biegun */}
        <path d="M40 8 a10 3 0 0 1 20 0 V16 a10 3 0 0 1 -20 0 Z" fill="#3b2f6b" />
        <ellipse cx="50" cy="8" rx="10" ry="3" fill="#6d5bb0" />
        <path d={`M14 ${GORA} a36 9 0 0 1 72 0 V${DOL} a36 9 0 0 1 -72 0 Z`} fill="#110d24" />
        <g clipPath={`url(#${id}c)`}>
          <motion.g style={{ y }}>
            {l > 0 && (
              <>
                <path
                  className="fala-baterii"
                  d="M-10 0q6-4 12 0t12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0V150H-10z"
                  transform="translate(-24 0)"
                  fill={ciemny}
                />
                <ellipse cx="50" cy="0" rx="36" ry="7" fill={jasny} opacity="0.7" />
              </>
            )}
          </motion.g>
        </g>
        {/* światło na walcu i pokrywa */}
        <path d={`M22 ${GORA + 4} V${DOL}`} stroke="rgb(255 255 255 / 0.18)" strokeWidth="7" strokeLinecap="round" />
        <path d={`M14 ${GORA} V${DOL} a36 9 0 0 0 72 0 V${GORA}`} fill="none" stroke="rgb(255 255 255 / 0.25)" strokeWidth="1.5" />
        <ellipse cx="50" cy={GORA} rx="36" ry="9" fill="rgb(255 255 255 / 0.08)" stroke="rgb(255 255 255 / 0.3)" strokeWidth="1.5" />
      </svg>
      {ruch &&
        l === 100 &&
        [0, 1, 2].map((i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 text-[#fde68a]"
            style={{ left: `${30 + i * 18}%` }}
            initial={{ y: 0, opacity: 0 }}
            animate={{ y: -130, opacity: [0, 1, 0] }}
            transition={{ duration: 0.8, delay: 0.3 + i * 0.2 }}
          >
            <Zap size={18} fill="currentColor" />
          </motion.span>
        ))}
    </div>
  )
}
