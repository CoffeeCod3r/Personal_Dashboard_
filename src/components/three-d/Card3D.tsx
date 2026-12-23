import { motion, useMotionValue, useSpring } from 'framer-motion'
import { CreditCard, Target, Wifi } from 'lucide-react'
import { useEffect, useState, type PointerEvent, type ReactNode } from 'react'
import { dniDo, krotkaData } from '../../lib/date'
import { pobierzDlugi } from '../../lib/debts'
import { postep, type Cel } from '../../lib/goals'
import CountUp from '../motion/CountUp'
import Karta from '../pulpit/Karta'
import { useEfekty } from './efekty'

const zl = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' })
type Splaty = { splacono: number; razem: number; rata?: { wierzyciel: string; kwota: number; termin: string } }

/** iOS pyta o zgodę na czujnik przechyłu; inne przeglądarki nie. */
const Czujnik = window.DeviceOrientationEvent as
  | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> })
  | undefined

function useSplaty(): Splaty | null {
  const [splaty, setSplaty] = useState<Splaty | null>(null)
  useEffect(() => {
    pobierzDlugi()
      .then(({ dlugi, raty }) => {
        const nastepna = raty.find((r) => !r.paid)
        setSplaty({
          splacono: raty.filter((r) => r.paid).reduce((s, r) => s + Number(r.amount), 0),
          razem: dlugi.reduce((s, d) => s + Number(d.total), 0),
          rata: nastepna && {
            wierzyciel: dlugi.find((d) => d.id === nastepna.debt_id)?.creditor ?? 'Dług',
            kwota: Number(nastepna.amount),
            termin: nastepna.due_date,
          },
        })
      })
      .catch(console.error)
  }, [])
  return splaty
}

