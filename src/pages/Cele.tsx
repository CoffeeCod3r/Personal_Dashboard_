import { CalendarDays, Eye, Target } from 'lucide-react'
import Szkielet from '../components/motion/Szkielet'
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import PanelCelu from '../components/PanelCelu'
import PasekPostepu from '../components/PasekPostepu'
import TaskBoard from '../components/TaskBoard'
import Wartosc from '../components/Wartosc'
import Ikona3D from '../components/three-d/Ikona3D'
import Odznaki from '../components/three-d/Odznaki'
import ZlotyRewers from '../components/three-d/ZlotyRewers'
import { zapamietajKarte } from '../components/motion/rozwiniecie'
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
  // przytrzymanie karty otwiera szybki podgląd zamiast strony celu
  const zegar = useRef<number>(undefined)
  const przytrzymane = useRef(false)
  const puszczone = () => window.clearTimeout(zegar.current)
  const przytrzymanie = (id: string) => ({
    onPointerDown: () => {
      przytrzymane.current = false
      zegar.current = window.setTimeout(() => {
        przytrzymane.current = true
        setWybrany(id)
      }, 500)
    },
    onPointerUp: puszczone,
    onPointerLeave: puszczone,
    onPointerCancel: puszczone,
    onClick: (e: MouseEvent) => przytrzymane.current && e.preventDefault(),
    onContextMenu: (e: MouseEvent) => przytrzymane.current && e.preventDefault(),
    draggable: false,
  })
  const podglad = (c: Cel, miejsce: string) => (
    <button
      type="button"
      onClick={() => setWybrany(c.id)}
      aria-label={`Szybki podgląd: ${c.title}`}
      title="Szybki podgląd"
      className={`absolute ${miejsce} cursor-pointer rounded-full bg-shell p-2 text-muted opacity-0 group-hover:opacity-100 hover:text-ink focus-visible:opacity-100 pointer-coarse:opacity-100`}
    >
      <Eye size={13} />
    </button>
  )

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
            onClickCapture={(e) => (e.target as Element).closest('a') && zapamietajKarte(e.currentTarget)}
            className={`unosi flex flex-col rounded-2xl border bg-card ${
              postep(c) >= 1 ? 'zloty' : 'border-line hover:border-accent/40'
            }`}
          >
          {postep(c) >= 1 && <ZlotyRewers id={c.id} tytul={c.title} />}
          <div className="group relative flex flex-col">
          <Link to={`/cele/${c.nr}`} {...przytrzymanie(c.id)} className="flex flex-col gap-3 p-5 select-none [-webkit-touch-callout:none]">
            <span className="flex items-start gap-3">
              <Ikona3D Ikona={Target} />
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
          </Link>
          {podglad(c, 'right-3 bottom-3')}
          </div>
          {c.podcele?.map((p) => (
            <div key={p.id} className="group relative mx-3 mb-3">
            <Link
              to={`/cele/${p.nr}`}
              {...przytrzymanie(p.id)}
              className="flex flex-col gap-1.5 rounded-xl bg-shell p-3 select-none [-webkit-touch-callout:none]"
            >
              <span className="text-xs font-medium">{p.title}</span>
              <span className="text-[11px] text-muted">
                {liczba.format(Number(p.current_value))} / {liczba.format(Number(p.target_value))} {p.unit}
              </span>
              <PasekPostepu wartosc={postep(p)} />
              {nastepne[p.id] && <span className="text-[11px] text-muted">Następne: {nastepne[p.id]}</span>}
            </Link>
            {podglad(p, 'top-2 right-2 bg-card')}
            </div>
          ))}
          </div>
        ))}
      </div>
      </div>

      {cele && cele.length > 0 && <Odznaki cele={cele} />}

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
