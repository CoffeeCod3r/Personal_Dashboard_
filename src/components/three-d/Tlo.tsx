import { useEffect } from 'react'
import { poziomEfektow, useEfekty } from './efekty'

/** Zorza w tle oraz efekty globalne: światło i nachylenie kart za kursorem, fala po kliknięciu. */
export default function Tlo() {
  const { poziom, ruch } = useEfekty()

  useEffect(() => {
    document.documentElement.dataset.efekty = poziom
  }, [poziom])

  useEffect(() => {
    if (!ruch) return
    let klatka = 0
    let karta: HTMLElement | null = null
    const zeruj = (el: HTMLElement) => ['--rx', '--ry', '--px', '--py'].forEach((v) => el.style.removeProperty(v))
    const ruchMyszy = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      cancelAnimationFrame(klatka)
      klatka = requestAnimationFrame(() => {
        const el = (e.target as Element).closest?.<HTMLElement>('.unosi') ?? null
        if (karta && karta !== el) zeruj(karta)
        karta = el
        if (!el) return
        const r = el.getBoundingClientRect()
        const x = (e.clientX - r.left) / r.width - 0.5
        const y = (e.clientY - r.top) / r.height - 0.5
        // duże karty nachylają się słabiej, żeby dało się w nie celować
        const kat = 8 * Math.min(1, 300 / Math.max(r.width, r.height))
        el.style.setProperty('--mx', `${e.clientX - r.left}px`)
        el.style.setProperty('--my', `${e.clientY - r.top}px`)
        el.style.setProperty('--rx', `${-y * kat}deg`)
        el.style.setProperty('--ry', `${x * kat}deg`)
        el.style.setProperty('--px', `${x * 6}px`)
        el.style.setProperty('--py', `${y * 6}px`)
      })
    }
    window.addEventListener('pointermove', ruchMyszy, { passive: true })
    return () => {
      cancelAnimationFrame(klatka)
      window.removeEventListener('pointermove', ruchMyszy)
      if (karta) zeruj(karta)
    }
  }, [ruch])

  useEffect(() => {
    const fala = (e: PointerEvent) => {
      if (poziomEfektow() === 'wylaczone' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const przycisk = (e.target as Element).closest?.('button:not(:disabled)')
      if (!przycisk) return
      const r = przycisk.getBoundingClientRect()
      // osobna warstwa nad przyciskiem: nie zmienia jego układu
      const ramka = document.createElement('span')
      ramka.setAttribute('aria-hidden', 'true')
      ramka.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;overflow:hidden;pointer-events:none;z-index:90;border-radius:${getComputedStyle(przycisk).borderRadius}`
      const kolo = document.createElement('span')
      const d = Math.max(r.width, r.height) * 2
      kolo.style.cssText = `position:absolute;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px;width:${d}px;height:${d}px;border-radius:50%;background:rgb(255 255 255 / 0.25)`
      ramka.append(kolo)
      document.body.append(ramka)
      kolo.animate([{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], {
        duration: 450,
        easing: 'ease-out',
      }).onfinish = () => ramka.remove()
    }
    window.addEventListener('pointerdown', fala)
    return () => window.removeEventListener('pointerdown', fala)
  }, [])

  if (poziom === 'wylaczone') return null
  return (
    <div aria-hidden="true" className="aurora">
      <span />
      <span />
      <span />
    </div>
  )
}
