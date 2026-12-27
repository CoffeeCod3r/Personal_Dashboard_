import { motion } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { krotkaData } from '../../lib/date'
import type { Ruch } from '../../lib/energyDane'
import type { Zadanie } from '../../lib/tasks'
import { useEfekty } from './efekty'

type Odlot = { id: string; tytul: string; data: string }

/** Zadanie przeniesione przez baterię odlatuje w prawo z datą. */
export default function Odloty({ zadania, ruchy, ikona }: { zadania: Zadanie[] | null; ruchy: Ruch[]; ikona: ReactNode }) {
  const { animacje } = useEfekty()
  const znane = useRef<Set<string> | null>(null)
  const [odloty, setOdloty] = useState<Odlot[]>([])

  useEffect(() => {
    if (!zadania) return
    const przeniesione = ruchy.filter((r) => r.action === 'przeniesione' && r.to_date)
    // pierwsze wczytanie: to, co już przeniesione, nie lata
    if (znane.current) {
      const nowe = przeniesione
        .filter((r) => !znane.current!.has(r.id))
        .map((r) => ({ id: r.id, tytul: zadania.find((z) => z.id === r.task_id)?.title ?? 'Zadanie', data: r.to_date! }))
      if (nowe.length) setOdloty((o) => [...o, ...nowe])
    }
    znane.current = new Set(przeniesione.map((r) => r.id))
  }, [zadania, ruchy])

  if (!animacje) return null
  return (
    <div aria-hidden="true" className="pointer-events-none">
      {odloty.map((o, i) => (
        <motion.div
          key={o.id}
          className="mt-1.5 flex items-center gap-2 rounded-xl border border-accent/40 bg-shell px-3 py-2 text-xs"
          initial={{ x: 0, opacity: 1, rotateY: 0 }}
          animate={{ x: 320, opacity: 0, rotateY: 35 }}
          transition={{ duration: 0.9, delay: 0.2 + i * 0.15, ease: 'easeIn' }}
          onAnimationComplete={() => setOdloty((l) => l.filter((x) => x.id !== o.id))}
        >
          {ikona}
          <span className="min-w-0 flex-1 truncate">{o.tytul}</span>
          <span className="text-muted">{krotkaData(o.data)}</span>
        </motion.div>
      ))}
    </div>
  )
}
