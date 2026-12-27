import { createContext } from 'react'
import { poziomEfektow } from '../three-d/efekty'

export const EASE = [0.22, 1, 0.36, 1] as const

/** Wejście kart: kontener podaje stan, karty animują się po kolei. */
export const kaskada = {
  ukryta: { opacity: 0, scale: 0.97 },
  widoczna: { opacity: 1, scale: 1, transition: { duration: 0.35, ease: EASE, staggerChildren: 0.05 } },
}
export const karta = {
  // karty wlatują z głębi; przy wyłączonych efektach tylko się pojawiają
  ukryta: () =>
    poziomEfektow() === 'wylaczone' ? { opacity: 0 } : { opacity: 0, z: -200, rotateX: 12, transformPerspective: 1000 },
  widoczna: { opacity: 1, z: 0, rotateX: 0, transition: { duration: 0.45, ease: EASE } },
}

/** `trwa`: ekran startowy jeszcze zasłania aplikację. `logoWSplashu`: logo jeszcze nie odleciało. */
export const SplashContext = createContext({ trwa: false, logoWSplashu: false })
