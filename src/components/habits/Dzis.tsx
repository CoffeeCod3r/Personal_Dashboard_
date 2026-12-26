import { motion } from 'framer-motion'
import { Flame, Heart, Minus } from 'lucide-react'
import { pory, seria, wartosc, zrobiony, type Logi, type Nawyk } from '../../lib/habits'
import { ikony } from './ikony'

const liczba = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 })

function Ptak({ widoczny }: { widoczny: boolean }) {
  return (
    <span
      className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${widoczny ? 'border-accent bg-accent' : 'border-white/20'}`}
    >
      {widoczny && (
        <svg viewBox="0 0 12 12" className="size-3.5">
          <motion.path
            d="M2 6.5 4.8 9 10 3"
            fill="none"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.3 }}
          />
        </svg>
      )}
    </span>
  )
}

/** Szklanka, która napełnia się wodą z falą na powierzchni. */
function Szklanka({ ile }: { ile: number }) {
  const poziom = 30 - Math.min(1, ile) * 26
  return (
    <svg viewBox="0 0 24 32" className="h-9 w-7 shrink-0" aria-hidden>
      <clipPath id="szklanka">
        <path d="M3 2h18l-2.2 27a2 2 0 0 1-2 1.8H7.200a2 2 0 0 1-2-1.8z" />
      </clipPath>
      <g clipPath="url(#szklanka)">
        <g style={{ transform: `translateY(${poziom}px)`, transition: 'transform 0.5s ease-out' }}>
          {ile > 0 && <path className="fala" d="M-24 2q6-3 12 0t12 0 12 0 12 0 12 0V40H-24z" fill="#8b5cf6" />}
        </g>
      </g>
      <path d="M3 2h18l-2.2 27a2 2 0 0 1-2 1.8H7.200a2 2 0 0 1-2-1.8z" fill="none" stroke="rgb(255 255 255 / 0.35)" strokeWidth="1.5" />
    </svg>
  )
}

export default function Dzis({
  nawyki,
  logi,
  dzis,
  ustaw,
}: {
  nawyki: Nawyk[] // aktywne i zaplanowane na dziś
  logi: Logi
  dzis: string
  ustaw: (n: Nawyk, v: number) => void
}) {
  const gotowe = nawyki.filter((n) => zrobiony(logi, n, dzis)).length
  const wszystko = nawyki.length > 0 && gotowe === nawyki.length

  if (!nawyki.length) return <p className="text-xs text-muted">Na dziś nie ma nawyków. Włącz je w zakładce „Edytuj”.</p>

  return (
    <>
      <div className="mb-4 flex items-center gap-3 text-xs text-muted">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-linear-to-r from-accent to-accent-2 transition-[width] duration-300"
            style={{ width: `${(gotowe / nawyki.length) * 100}%` }}
          />
        </div>
        {gotowe} z {nawyki.length}
      </div>

      {wszystko && (
        <p role="status" className="relative mb-4 text-center text-sm font-medium text-accent-2">
          Wszystkie nawyki na dziś ✓
          {Array.from({ length: 10 }, (_, i) => {
            const kat = (i / 10) * 2 * Math.PI
            return (
              <motion.span
                key={i}
                aria-hidden
                className="absolute top-1/2 left-1/2 size-1.5 rounded-full bg-accent-2"
                initial={{ x: 0, y: 0, opacity: 1 }}
                animate={{ x: Math.cos(kat) * 120, y: Math.sin(kat) * 36, opacity: 0 }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            )
          })}
        </p>
      )}

      {pory.map((p) => {
        const lista = nawyki.filter((n) => n.part_of_day === p.id)
        if (!lista.length) return null
        return (
          <section key={p.id} className="mb-4">
            <h3 className="mb-1.5 text-[11px] text-muted">{p.nazwa}</h3>
            <ul className="space-y-1.5">
              {lista.map((n) => {
                const Ikona = ikony[n.icon ?? ''] ?? Heart
                const v = wartosc(logi, n, dzis)
                const ok = zrobiony(logi, n, dzis)
                const ileDni = seria(logi, n, dzis)
                const nastepna = n.kind === 'check' ? (ok ? 0 : 1) : Math.round((v + n.step) * 100) / 100
                const jednostka = n.unit ? ` ${n.unit}` : ''
                return (
                  <li
                    key={n.id}
                    onClick={() => ustaw(n, nastepna)}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border border-line bg-shell px-3 py-2.5 select-none ${ok && n.kind === 'check' ? 'opacity-60' : ''}`}
                  >
                    {n.kind === 'amount' && n.icon === 'droplet' ? (
                      <Szklanka ile={v / n.target} />
                    ) : (
                      <Ikona size={18} className="shrink-0 text-accent-2" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[13px]">
                        <span className="truncate">{n.name}</span>
                        {ileDni >= 2 && (
                          <span className="flex items-center gap-0.5 text-[11px] text-muted" title="Dni z rzędu">
                            <Flame size={11} />
                            {ileDni}
                          </span>
                        )}
                      </p>
                      {n.kind === 'amount' && (
                        <>
                          <p className="text-[11px] text-muted">
                            {liczba.format(v)} / {liczba.format(n.target)}
                            {jednostka}
                          </p>
                          {n.icon !== 'droplet' && (
                            <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                              <div className="h-full bg-accent" style={{ width: `${Math.min(1, v / n.target) * 100}%` }} />
                            </div>
                          )}
                        </>
                      )}
                    </div>
                    {n.kind === 'check' ? (
                      <button type="button" role="checkbox" aria-checked={ok} aria-label={n.name} className="cursor-pointer">
                        <Ptak widoczny={ok} />
                      </button>
                    ) : (
                      <>
                        {ok && <Ptak widoczny />}
                        <button
                          type="button"
                          aria-label={`Odejmij: ${n.name}`}
                          disabled={v <= 0}
                          onClick={(e) => {
                            e.stopPropagation()
                            ustaw(n, Math.max(0, Math.round((v - n.step) * 100) / 100))
                          }}
                          className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-card disabled:opacity-40"
                        >
                          <Minus size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Dodaj: ${n.name}`}
                          className="shrink-0 cursor-pointer rounded-full bg-linear-to-r from-accent to-accent-2 px-2.5 py-2 text-[11px] font-medium whitespace-nowrap"
                        >
                          +{liczba.format(n.step)}
                          {jednostka}
                        </button>
                      </>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}
