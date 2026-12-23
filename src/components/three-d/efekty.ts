import { useReducedMotion } from 'framer-motion'
import { useSyncExternalStore } from 'react'
import { czytaj, sluchaj } from '../../lib/ustawienia'

export const KLUCZ_3D = 'efekty3d'
const slaby = (navigator.hardwareConcurrency ?? 8) <= 2

/**
 * trzyD – przełącznik z Ustawień; animacje – jednorazowe obroty i wloty;
 * ruch – śledzenie kursora i ruch w pętli (wyłączone też na słabym sprzęcie).
 */
export function useEfekty() {
  const trzyD = useSyncExternalStore(sluchaj, () => czytaj(KLUCZ_3D) !== '0')
  const bezRuchu = useReducedMotion()
  const animacje = trzyD && !bezRuchu
  return { trzyD, animacje, ruch: animacje && !slaby, slaby }
}