/** Strona karty: przód albo tył, z lekkim odblaskiem. */
function Strona({ tyl, children }: { tyl?: boolean; children: ReactNode }) {
  return (
    <span
      className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-xl bg-linear-to-br from-[#7c3aed] via-[#a855f7] to-[#c084fc] p-4 text-white backface-hidden"
      style={tyl ? { transform: 'rotateY(180deg)' } : undefined}
    >
      {children}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-br from-white/25 via-transparent to-transparent" />
    </span>
  )
}

/** Karta „Cele 2027” z grubością na podeście; kliknięcie obraca ją na tył z długami. */
export default function Card3D({ cel }: { cel?: Cel }) {
  const { trzyD, ruch, animacje } = useEfekty()
  const [obrocona, setObrocona] = useState(false)
  const [zgoda, setZgoda] = useState(false)
  const [aktywna, setAktywna] = useState(false)
  const splaty = useSplaty()
  const dni = Math.max(0, dniDo('2027-11-25'))

  // pochylenie od -0,5 do 0,5 – z kursora albo z czujnika telefonu
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const obrotY = useSpring(0)
  const obrotX = useSpring(12)
  const polysk = useMotionValue('0%')
  const jasnosc = useSpring(0)
  const trzebaZgody = typeof Czujnik?.requestPermission === 'function'
  const dotyk = window.matchMedia('(pointer: coarse)').matches

  useEffect(() => {
    const ustaw = () => {
      obrotY.set(x.get() * 20)
      obrotX.set(12 - y.get() * 20)
      polysk.set(`${x.get() * 120}%`)
    }
    const a = x.on('change', ustaw)
    const b = y.on('change', ustaw)
    return () => {
      a()
      b()
    }
  }, [x, y, obrotX, obrotY, polysk])

  useEffect(() => {
    if (!ruch || !dotyk || (trzebaZgody && !zgoda)) return
    const przechyl = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return
      const ogranicz = (v: number) => Math.min(0.5, Math.max(-0.5, v))
      x.set(ogranicz(e.gamma / 60))
      // telefon trzyma się zwykle pod kątem ok. 45°
      y.set(ogranicz((e.beta - 45) / 60))
      jasnosc.set(0.8)
    }
    window.addEventListener('deviceorientation', przechyl)
    return () => window.removeEventListener('deviceorientation', przechyl)
  }, [ruch, dotyk, trzebaZgody, zgoda, x, y, jasnosc])

  function kursor(e: PointerEvent<HTMLDivElement>) {
    if (!ruch || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    x.set((e.clientX - r.left) / r.width - 0.5)
    y.set((e.clientY - r.top) / r.height - 0.5)
    jasnosc.set(1)
    setAktywna(true)
  }
  function wyjscie() {
    x.set(0)
    y.set(0)
    jasnosc.set(0)
    setAktywna(false)
  }

  const przod = (
    <Strona>
      <svg aria-hidden="true" viewBox="0 0 200 120" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path d="M0 80 C50 40 90 110 200 30 L200 120 L0 120 Z" fill="rgb(255 255 255 / 0.10)" />
        <path d="M0 100 C60 70 120 120 200 60 L200 120 L0 120 Z" fill="rgb(76 29 149 / 0.35)" />
      </svg>
      <span className="relative flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-semibold">
          <Target size={14} />
          Cele 2027
        </span>
        <Wifi size={14} className="rotate-90" />
      </span>
      <span aria-hidden="true" className="relative h-5 w-7 rounded-[4px] bg-linear-to-br from-[#fde68a] to-[#b45309] opacity-90" />
      <span className="relative text-left">
        <span className="block text-xl font-semibold">
          <CountUp n={dni} /> dni <span className="text-[11px] font-normal text-white/80">do końca spłat</span>
        </span>
        <span className="flex justify-between text-[11px]">
          <span>Michał</span>
          <span>25.11.2027</span>
        </span>
      </span>
    </Strona>
  )

  const tyl = (
    <Strona tyl>
      <span className="relative text-left text-xs font-semibold">
        Cel 1: {cel ? `${Math.round(postep(cel) * 100)}%` : '–'}
      </span>
      {splaty ? (
        <>
          <span className="relative text-left text-[11px]">
            <span className="block text-white/80">Następna rata</span>
            {splaty.rata ? (
              <span className="block text-[13px] font-medium">
                {splaty.rata.wierzyciel} · {zl.format(splaty.rata.kwota)} zł
                <span className="block text-[11px] font-normal">{krotkaData(splaty.rata.termin)}</span>
              </span>
            ) : (
              <span className="block text-[13px] font-medium">Brak rat do zapłaty</span>
            )}
          </span>
          <span className="relative text-left text-[11px]">
            spłacono {zl.format(splaty.splacono)} z {zl.format(splaty.razem)} zł
          </span>
        </>
      ) : (
        <span className="relative text-left text-[11px]">Ładuję długi…</span>
      )}
    </Strona>
  )

  if (!trzyD) {
    return (
      <Karta Ikona={CreditCard} tytul="Karta Cele 2027" wyrozniona>
        <button type="button" onClick={() => setObrocona((o) => !o)} className="relative block aspect-[1.586] w-full max-w-64 cursor-pointer self-center">
          {obrocona ? <span className="contents [&>span]:!transform-none">{tyl}</span> : przod}
        </button>
      </Karta>
    )
  }

  return (
    <Karta Ikona={CreditCard} tytul="Karta Cele 2027" wyrozniona>
      <div className="flex flex-1 flex-col items-center justify-center">
        <div className={`w-full max-w-64 ${ruch ? 'unoszenie' : ''}`} style={{ perspective: 800 }}>
          <motion.div
            onPointerMove={kursor}
            onPointerLeave={wyjscie}
            style={{ rotateX: obrotX, rotateY: obrotY, transformStyle: 'preserve-3d', willChange: aktywna ? 'transform' : undefined }}
          >
            <motion.button
              type="button"
              onClick={() => setObrocona((o) => !o)}
              aria-pressed={obrocona}
              aria-label={obrocona ? 'Karta Cele 2027, tył. Kliknij, aby obrócić' : 'Karta Cele 2027. Kliknij, aby zobaczyć długi'}
              animate={{ rotateY: obrocona ? 180 : 0 }}
              transition={{ duration: animacje ? 0.6 : 0, ease: [0.22, 1, 0.36, 1] }}
              className="relative block aspect-[1.586] w-full cursor-pointer"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* krawędź karty: warstwy za przodem */}
              {[1, 2, 3].map((z) => (
                <span key={z} aria-hidden="true" className="absolute inset-0 rounded-xl bg-[#4c1d95]" style={{ transform: `translateZ(-${z}px)` }} />
              ))}
              {/* przód i tył odsunięte od krawędzi w obie strony */}
              <span className="absolute inset-0" style={{ transformStyle: 'preserve-3d', transform: 'translateZ(0.5px)' }}>
                {przod}
              </span>
              <span className="absolute inset-0" style={{ transformStyle: 'preserve-3d', transform: 'translateZ(-4px)' }}>
                {tyl}
              </span>
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-xl bg-linear-to-r from-transparent via-white/25 to-transparent backface-hidden"
                style={{ x: polysk, opacity: jasnosc, z: 1 }}
              />
            </motion.button>
          </motion.div>
        </div>
        {/* podest: elipsa-walec */}
        <div aria-hidden="true" className="relative -mt-1 h-10 w-full max-w-72">
          <span className="absolute inset-x-6 bottom-0 h-4 rounded-[50%] bg-black/70 blur-md" />
          <span className="absolute inset-x-2 top-3 h-6 rounded-[50%] bg-linear-to-b from-[#1c1540] to-[#08061a]" />
          <span className="absolute inset-x-2 top-1 h-6 rounded-[50%] border-t border-accent-2/70 bg-linear-to-b from-[#2b2160] to-[#16102f]" />
        </div>
        {ruch && dotyk && trzebaZgody && !zgoda && (
          <button
            type="button"
            onClick={() => Czujnik!.requestPermission!().then((o) => setZgoda(o === 'granted')).catch(console.error)}
            className="mt-2 cursor-pointer rounded-full border border-accent/50 px-3 py-1.5 text-[11px]"
          >
            Włącz efekt 3D
          </button>
        )}
      </div>
    </Karta>
  )
}
