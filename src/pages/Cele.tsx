import { CalendarDays, Target } from 'lucide-react'
import Szkielet from '../components/motion/Szkielet'
import { useCallback, useEffect, useState } from 'react'
import PanelCelu from '../components/PanelCelu'
import PasekPostepu from '../components/PasekPostepu'
import TaskBoard from '../components/TaskBoard'
import Wartosc from '../components/Wartosc'
import { krotkaData, opisDni } from '../lib/date'
import { pobierzCele, postep, type Cel } from '../lib/goals'
import { czyAktywne, ileZrobione } from '../lib/tasks'
import { useZadania } from '../lib/useZadania'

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

  const podmien = useCallback(
    (nowy: Cel) => setCele((lista) => lista?.map((c) => (c.id === nowy.id ? nowy : c)) ?? null),
    [],
  )
  const stan = useZadania(podmien)

  const zamknij = useCallback(() => setWybrany(null), [])
  const cel = cele?.find((c) => c.id === wybrany)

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
        <TaskBoard stan={stan} cele={cele ?? []} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {cele?.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setWybrany(c.id)}
            className={`unosi flex cursor-pointer flex-col gap-3 rounded-2xl border bg-card p-5 text-left ${
              postep(c) >= 1 ? 'zloty' : 'border-line hover:border-accent/40'
            }`}
          >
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
            {stan.zadania
              ?.filter((z) => z.goal_id === c.id && czyAktywne(z))
              .map((z) => (
                <span key={z.id} className="flex justify-between gap-3 text-[11px] text-muted">
                  <span className="min-w-0 truncate">{z.title}</span>
                  <span className="whitespace-nowrap">
                    {Math.min(ileZrobione(z, stan.odhaczenia), z.times_per_period)} z{' '}
                    {z.times_per_period}
                  </span>
                </span>
              ))}
          </button>
        ))}
      </div>
      </div>

      {cel && (
        <PanelCelu
          key={cel.id}
          cel={cel}
          onZamknij={zamknij}
          onZmiana={podmien}
        />
      )}
    </>
  )
}
