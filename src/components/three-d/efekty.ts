import { useReducedMotion } from 'framer-motion'
import { useSyncExternalStore } from 'react'
import { czytaj, sluchaj } from '../../lib/ustawienia'

export type Poziom = 'pelne' | 'lekkie' | 'wylaczone'
export const KLUCZ_EFEKTY = 'efekty'
export const KLUCZ_BATERIA = 'bateria3d'

export const slaby = (navigator.hardwareConcurrency ?? 8) <= 2
const telefon = window.matchMedia('(pointer: coarse)').matches

export function poziomEfektow(): Poziom {
  const zapisany = czytaj(KLUCZ_EFEKTY)
  if (zapisany === 'pelne' || zapisany === 'lekkie' || zapisany === 'wylaczone') return zapisany
  if (czytaj('efekty3d') === '0') return 'wylaczone' // stary przełącznik
  return telefon || slaby ? 'lekkie' : 'pelne'
}

/**
 * trzyD – efekty w ogóle włączone; animacje – jednorazowe obroty i wloty;
 * ruch – śledzenie kursora i ruch w pętli (tylko „Pełne”).
 */
export function useEfekty() {
  const poziom = useSyncExternalStore(sluchaj, poziomEfektow)
  const bezRuchu = useReducedMotion()
  const trzyD = poziom !== 'wylaczone'
  const animacje = trzyD && !bezRuchu
  return { poziom, trzyD, animacje, ruch: animacje && poziom === 'pelne', slaby }
}
