import { Pencil, Plus } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { naTekst, pierwszyDzienMiesiaca } from '../../lib/date'
import { MIESIACE, pobierzTematy, usunTemat, zapiszTemat, type Poziom, type Temat } from '../../lib/matura'
import Ptaszek from '../motion/Ptaszek'
import Szkielet from '../motion/Szkielet'
import PasekPostepu from '../PasekPostepu'
import { poleCelu, przyciskCelu } from './Kamienie'
import { pigulkaFiltra } from './Materialy'

type Robocze = { id?: string; subject: string; level: Poziom; month: string; topic: string }

export default function PlanNauki({ goalId }: { goalId: string }) {
  const [tematy, setTematy] = useState<Temat[] | null>(null)
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)
  const [edytowany, setEdytowany] = useState<Robocze | null>(null)
  // bieżący miesiąc, a poza planem – styczeń
  const [miesiac, setMiesiac] = useState(() => {
    const teraz = naTekst(pierwszyDzienMiesiaca(new Date()))
    return MIESIACE.some((m) => m.id === teraz) ? teraz : MIESIACE[0].id
  })

  useEffect(() => {
    pobierzTematy(goalId)
      .then(setTematy)
      .catch((e: Error) => setBlad(e.message))
  }, [goalId])

  async function zapisz(akcja: () => Promise<void>) {
    setBlad('')
    setTrwa(true)
    try {
      await akcja()
    } catch (e) {
      setBlad((e as Error).message)
    }
    setTrwa(false)
  }

  const wstaw = (t: Temat) =>
    setTematy((l) => [...(l ?? []).filter((x) => x.id !== t.id), t].sort((a, b) => a.position - b.position))

  function wyslij(e: FormEvent) {
    e.preventDefault()
    if (!edytowany) return
    const { id, ...dane } = edytowany
    if (!dane.topic.trim() || !dane.subject.trim()) return setBlad('Wpisz przedmiot i temat.')
    zapisz(async () => {
      const stary = tematy?.find((t) => t.id === id)
      // nowy albo przeniesiony temat ląduje na końcu miesiąca
      const position =
        stary && stary.month === dane.month
          ? stary.position
          : Math.max(0, ...(tematy ?? []).filter((t) => t.month === dane.month).map((t) => t.position)) + 1
      wstaw(
        await zapiszTemat(
          { ...dane, topic: dane.topic.trim(), subject: dane.subject.trim(), position, goal_id: goalId },
          id,
        ),
      )
      setMiesiac(dane.month)
      setEdytowany(null)
    })
  }

  function usun(id: string) {
    if (!window.confirm('Usunąć ten temat z planu?')) return
    zapisz(async () => {
      await usunTemat(id)
      setTematy((l) => l!.filter((t) => t.id !== id))
      setEdytowany(null)
    })
  }

  if (!tematy) return blad ? <p role="alert" className="text-xs text-minus">{blad}</p> : <Szkielet ile={3} />

  const przedmioty = [...new Set(tematy.map((t) => t.subject))].sort((a, b) => a.localeCompare(b, 'pl'))
  const nowy = () => setEdytowany({ subject: przedmioty[0] ?? '', level: 'podstawa', month: miesiac, topic: '' })

  return (
    <div className="space-y-3">
      <div className="grid gap-x-6 gap-y-2 rounded-2xl border border-line bg-card p-4 sm:grid-cols-2">
        {przedmioty.map((p) => {
          const moje = tematy.filter((t) => t.subject === p)
          return (
            <div key={p}>
              <p className="text-[11px] text-muted">{p}</p>
              <PasekPostepu wartosc={moje.filter((t) => t.done).length / moje.length} />
            </div>
          )
        })}
        {przedmioty.length === 0 && <p className="text-xs text-muted">Plan jest pusty. Dodaj pierwszy temat.</p>}
      </div>

      <button type="button" onClick={nowy} className={przyciskCelu}>
        <Plus size={14} />
        Temat
      </button>

      {edytowany && (
        <form onSubmit={wyslij} className="space-y-2 rounded-2xl border border-accent/40 bg-card p-4">
          <input
            autoFocus
            value={edytowany.topic}
            onChange={(e) => setEdytowany({ ...edytowany, topic: e.target.value })}
            placeholder="Temat"
            aria-label="Temat"
            className={`${poleCelu} w-full`}
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              value={edytowany.subject}
              onChange={(e) => setEdytowany({ ...edytowany, subject: e.target.value })}
              placeholder="Przedmiot"
              aria-label="Przedmiot"
              list="przedmioty-planu"
              className={`${poleCelu} min-w-0`}
            />
            <select
              value={edytowany.level}
              onChange={(e) => setEdytowany({ ...edytowany, level: e.target.value as Poziom })}
              aria-label="Poziom"
              className={`${poleCelu} min-w-0`}
            >
              <option value="podstawa">podstawa</option>
              <option value="rozszerzenie">rozszerzenie</option>
            </select>
            <select
              value={edytowany.month}
              onChange={(e) => setEdytowany({ ...edytowany, month: e.target.value })}
              aria-label="Miesiąc"
              className={`${poleCelu} min-w-0`}
            >
              {MIESIACE.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nazwa}
                </option>
              ))}
            </select>
          </div>
          <datalist id="przedmioty-planu">
            {przedmioty.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={trwa} className={przyciskCelu}>
              Zapisz
            </button>
            <button type="button" onClick={() => setEdytowany(null)} className="cursor-pointer px-3 text-xs text-muted">
              Anuluj
            </button>
            {edytowany.id && (
              <button type="button" disabled={trwa} onClick={() => usun(edytowany.id!)} className="ml-auto cursor-pointer px-3 text-xs text-muted underline">
                Usuń temat
              </button>
            )}
          </div>
        </form>
      )}

      {blad && (
        <p role="alert" className="text-xs text-minus">
          {blad}
        </p>
      )}

      {/* na telefonie jeden miesiąc wybrany pigułką, szerzej – kolumny */}
      <div className="flex gap-1.5 md:hidden">
        {MIESIACE.map((m) => (
          <button key={m.id} type="button" aria-pressed={miesiac === m.id} onClick={() => setMiesiac(m.id)} className={pigulkaFiltra(miesiac === m.id)}>
            {m.nazwa}
          </button>
        ))}
      </div>
      <div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-4">
        {MIESIACE.map((m) => {
          const wMiesiacu = tematy.filter((t) => t.month === m.id)
          return (
            <section
              key={m.id}
              className={`rounded-2xl border bg-card p-4 ${miesiac === m.id ? 'border-accent/40' : 'border-line max-md:hidden'}`}
            >
              <h3 className="mb-2 text-sm font-medium">{m.nazwa}</h3>
              {wMiesiacu.length === 0 && <p className="text-[11px] text-muted">Brak tematów.</p>}
              {przedmioty
                .filter((p) => wMiesiacu.some((t) => t.subject === p))
                .map((p) => (
                  <div key={p} className="mb-3">
                    <p className="mb-1 text-[11px] text-accent-2">{p}</p>
                    <ul className="space-y-1.5">
                      {wMiesiacu
                        .filter((t) => t.subject === p)
                        .map((t) => (
                          <li key={t.id} className="flex items-start gap-2 rounded-xl bg-shell px-2.5 py-2">
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={t.done}
                              aria-label={t.topic}
                              disabled={trwa}
                              onClick={() => zapisz(async () => wstaw(await zapiszTemat({ done: !t.done }, t.id)))}
                              className={`mt-0.5 flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md border ${
                                t.done ? 'border-accent bg-accent' : 'border-white/25'
                              }`}
                            >
                              {t.done && <Ptaszek />}
                            </button>
                            <div className="min-w-0 flex-1">
                              <p className={`text-[13px] ${t.done ? 'text-muted line-through' : ''}`}>{t.topic}</p>
                              <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-muted">{t.level}</span>
                            </div>
                            <button type="button" aria-label={`Edytuj: ${t.topic}`} onClick={() => setEdytowany(t)} className="cursor-pointer p-1 text-muted hover:text-ink">
                              <Pencil size={12} />
                            </button>
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
            </section>
          )
        })}
      </div>
    </div>
  )
}
