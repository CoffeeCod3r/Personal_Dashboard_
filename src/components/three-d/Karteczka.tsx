import { motion, useAnimationControls } from 'framer-motion'
import type { ReactNode } from 'react'
import type { Status } from '../../lib/ideas'
import { useEfekty } from './efekty'

const kolory: Record<Status, string> = {
  na_pozniej: 'border-line bg-card',
  w_realizacji: 'border-accent/60 bg-[#24184d]',
  zrobione: 'border-plus/40 bg-[#132a2a]',
  odrzucone: 'border-line bg-shell',
}

type Props = {
  status: Status
  nr: number
  /** `obroc` chowa kartkę bokiem, wykonuje zmianę i pokazuje drugą stronę */
  children: (obroc: (zmiana: () => Promise<unknown>) => Promise<void>) => ReactNode
}

/** Lekko pochylona kartka; na hover prostuje się i unosi. */
export default function Karteczka({ status, nr, children }: Props) {
  const { trzyD, ruch, animacje } = useEfekty()
  const kartka = useAnimationControls()
  const spoczynek = trzyD ? { rotate: nr % 2 ? 0.6 : -0.6, rotateX: 5 } : { rotate: 0, rotateX: 0 }

  async function obroc(zmiana: () => Promise<unknown>) {
    if (!animacje) return void (await zmiana())
    await kartka.start({ rotateY: 90, transition: { duration: 0.2 } })
    await zmiana()
    kartka.set({ rotateY: -90 })
    await kartka.start({ rotateY: 0, transition: { duration: 0.25 } })
  }

  return (
    <motion.li style={{ transformPerspective: 800 }} animate={kartka}>
      <motion.div
        style={{ transformPerspective: 800 }}
        animate={spoczynek}
        whileHover={ruch ? { rotate: 0, rotateX: 0, y: -4 } : undefined}
        transition={{ duration: 0.2 }}
        className={`rounded-2xl border p-4 ${kolory[status]} ${trzyD ? 'shadow-[0_14px_20px_-14px_rgb(0_0_0/0.9)]' : ''}`}
      >
        {children(obroc)}
      </motion.div>
    </motion.li>
  )
}
