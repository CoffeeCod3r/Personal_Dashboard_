import { useCallback } from 'react'
import { poziomEfektow } from '../three-d/efekty'

/* Kliknięta karta celu „rośnie” do nagłówka strony celu (FLIP przez Web Animations). */
let skad: { r: DOMRect; czas: number } | null = null

export const zapamietajKarte = (el: Element) => {
  skad = { r: el.getBoundingClientRect(), czas: Date.now() }
}

export function useRozwiniecie() {
  return useCallback((el: HTMLElement | null) => {
    if (!el || !skad || Date.now() - skad.czas > 1500 || poziomEfektow() === 'wylaczone') return
    const { r } = skad
    skad = null
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const cel = el.getBoundingClientRect()
    el.animate(
      [
        {
          transformOrigin: 'top left',
          transform: `translate(${r.left - cel.left}px, ${r.top - cel.top}px) scale(${r.width / cel.width}, ${r.height / cel.height})`,
          opacity: 0.4,
        },
        { transformOrigin: 'top left', transform: 'none', opacity: 1 },
      ],
      { duration: 450, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    )
  }, [])
}
