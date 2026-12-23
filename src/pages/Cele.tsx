import { CalendarDays, Target } from 'lucide-react'
import Szkielet from '../components/motion/Szkielet'
import { useCallback, useEffect, useState } from 'react'
import PanelCelu from '../components/PanelCelu'
import PasekPostepu from '../components/PasekPostepu'
import TaskBoard from '../components/TaskBoard'
import Wartosc from '../components/Wartosc'
import { krotkaData, opisDni } from '../lib/date'
import { pobierzCele, pobierzNastepne, podmienCel, postep, wszystkie, type Cel } from '../lib/goals'
import { czyAktywne, ileZrobione } from '../lib/tasks'
import { useZadania } from '../lib/useZadania'

const liczba = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 })

export default function Cele() {
  const [cele, setCele] = useState<Cel[] | null>(null)
  const [blad, setBlad] = useState('')
  const [wybrany, setWybrany] = useState<string | null>(null)

  const pobierz = useCallback(() => {
    setBlad('')
    pobierzCele()
      .then(setCele)
      .catch((e: Error) => setBlad(e.message))
  }, [])

  useEffect(pobierz, [pobierz])

  const podmien = useCallback((nowy: Cel) => setCele((lista) => lista && podmienCel(lista, nowy)), [])
  const [nastepne, setNastepne] = useState<Record<string, string>>({})

  // po zamknięciu panelu kamienie podcelów mogły się zmienić
  useEffect(() => {
    if (!cele || wybrany) return
    pobierzNastepne(cele.flatMap((c) => c.podcele ?? []).map((p) => p.id))
      .then(setNastepne)
      .catch((e: Error) => setBlad(e.message))
  }, [cele, wybrany])
  const stan = useZadania(podmien)

  const zamknij = useCallback(() => setWybrany(null), [])
  const cel = wszystkie(cele ?? []).find((c) => c.id === wybrany)
  const zadaniaCelu = (id: string) =>
    (stan.zadania ?? [])
      .filter((z) => z.goal_id === id && czyAktywne(z))
      .map((z) => ({
        id: z.id,
        tytul: z.title,
        postep: `${Math.min(ileZrobione(z, stan.odhaczenia), z.times_per_period)} z ${z.times_per_period}`,
      }))

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Cele</h1>

      {blad && (
        <div role="alert" className="mb-4 text-xs text-minus">
          {blad}{' '}
          <button type="button" onClick={pobierz} className="cursor-pointer text-ink underline">
            Spróbuj ponownie
          </button>
        </div>
      )}
      {cele === null && !blad && <Szkielet />}
      {cele?.length === 0 && (
        <p className="text-xs text-muted">
          Nie ma jeszcze celów na tym koncie. Sprawdź, czy w schema.sql był Twój e-mail.
        </p>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[2fr_1fr]">
      <div className="xl:order-last">
        <TaskBoard stan={stan} cele={wszystkie(cele ?? [])} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {cele?.map((c) => (
          <div
            key={c.id}
            className={`unosi flex flex-col rounded-2xl border bg-card ${
              postep(c) >= 1 ? 'zloty' : 'border-line hover:border-accent/40'
            }`}
          >
          <button type="button" onClick={() => setWybrany(c.id)} className="flex cursor-pointer flex-col gap-3 p-5 text-left">
            <span className="flex items-start gap-3">
              <span className="rounded-lg bg-accent/20 p-1.5 text-accent-2">
                <Target size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] text-muted">Cel {c.nr}</span>
                <span className="block text-sm font-medium">{c.title}</span>
              </span>
              <span className="rounded-full bg-accent/15 px-2.5 py-1 text-[11px] whitespace-nowrap">
                {c.area}
              </span>
            </span>
            <Wartosc cel={c} />
            <PasekPostepu wartosc={postep(c)} />
            {c.deadline && (
              <span className="flex items-center gap-1.5 text-[11px] text-muted">
                <CalendarDays size={12} />
                {krotkaData(c.deadline)} · {opisDni(c.deadline)}
              </span>
            )}
            {zadaniaCelu(c.id).map((z) => (
              <span key={z.id} className="flex justify-between gap-3 text-[11px] text-muted">
                <span className="min-w-0 truncate">{z.tytul}</span>
                <span className="whitespace-nowrap">{z.postep}</span>
              </span>
            ))}
          </button>
          {c.podcele?.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setWybrany(p.id)}
              className="mx-3 mb-3 flex cursor-pointer flex-col gap-1.5 rounded-xl bg-shell p-3 text-left"
            >
              <span className="text-xs font-medium">{p.title}</span>
              <span className="text-[11px] text-muted">
                {liczba.format(Number(p.current_value))} / {liczba.format(Number(p.target_value))} {p.unit}
              </span>
              <PasekPostepu wartosc={postep(p)} />
              {nastepne[p.id] && <span className="text-[11px] text-muted">Następne: {nastepne[p.id]}</span>}
            </button>
          ))}
          </div>
        ))}
      </div>
      </div>

      {cel && (
        <PanelCelu
          key={cel.id}
          cel={cel}
          zadania={zadaniaCelu(cel.id)}
          onZamknij={zamknij}
          onZmiana={podmien}
        />
      )}
    </>
  )
}
