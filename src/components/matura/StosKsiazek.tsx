import { AnimatePresence, motion } from 'framer-motion'
import { Library } from 'lucide-react'
import { egzamin, useTematy } from '../../lib/tematy'
import Karta from '../pulpit/Karta'
import { useEfekty } from '../three-d/efekty'

const KOLORY = ['#8b5cf6', '#ec4899', '#6366f1', '#a855f7', '#14b8a6']

/** Stos książek na każdy egzamin: nowa książka co 10% tematów. */
export default function StosKsiazek() {
  const { tematy } = useTematy()
  const { trzyD, animacje } = useEfekty()
  if (!trzyD || !tematy?.length) return null

  const egzaminy = new Map<string, { zrobione: number; razem: number }>()
  for (const t of tematy) {
    const e = egzaminy.get(egzamin(t)) ?? { zrobione: 0, razem: 0 }
    e.razem++
    if (t.done) e.zrobione++
    egzaminy.set(egzamin(t), e)
  }

  return (
    <Karta Ikona={Library} tytul="Stosy książek">
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] items-end gap-3">
        {[...egzaminy].map(([nazwa, { zrobione, razem }]) => (
          <li key={nazwa} className="flex flex-col items-center gap-1.5 text-center">
            <div className="flex h-28 w-14 flex-col-reverse" aria-hidden="true">
              <span className="h-1 rounded-full bg-white/15" />
              <AnimatePresence initial={false}>
                {Array.from({ length: Math.floor((zrobione / razem) * 10) }, (_, i) => (
                  <motion.span
                    key={i}
                    className="relative h-2.5 shrink-0 rounded-[2px] shadow-[inset_0_2px_0_rgb(255_255_255/0.35),0_2px_3px_rgb(0_0_0/0.5)]"
                    style={{ background: KOLORY[i % KOLORY.length], width: `${100 - (i % 3) * 8}%`, marginLeft: `${(i % 2) * 6}%` }}
                    initial={animacje ? { y: -60, opacity: 0, rotate: -12 } : false}
                    animate={{ y: 0, opacity: 1, rotate: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 14 }}
                  >
                    <span className="absolute inset-y-0.5 right-0.5 w-1.5 bg-[#f4f2ff]/80" />
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
            <span className="text-[10px] leading-tight">{nazwa}</span>
            <span className="text-[10px] text-muted">
              {zrobione} / {razem}
            </span>
          </li>
        ))}
      </ul>
    </Karta>
  )
}
