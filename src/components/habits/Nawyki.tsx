import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { ListChecks, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { dataPoPolsku } from '../../lib/date'
import { dzisWarszawa, pobierzNawyki, zapiszLog, zaplanowany, zrobiony, type Logi, type Nawyk } from '../../lib/habits'
import { useEfekty } from '../three-d/efekty'
import Dzis from './Dzis'
import Edycja from './Edycja'
import Historia from './Historia'

const widoki = ['Dziś', 'Historia', 'Edytuj'] as const

/** iOS pyta o zgodę na czujnik przechyłu; inne przeglądarki nie. */
const Czujnik = window.DeviceOrientationEvent as
  | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> })
  | undefined
const dotyk = window.matchMedia('(pointer: coarse)').matches

/** Pigułka przy lewej krawędzi i wysuwany panel nawyków. */
export default function Nawyki() {
  const [otwarty, setOtwarty] = useState(false)
  const [widok, setWidok] = useState<(typeof widoki)[number]>('Dziś')
  const [nawyki, setNawyki] = useState<Nawyk[] | null>(null)
  const [logi, setLogi] = useState<Logi>({})
  const [dzis, setDzis] = useState(dzisWarszawa)
  const [blad, setBlad] = useState('')
  const przeciaganie = useDragControls()
  const przeciagnieto = useRef(false)
  const panel = useRef<HTMLElement>(null)
  const { trzyD, ruch } = useEfekty()
  const [zgoda, setZgoda] = useState(() => typeof Czujnik?.requestPermission !== 'function')

  useEffect(() => {
    if (!otwarty || !ruch || !dotyk || !zgoda) return
    const przechyl = (e: DeviceOrientationEvent) => {
      if (e.gamma === null) return
      panel.current?.style.setProperty('--przechyl', `${Math.max(-18, Math.min(18, -e.gamma / 2))}deg`)
    }
    window.addEventListener('deviceorientation', przechyl)
    return () => window.removeEventListener('deviceorientation', przechyl)
  }, [otwarty, ruch, zgoda])

  const pobierz = useCallback(
    () =>
      pobierzNawyki()
        .then((d) => {
          setNawyki(d.nawyki)
          setLogi(d.logi)
        })
        .catch((e: Error) => setBlad(e.message)),
    [],
  )
  useEffect(() => {
    pobierz()
  }, [pobierz, dzis, otwarty])

  // po zamknięciu i otwarciu panelu wcześniejsze przeciągnięcie już się nie liczy
  useEffect(() => {
    przeciagnieto.current = false
  }, [otwarty])

  // o północy (w Warszawie) zaczyna się nowy dzień
  useEffect(() => {
    const t = setInterval(() => setDzis(dzisWarszawa()), 30_000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const klawisz = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return setOtwarty(false)
      const cel = e.target as HTMLElement
      if (e.key.toLowerCase() !== 'h' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (cel.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(cel.tagName)) return
      setOtwarty((o) => !o)
    }
    window.addEventListener('keydown', klawisz)
    return () => window.removeEventListener('keydown', klawisz)
  }, [])

  function ustaw(n: Nawyk, v: number) {
    setBlad('')
    const data = dzisWarszawa()
    setLogi((l) => ({ ...l, [`${n.id}|${data}`]: v }))
    zapiszLog(n.id, data, v).catch((e: Error) => {
      setBlad(e.message)
      pobierz()
    })
  }

  async function zapisz(akcja: () => Promise<unknown>) {
    setBlad('')
    let ok = true
    try {
      await akcja()
    } catch (e) {
      setBlad((e as Error).message)
      ok = false
    }
    await pobierz()
    return ok
  }

  const aktywne = (nawyki ?? []).filter((n) => n.active)
  const naDzis = aktywne.filter((n) => zaplanowany(n, dzis))
  const gotowe = naDzis.filter((n) => zrobiony(logi, n, dzis)).length
  const wszystko = naDzis.length > 0 && gotowe === naDzis.length
  const [r, m, d] = dzis.split('-').map(Number)

  return (
    <>
      <button
        type="button"
        onClick={() => setOtwarty(true)}
        aria-label={`Nawyki: ${gotowe} z ${naDzis.length} zrobione (skrót H)`}
        className={`fixed top-1/2 left-0 z-30 flex w-8 -translate-y-1/2 cursor-pointer flex-col items-center gap-1 rounded-r-2xl border border-l-0 border-accent/60 py-3 text-[10px] font-medium shadow-[0_0_24px_-6px_rgb(139_92_246/0.9)] ${
          wszystko ? 'bg-linear-to-b from-accent to-accent-2' : 'bg-card'
        }`}
      >
        <ListChecks size={16} />
        {gotowe}/{naDzis.length}
      </button>

      <AnimatePresence>
        {otwarty && (
          <div className="fixed inset-0 z-75">
            <motion.div
              className="absolute inset-0 bg-black/50 backdrop-blur-xs"
              onClick={() => setOtwarty(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.aside
              ref={panel}
              style={{ originX: 0, transformPerspective: trzyD ? 1000 : 0 }}
              role="dialog"
              aria-modal="true"
              aria-label="Nawyki"
              className="absolute inset-y-0 left-0 flex w-[88%] touch-pan-y flex-col rounded-r-3xl border-r border-accent/40 bg-card p-4 sm:w-90"
              initial={trzyD ? { rotateY: -80, opacity: 0.2, x: 0 } : { opacity: 0 }}
              animate={{ rotateY: 0, opacity: 1, x: 0 }}
              exit={trzyD ? { rotateY: -80, opacity: 0, x: -60 } : { opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              drag="x"
              dragListener={false}
              dragControls={przeciaganie}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={{ left: 1, right: 0 }}
              onPointerDown={(e) => {
                przeciagnieto.current = false
                if (!(e.target as HTMLElement).closest('input, select, textarea, [data-nie-ciagnij]')) przeciaganie.start(e)
              }}
              onDrag={(_, info) => {
                if (Math.abs(info.offset.x) > 8) przeciagnieto.current = true
              }}
              onDragEnd={(_, info) => info.offset.x < -80 && setOtwarty(false)}
              onKeyDown={() => (przeciagnieto.current = false)}
              // po przeciągnięciu puszczenie palca nie może niczego odhaczyć
              onClickCapture={(e) => przeciagnieto.current && e.stopPropagation()}
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">Nawyki – dziś</h2>
                  <p className="text-[11px] text-muted first-letter:uppercase">{dataPoPolsku(new Date(r, m - 1, d))}</p>
                </div>
                <button type="button" autoFocus onClick={() => setOtwarty(false)} aria-label="Zamknij" className="cursor-pointer p-1">
                  <X size={18} />
                </button>
              </div>

              {blad && (
                <p role="alert" className="mb-2 text-xs text-minus">
                  {blad}
                </p>
              )}

              <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
                {nawyki === null ? (
                  !blad && <p className="text-xs text-muted">Wczytuję…</p>
                ) : widok === 'Dziś' ? (
                  <Dzis nawyki={naDzis} logi={logi} dzis={dzis} ustaw={ustaw} />
                ) : widok === 'Historia' ? (
                  <Historia nawyki={aktywne} logi={logi} dzis={dzis} />
                ) : (
                  <Edycja nawyki={nawyki} zapisz={zapisz} />
                )}
              </div>

              {ruch && dotyk && !zgoda && (
                <button
                  type="button"
                  onClick={() => Czujnik!.requestPermission!().then((o) => setZgoda(o === 'granted')).catch(console.error)}
                  className="mt-2 cursor-pointer self-center rounded-full border border-accent/50 px-3 py-1.5 text-[11px]"
                >
                  Woda za przechyłem telefonu
                </button>
              )}

              <div role="tablist" className="mt-3 flex gap-1.5">
                {widoki.map((w) => (
                  <button
                    key={w}
                    type="button"
                    role="tab"
                    aria-selected={widok === w}
                    onClick={() => setWidok(w)}
                    className={`flex-1 cursor-pointer rounded-full py-2 text-xs ${widok === w ? 'bg-linear-to-r from-accent to-accent-2' : 'bg-shell text-muted'}`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
