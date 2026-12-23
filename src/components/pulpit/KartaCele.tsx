import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { CreditCard, Target, Wifi } from 'lucide-react'
import type { PointerEvent } from 'react'
import { dniDo } from '../../lib/date'
import CountUp from '../motion/CountUp'
import Karta from './Karta'

export default function KartaCele() {
  const dni = Math.max(0, dniDo('2027-11-25'))
  const bezRuchu = useReducedMotion()
  // położenie kursora na karcie, od -0,5 do 0,5
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const obrotX = useSpring(useTransform(y, [-0.5, 0.5], [8, -8]))
  const obrotY = useSpring(useTransform(x, [-0.5, 0.5], [-8, 8]))
  const polysk = useTransform(x, [-0.5, 0.5], ['-60%', '60%'])
  const jasnosc = useSpring(0)

  function ruch(e: PointerEvent<HTMLDivElement>) {
    if (bezRuchu || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    x.set((e.clientX - r.left) / r.width - 0.5)
    y.set((e.clientY - r.top) / r.height - 0.5)
    jasnosc.set(1)
  }
  function wyjscie() {
    x.set(0)
    y.set(0)
    jasnosc.set(0)
  }

  return (
    <Karta Ikona={CreditCard} tytul="Karta Cele 2027" wyrozniona>
      <div className="flex flex-1 items-center justify-center">
        <motion.div
          onPointerMove={ruch}
          onPointerLeave={wyjscie}
          style={{ rotateX: obrotX, rotateY: obrotY, transformPerspective: 700 }}
          className="relative flex aspect-[1.586] w-full max-w-64 flex-col justify-between overflow-hidden rounded-xl bg-linear-to-br from-[#4c1d95] via-accent to-accent-2 p-4 shadow-[0_18px_40px_-15px_rgb(139_92_246/0.8)]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold">
              <Target size={14} />
              Cele 2027
            </span>
            <Wifi size={14} className="rotate-90" />
          </div>
          <div>
            <p className="text-2xl font-semibold">
              <CountUp n={dni} /> dni
            </p>
            <p className="text-[11px] text-white/75">do końca spłat</p>
          </div>
          <div className="flex justify-between text-xs">
            <span>Michał</span>
            <span>25.11.2027</span>
          </div>
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-linear-to-r from-transparent via-white/25 to-transparent"
            style={{ x: polysk, opacity: jasnosc }}
          />
        </motion.div>
      </div>
    </Karta>
  )
}
