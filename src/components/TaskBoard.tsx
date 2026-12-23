import { motion } from 'framer-motion'
import { ListChecks, Minus, Plus } from 'lucide-react'
import { useCallback, useState } from 'react'
import { krotkaData, naTekst } from '../lib/date'
import type { Cel } from '../lib/goals'
import { odblokuj } from '../lib/odblokuj'
import {
  etykietaCelu,
  ileZrobione,
  postepZadania,
  wZakladce,
  type Zakladka,
  type Zadanie,
} from '../lib/tasks'
import type { StanZadan } from '../lib/useZadania'
import FormularzZadania from './FormularzZadania'
import Podskok from './motion/Podskok'
import Ptaszek from './motion/Ptaszek'
import Szkielet from './motion/Szkielet'
import { EASE } from './motion/ustawienia'
import PasekPostepu from './PasekPostepu'

const zakladki: { id: Zakladka; nazwa: string; pusto: string }[] = [
  { id: 'dzis', nazwa: 'Dziś', pusto: 'Na dziś nie ma zadań.' },
  { id: 'tydzien', nazwa: 'Ten tydzień', pusto: 'W tym tygodniu nie ma zadań.' },
  { id: 'miesiac', nazwa: 'Ten miesiąc', pusto: 'W tym miesiącu nie ma zadań.' },
]

type Props = { stan: StanZadan; cele: Cel[]; domyslnyCel?: string }

