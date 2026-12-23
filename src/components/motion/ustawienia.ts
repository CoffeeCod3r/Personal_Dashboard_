import { createContext } from 'react'

export const EASE = [0.22, 1, 0.36, 1] as const

/** Wejście kart: kontener podaje stan, karty animują się po kolei. */
export const kaskada = {
  ukryta: { opacity: 0, scale: 0.97 },
  widoczna: { opacity: 1, scale: 1, transition: { duration: 0.35, ease: EASE, staggerChildren: 0.05 } },
}
export const karta = {
  ukryta: { opacity: 0, y: 16 },
  widoczna: { opacity: 1, y: 0, transition: { duration: 0.35, ease: EASE } },
}

/** `trwa`: ekran startowy jeszcze zasłania aplikację. `logoWSplashu`: logo jeszcze nie odleciało. */
export const SplashContext = createContext({ trwa: false, logoWSplashu: false })
