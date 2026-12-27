import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import Sparkles from '../motion/Sparkles'
import { useEfekty } from './efekty'

type Slupek = { id: string; nazwa: string; zostalo: number }
const NAJWIECEJ = 14

function Kolumna({ nazwa, monet }: { nazwa: string; monet: number }) {
  const { animacje } = useEfekty()
  // iskry tylko wtedy, gdy wierzyciel został spłacony na naszych oczach
  const [mialMonety] = useState(monet > 0)
  return (
    <li className="flex w-14 flex-col items-center gap-1.5">
      <div className="relative h-24 w-10">
        <span aria-hidden="true" className="absolute -bottom-1 left-0 h-3 w-10 rounded-[50%] bg-black/50 blur-[2px]" />
        <AnimatePresence initial={false}>
          {Array.from({ length: monet }, (_, i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              className="absolute left-0 h-3 w-10 rounded-[50%] border-t border-[#fef3c7] bg-linear-to-b from-[#fbbf24] to-[#92400e] shadow-[0_3px_0_#78350f]"
              style={{ bottom: i * 6 }}
              exit={animacje ? { y: -50, x: 26, rotate: 50, opacity: 0, transition: { duration: 0.6 } } : { opacity: 0 }}
            />
          ))}
        </AnimatePresence>
        {monet === 0 && mialMonety && <Sparkles ile={18} zasieg={60} />}
      </div>
      <span className="w-full truncate text-center text-[10px] text-muted">{monet === 0 ? 'Spłacone' : nazwa}</span>
    </li>
  )
}

/** Każdy wierzyciel to słupek monet; im mniej zostało, tym niższy. */
export default function SlupkiMonet({ slupki, najwiekszy }: { slupki: Slupek[]; najwiekszy: number }) {
  const { trzyD } = useEfekty()
  if (!trzyD) return null
  const jedna = najwiekszy / NAJWIECEJ
  return (
    <ul className="mb-4 flex flex-wrap items-end gap-2">
      {slupki.map((s) => (
        <Kolumna key={s.id} nazwa={s.nazwa} monet={s.zostalo > 0 ? Math.max(1, Math.ceil(s.zostalo / jedna)) : 0} />
      ))}
    </ul>
  )
}