export default function TaskBoard({ stan, cele, domyslnyCel }: Props) {
  const [zakladka, setZakladka] = useState<Zakladka>('dzis')
  const [formularz, setFormularz] = useState(false)
  const zamknij = useCallback(() => setFormularz(false), [])
  const [pigulka, setPigulka] = useState<string | null>(null)
  const { zadania, odhaczenia, blad, trwa } = stan

  const gotowe = (z: Zadanie) => postepZadania(z, odhaczenia) >= 1
  const lista = (zadania ?? [])
    .filter((z) => wZakladce(z, zakladka, odhaczenia))
    .sort((a, b) => Number(gotowe(a)) - Number(gotowe(b)))
  const zrobione = lista.filter(gotowe).length
  const srednia = lista.length
    ? lista.reduce((s, z) => s + postepZadania(z, odhaczenia), 0) / lista.length
    : 0

  // Gdy lista jest pusta, podpowiadamy, kiedy coś się pojawi.
  const dzis = naTekst(new Date())
  const start = (zadania ?? [])
    .filter((z) => z.active && z.active_from > dzis)
    .map((z) => z.active_from)
    .sort()[0]

  async function odhacz(z: Zadanie) {
    // czy to było ostatnie niezrobione zadanie na dziś?
    const naDzis = (zadania ?? []).filter((x) => wZakladce(x, 'dzis', odhaczenia))
    const ostatnie =
      naDzis.some((x) => x.id === z.id) &&
      naDzis.every((x) => x.id === z.id || gotowe(x)) &&
      ileZrobione(z, odhaczenia) + 1 === z.times_per_period
    if (!(await stan.odhacz(z))) return
    if (z.goal_id && z.goal_increment > 0) setPigulka(z.id)
    if (ostatnie) odblokuj({ tytul: 'Wszystkie zadania na dziś', opis: 'Dzień zamknięty.' })
  }

  return (
    <section className="unosi rounded-2xl border border-line bg-card p-5 shadow-[0_0_60px_-25px_rgb(139_92_246/0.6)]">
      <div className="mb-4 flex items-center gap-3">
        <span className="rounded-lg bg-accent/20 p-1.5 text-accent-2">
          <ListChecks size={16} />
        </span>
        <h2 className="flex-1 text-sm font-medium">Zadania</h2>
        <button
          type="button"
          onClick={() => setFormularz(true)}
          className="flex cursor-pointer items-center gap-1 rounded-full border border-accent/50 px-3 py-1.5 text-[11px] hover:bg-accent/15"
        >
          <Plus size={12} />
          Zadanie
        </button>
      </div>

      <div role="tablist" className="mb-3 flex gap-1.5">
        {zakladki.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={zakladka === t.id}
            onClick={() => setZakladka(t.id)}
            className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] ${
              zakladka === t.id ? 'bg-linear-to-r from-accent to-accent-2' : 'bg-shell text-muted'
            }`}
          >
            {t.nazwa}
          </button>
        ))}
      </div>

      {blad && !formularz && (
        <p role="alert" className="mb-3 text-xs text-minus">
          {blad}{' '}
          <button type="button" onClick={stan.pobierz} className="cursor-pointer text-ink underline">
            Odśwież
          </button>
        </p>
      )}
      {zadania === null && !blad && <Szkielet ile={2} />}

      {zadania !== null && lista.length === 0 && (
        <p className="text-xs text-muted">
          {zakladki.find((t) => t.id === zakladka)!.pusto}
          {start && ` Kolejne zadania startują ${krotkaData(start)}.`}
        </p>
      )}

      {lista.length > 0 && (
        <>
          <p className="mb-1 text-[11px] text-muted">
            <Podskok klucz={zrobione}>
              {zrobione} z {lista.length}
            </Podskok>{' '}
            zrobione
          </p>
          <PasekPostepu wartosc={srednia} />
          <ul className="mt-3 space-y-1.5">
            {lista.map((z) => {
              const ile = ileZrobione(z, odhaczenia)
              const koniec = ile >= z.times_per_period
              const cel = cele.find((c) => c.id === z.goal_id)
              return (
                <motion.li
                  key={z.id}
                  layout="position"
                  initial={false}
                  animate={{ opacity: koniec ? 0.5 : 1 }}
                  transition={{ duration: 0.35, ease: EASE, layout: { duration: 0.45, ease: EASE } }}
                  className="relative flex items-start gap-3 rounded-xl bg-shell px-3 py-2.5"
                >
                  {pigulka === z.id && (
                    <motion.span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-2 left-3 z-10 rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold"
                      initial={{ x: 0, y: 0, opacity: 1 }}
                      animate={{ x: 44, y: 22, opacity: 0 }}
                      transition={{ duration: 0.45, ease: 'easeIn' }}
                      onAnimationComplete={() => setPigulka(null)}
                    >
                      +{z.goal_increment}
                    </motion.span>
                  )}
                  {z.times_per_period === 1 && (
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={koniec}
                      aria-label={z.title}
                      disabled={trwa}
                      onClick={() => (koniec ? stan.cofnij(z) : odhacz(z))}
                      className={`mt-0.5 flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md border ${
                        koniec ? 'border-accent bg-accent' : 'border-white/25'
                      }`}
                    >
                      {koniec && <Ptaszek />}
                    </button>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className={`text-[13px] ${koniec ? 'line-through' : ''}`}>{z.title}</p>
                    {cel && (
                      <span className="inline-block rounded-full bg-accent/20 px-2 py-0.5 text-[10px] text-accent-2">
                        {etykietaCelu(cel)}
                      </span>
                    )}
                    <PasekPostepu wartosc={postepZadania(z, odhaczenia)} />
                  </div>
                  {z.times_per_period > 1 && (
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span className="text-[11px] text-muted">
                        {ile} z {z.times_per_period}
                      </span>
                      <div className="flex gap-1">
                        {ile > 0 && (
                          <button
                            type="button"
                            disabled={trwa}
                            onClick={() => stan.cofnij(z)}
                            aria-label={`Cofnij: ${z.title}`}
                            className="cursor-pointer rounded-full bg-card p-1.5 text-muted"
                          >
                            <Minus size={12} />
                          </button>
                        )}
                        {!koniec && (
                          <button
                            type="button"
                            disabled={trwa}
                            onClick={() => odhacz(z)}
                            aria-label={`Dodaj jedno: ${z.title}`}
                            className="cursor-pointer rounded-full bg-linear-to-r from-accent to-accent-2 px-2.5 py-1 text-[11px]"
                          >
                            +1
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </motion.li>
              )
            })}
          </ul>
        </>
      )}

      {formularz && (
        <FormularzZadania
          cele={cele}
          domyslnyCel={domyslnyCel}
          blad={blad}
          trwa={trwa}
          onZapisz={stan.dodaj}
          onZamknij={zamknij}
        />
      )}
    </section>
  )
}
