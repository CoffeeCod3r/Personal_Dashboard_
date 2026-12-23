import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { ODBLOKOWANO, type Odznaka } from '../../lib/odblokuj'
import Medal3D from '../three-d/Medal3D'
import Sparkles from './Sparkles'

/** Pokazuje odznaki po kolei; każda znika po 2,5 s albo po kliknięciu. */
export default function UnlockBadge() {
  const [kolejka, setKolejka] = useState<(Odznaka & { id: number })[]>([])
  const odznaka = kolejka[0]

  useEffect(() => {
    let id = 0
    const dodaj = (e: Event) =>
      setKolejka((k) => [...k, { ...(e as CustomEvent<Odznaka>).detail, id: ++id }])
    window.addEventListener(ODBLOKOWANO, dodaj)
    return () => window.removeEventListener(ODBLOKOWANO, dodaj)
  }, [])

  useEffect(() => {
    if (!odznaka) return
    const t = setTimeout(() => setKolejka((k) => k.slice(1)), 2500)
    return () => clearTimeout(t)
  }, [odznaka])

  return (
    <AnimatePresence mode="wait">
      {odznaka && (
        <motion.div
          key={odznaka.id}
          role="status"
          onClick={() => setKolejka((k) => k.slice(1))}
          className="fixed inset-0 z-80 flex cursor-pointer items-center justify-center bg-black/50 p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="relative">
            <motion.div
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 16 }}
              className={`rounded-3xl border bg-card text-center shadow-[0_0_90px_-10px_rgb(139_92_246/0.9)] ${
                odznaka.duza ? 'zloty w-80 p-10' : 'w-72 border-accent/50 p-7'
              }`}
            >
              <span className="mb-3 flex justify-center">
                <Medal3D nr={odznaka.nr} zloty={odznaka.duza} rozmiar={odznaka.duza ? 96 : 72} wlot opis={odznaka.tytul} />
              </span>
              <p className={`font-semibold ${odznaka.duza ? 'text-2xl' : 'text-lg'}`}>{odznaka.naglowek ?? 'Odblokowano!'}
              </p>
              <p className="mt-1 text-sm break-words">{odznaka.tytul}</p>
              {odznaka.opis && <p className="mt-1 text-xs text-muted">{odznaka.opis}</p>}
            </motion.div>
            <Sparkles ile={odznaka.duza ? 30 : 22} zasieg={odznaka.duza ? 230 : 170} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
