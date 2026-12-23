import { motion } from 'framer-motion'
import { Dumbbell, GraduationCap, Heart, Landmark, Laptop, Lock, PersonStanding, Rocket, Store, Trophy, Video, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { krotkaData } from '../../lib/date'
import { useEfekty } from './efekty'

const ikonyCelow: Record<number, LucideIcon> = {
  1: Landmark,
  2: GraduationCap,
  3: Video,
  4: Store,
  5: Rocket,
  6: Laptop,
  7: Dumbbell,
  8: Heart,
  71: Dumbbell,
  72: PersonStanding,
}

type Props = {
  nr?: number
  zloty?: boolean
  zdobyty?: boolean
  data?: string | null
  /** wlot z oddali z podwójnym obrotem – przy odblokowaniu */
  wlot?: boolean
  rozmiar?: number
  opis: string
}

/** Moneta z grubością: awers z ikoną celu, rewers z datą zdobycia. */
export default function Medal3D({ nr, zloty, zdobyty = true, data, wlot, rozmiar = 64, opis }: Props) {
  const { trzyD, animacje } = useEfekty()
  const [obrocona, setObrocona] = useState(false)
  const Ikona = (nr !== undefined && ikonyCelow[nr]) || Trophy
  const tlo = !zdobyty
    ? 'linear-gradient(145deg, #6b7280, #374151)'
    : zloty
      ? 'linear-gradient(145deg, #f5c542, #a855f7)'
      : 'linear-gradient(145deg, #c084fc, #6d28d9)'
  const krawedz = !zdobyty ? '#1f2937' : zloty ? '#92700c' : '#3b0764'

  const strona = (tresc: ReactNode, tyl = false) => (
    <span
      className="absolute inset-0 flex items-center justify-center rounded-full border-2 border-white/30 text-white backface-hidden"
      style={{ background: tlo, transform: trzyD ? (tyl ? 'rotateY(180deg) translateZ(4px)' : 'translateZ(4px)') : undefined }}
    >
      {tresc}
    </span>
  )
  const awers = strona(<Ikona size={rozmiar * 0.42} />)
  const rewers = strona(
    <span className="px-1 text-center leading-tight font-semibold" style={{ fontSize: Math.max(9, rozmiar * 0.13) }}>
      {data ? krotkaData(data) : zdobyty ? 'Zdobyta' : 'Przed Tobą'}
    </span>,
    true,
  )

  return (
    <button
      type="button"
      onClick={() => setObrocona((o) => !o)}
      aria-label={`${opis}. ${zdobyty ? 'Zdobyta' : 'Niezdobyta'}${data ? ` ${krotkaData(data)}` : ''}`}
      className={`relative block shrink-0 cursor-pointer ${zdobyty ? '' : 'opacity-50'}`}
      style={{ width: rozmiar, height: rozmiar, perspective: 600 }}
    >
      <motion.span
        className="absolute inset-0"
        style={{ transformStyle: trzyD ? 'preserve-3d' : undefined }}
        initial={wlot && animacje ? { z: -400, rotateY: -720 } : false}
        animate={{ z: 0, rotateY: trzyD && obrocona ? 180 : 0 }}
        transition={{ duration: !animacje ? 0 : wlot && !obrocona ? 1.4 : 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        {trzyD ? (
          <>
            {[-3, -2, -1, 0, 1, 2, 3].map((z) => (
              <span key={z} aria-hidden="true" className="absolute inset-0 rounded-full" style={{ background: krawedz, transform: `translateZ(${z}px)` }} />
            ))}
            {awers}
            {rewers}
          </>
        ) : obrocona ? (
          rewers
        ) : (
          awers
        )}
      </motion.span>
      {!zdobyty && (
        <span aria-hidden="true" className="absolute -right-1 -bottom-1 rounded-full bg-shell p-1 text-muted">
          <Lock size={rozmiar * 0.2} />
        </span>
      )}
    </button>
  )
}
