import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, ListChecks, Minus, Plus } from 'lucide-react'
import { useCallback, useState } from 'react'
import { dniDo, krotkaData, naTekst } from '../lib/date'
import type { Cel } from '../lib/goals'
import { odblokuj } from '../lib/odblokuj'
import {
  czyZalegle,
  etykietaCelu,
  ileZrobione,
  postepZadania,
  wZakladce,
  type Zakladka,
  type Zadanie,
} from '../lib/tasks'
import { useTematy } from '../lib/tematy'
import type { StanZadan } from '../lib/useZadania'
import FormularzZadania from './FormularzZadania'
import UczZClaude from './matura/UczZClaude'
import Podskok from './motion/Podskok'
import Ptaszek from './motion/Ptaszek'
import Szkielet from './motion/Szkielet'
import { EASE } from './motion/ustawienia'
import PasekPostepu from './PasekPostepu'
import { useEfekty } from './three-d/efekty'
import Ikona3D from './three-d/Ikona3D'
import Odloty from './three-d/Odloty'

const zakladki: { id: Zakladka; nazwa: string; pusto: string }[] = [
  { id: 'dzis', nazwa: 'Dziś', pusto: 'Na dziś nie ma zadań.' },
  { id: 'tydzien', nazwa: 'Ten tydzień', pusto: 'W tym tygodniu nie ma zadań.' },
  { id: 'miesiac', nazwa: 'Ten miesiąc', pusto: 'W tym miesiącu nie ma zadań.' },
]

const ZALEGLE_NA_START = 5

type Props = { stan: StanZadan; cele: Cel[]; domyslnyCel?: string }

