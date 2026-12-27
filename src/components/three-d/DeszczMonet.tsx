import { motion } from 'framer-motion'
import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { krotkaData } from '../../lib/date'
import { useEfekty } from './efekty'

export const KLUCZ_ZERO = 'zero-dlugow' // data spłaty ostatniej raty

/** Pełnoekranowy deszcz monet po spłaceniu wszystkich długów. */
export default function DeszczMonet({ data, onZamknij }: { data: string; onZamknij: () => void }) {
  const { animacje } = useEfekty()
  const [monety] = useState(() =>
    Array.from({ length: 50 }, (_, i) => ({
      left: (i * 37) % 100,
      bok: 18 + Math.random() * 18,
      czas: 2.4 + Math.random() * 2.4,
      start: Math.random() * 2,
      obrot: `${360 + Math.random() * 1080}deg`,
    })),
  )
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onZamknij()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onZamknij])

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Zero długów" onClick={onZamknij} className="fixed inset-0 z-80 flex cursor-pointer items-center justify-center overflow-hidden bg-black/80">
      {animacje &&
        monety.map((m, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="moneta-spada absolute -top-10 flex items-center justify-center rounded-full border-2 border-[#fde68a] bg-linear-to-br from-[#fbbf24] to-[#b45309] text-[9px] font-bold text-[#78350f]"
            style={
              { left: `${m.left}%`, width: m.bok, height: m.bok, animationDuration: `${m.czas}s`, animationDelay: `${m.start}s`, '--obrot': m.obrot } as CSSProperties
            }
          >
            zł
          </span>
        ))}
      <motion.div className="relative text-center" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', delay: 0.4 }}>
        <p className="text-4xl font-bold text-[#fde68a] sm:text-6xl">ZERO DŁUGÓW</p>
        <p className="mt-2 text-sm">{krotkaData(data)}</p>
        <button type="button" autoFocus className="mt-4 cursor-pointer text-xs text-muted underline">
          Zamknij
        </button>
      </motion.div>
    </div>,
    document.body,
  )
}
