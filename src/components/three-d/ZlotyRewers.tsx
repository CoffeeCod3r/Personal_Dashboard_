import { AnimatePresence, motion } from 'framer-motion'
import { Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { krotkaData } from '../../lib/date'
import { czytaj, dataZdobycia, zapisz } from '../../lib/ustawienia'
import { useEfekty } from './efekty'

/** Karta celu osiągniętego w 100% obraca się na złoty rewers z datą zdobycia. */
export default function ZlotyRewers({ id, tytul }: { id: string; tytul: string }) {
  const { trzyD } = useEfekty()
  const [widoczny, setWidoczny] = useState(false)
  const klucz = `rewers:${id}`

  // za pierwszym razem obraca się sam, potem na przycisk
  useEffect(() => {
    if (!trzyD || czytaj(klucz)) return
    const t = setTimeout(() => {
      zapisz(klucz, '1')
      setWidoczny(true)
    }, 600)
    return () => clearTimeout(t)
  }, [klucz, trzyD])

  if (!trzyD) return null
  const data = dataZdobycia(id)
  return (
    <>
      <button
        type="button"
        onClick={() => setWidoczny(true)}
        aria-label={`Złoty rewers: ${tytul}`}
        className="absolute top-2 right-2 z-10 cursor-pointer rounded-full bg-[#f5c451] p-1.5 text-[#78350f]"
      >
        <Trophy size={13} />
      </button>
      <AnimatePresence>
        {widoczny && (
          <motion.button
            type="button"
            onClick={() => setWidoczny(false)}
            className="absolute inset-0 z-20 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl bg-linear-to-br from-[#fde68a] via-[#f5c451] to-[#b45309] p-4 text-center text-[#451a03]"
            initial={{ rotateY: 90, transformPerspective: 900 }}
            animate={{ rotateY: 0, transformPerspective: 900 }}
            exit={{ rotateY: 90, opacity: 0 }}
            transition={{ duration: 0.45 }}
          >
            <Trophy size={32} />
            <span className="text-sm font-bold">{tytul}</span>
            <span className="text-xs">{data ? `Zdobyte ${krotkaData(data)}` : 'Zdobyte'}</span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  )
}