export default function TaskBoard({ stan, cele, domyslnyCel }: Props) {
  const [zakladka, setZakladka] = useState<Zakladka>('dzis')
  const [formularz, setFormularz] = useState(false)
  const zamknij = useCallback(() => setFormularz(false), [])
  const [pigulka, setPigulka] = useState<string | null>(null)
  const { zadania, odhaczenia, blad, trwa, ruchy } = stan
  const ruch = (z: Zadanie, akcja: string) => ruchy.some((r) => r.task_id === z.id && r.action === akcja)
  // odpuszczone (i tygodniowe „na później”) znikają dziś z zakładki „Dziś”
  const ukryte = (z: Zadanie) => ruch(z, 'pominiete') || ruch(z, 'przeniesione')

  const gotowe = (z: Zadanie) => postepZadania(z, odhaczenia) >= 1
  const [wszystkieZalegle, setWszystkieZalegle] = useState(false)
  const [stosOtwarty, setStosOtwarty] = useState(false)
  const { trzyD, animacje } = useEfekty()
  const { tematy } = useTematy(!!zadania?.some((z) => z.study_plan_id))
  // zaległe mają w „Dziś” osobną sekcję, od najstarszych
  const zalegle =
    zakladka === 'dzis'
      ? (zadania ?? [])
          .filter((z) => czyZalegle(z, odhaczenia) && !ukryte(z))
          .sort((a, b) => a.due_date!.localeCompare(b.due_date!))
      : []
  const lista = (zadania ?? [])
    .filter((z) => wZakladce(z, zakladka, odhaczenia) && !zalegle.includes(z) && !(zakladka === 'dzis' && ukryte(z)))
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
    const naDzis = (zadania ?? []).filter((x) => wZakladce(x, 'dzis', odhaczenia) && !czyZalegle(x, odhaczenia) && !ukryte(x))
    const ostatnie =
      naDzis.some((x) => x.id === z.id) &&
      naDzis.every((x) => x.id === z.id || gotowe(x)) &&
      ileZrobione(z, odhaczenia) + 1 === z.times_per_period
    if (!(await stan.odhacz(z))) return
    if (z.goal_id && z.goal_increment > 0) setPigulka(z.id)
    if (ostatnie) odblokuj({ tytul: 'Wszystkie zadania na dziś', opis: 'Dzień zamknięty.' })
  }

  function wiersz(z: Zadanie) {
              const ile = ileZrobione(z, odhaczenia)
              const koniec = ile >= z.times_per_period
              const cel = cele.find((c) => c.id === z.goal_id)
              const lzejsza = zakladka === 'dzis' && !!z.light_title && ruch(z, 'zamienione')
              const tytul = lzejsza ? z.light_title! : z.title
              const przeniesione = !!z.original_due_date && !!z.due_date && z.original_due_date !== z.due_date
              const temat = z.study_plan_id ? tematy?.find((t) => t.id === z.study_plan_id) : undefined
              return (
                <motion.li
                  key={z.id}
                  layout="position"
                  initial={false}
                  animate={{ opacity: koniec ? 0.5 : 1 }}
                  // zrobione obraca się i spada w stronę stosu
                  exit={animacje && koniec ? { rotateX: -90, y: 40, opacity: 0 } : { opacity: 0, transition: { duration: 0 } }}
                  style={{ transformPerspective: 800 }}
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
                      aria-label={tytul}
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
                    <motion.p
                      key={tytul}
                      initial={animacje && lzejsza ? { rotateX: -90 } : false}
                      animate={{ rotateX: 0 }}
                      transition={{ duration: 0.5 }}
                      className={`text-[13px] ${koniec ? 'line-through' : ''}`}
                    >
                      {tytul}
                    </motion.p>
                    {(lzejsza || przeniesione) && (
                      <p className="flex flex-wrap gap-1.5 text-[10px]">
                        {lzejsza && <span className="rounded-full bg-plus/15 px-2 py-0.5 text-plus">lżejsza wersja</span>}
                        {przeniesione && (
                          <span className="rounded-full bg-white/5 px-2 py-0.5 text-muted">
                            przeniesione z {z.original_due_date!.slice(8)}.{z.original_due_date!.slice(5, 7)}
                          </span>
                        )}
                      </p>
                    )}
                    {zalegle.includes(z) && (
                      <p className="flex flex-wrap items-center gap-2 text-[10px] text-muted">
                        {krotkaData(z.due_date!)}
                        <span className="rounded-full bg-minus/15 px-2 py-0.5 text-minus">
                          {-dniDo(z.due_date!) === 1 ? '1 dzień' : `${-dniDo(z.due_date!)} dni`} spóźnienia
                        </span>
                      </p>
                    )}
                    {cel && (
                      <span className="inline-block rounded-full bg-accent/20 px-2 py-0.5 text-[10px] text-accent-2">
                        {etykietaCelu(cel)}
                      </span>
                    )}
                    <PasekPostepu wartosc={postepZadania(z, odhaczenia)} />
                    {temat && <UczZClaude temat={temat} />}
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
  }

  return (
    <section className="unosi rounded-2xl border border-line bg-card p-5 shadow-[0_0_60px_-25px_rgb(139_92_246/0.6)]">
      <div className="mb-4 flex items-center gap-3">
        <Ikona3D Ikona={ListChecks} />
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

      {zadania !== null && lista.length === 0 && zalegle.length === 0 && (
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
            {trzyD ? (
              <AnimatePresence key={zakladka} initial={false}>
                {lista.filter((z) => !gotowe(z)).map(wiersz)}
              </AnimatePresence>
            ) : (
              lista.map(wiersz)
            )}
          </ul>
          {trzyD && zrobione > 0 && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => setStosOtwarty((o) => !o)}
                aria-expanded={stosOtwarty}
                className="relative block w-full cursor-pointer pb-2 text-left text-[11px] text-muted"
              >
                {/* im więcej zrobionych, tym wyższy stos */}
                {Array.from({ length: Math.min(zrobione - 1, 4) }, (_, i) => (
                  <span
                    key={i}
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-9 rounded-xl border border-line bg-shell"
                    style={{ transform: `translateY(${(i + 1) * 3}px) scale(${1 - (i + 1) * 0.03})`, zIndex: -i - 1, opacity: 1 - i * 0.18 }}
                  />
                ))}
                <motion.span
                  key={zrobione}
                  initial={animacje ? { rotateX: 80, y: -18 } : false}
                  animate={{ rotateX: 0, y: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                  className="relative flex h-9 items-center justify-between rounded-xl border border-accent/30 bg-shell px-3"
                >
                  <span>Stos zrobionych · {zrobione}</span>
                  <span className="text-accent-2">{stosOtwarty ? 'zwiń' : 'pokaż'}</span>
                </motion.span>
              </button>
              {stosOtwarty && <ul className="mt-2 space-y-1.5">{lista.filter(gotowe).map(wiersz)}</ul>}
            </div>
          )}
        </>
      )}

      {zalegle.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-[11px] font-medium text-minus">Zaległe · {zalegle.length}</p>
          <ul className="space-y-1.5">{(wszystkieZalegle ? zalegle : zalegle.slice(0, ZALEGLE_NA_START)).map(wiersz)}</ul>
          {zalegle.length > ZALEGLE_NA_START && (
            <button
              type="button"
              onClick={() => setWszystkieZalegle((w) => !w)}
              className="mt-2 cursor-pointer text-[11px] text-accent-2"
            >
              {wszystkieZalegle ? 'pokaż mniej' : 'pokaż wszystkie'}
            </button>
          )}
        </div>
      )}

      <Odloty zadania={zadania} ruchy={ruchy} ikona={<CalendarDays size={13} />} />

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
