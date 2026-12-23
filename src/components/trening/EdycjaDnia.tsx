import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import {
  dodajCwiczenie,
  dodajPozycje,
  usunPozycje,
  zmienPozycje,
  type Cwiczenie,
  type Pozycja,
  type TypCwiczenia,
} from '../../lib/training'
import { pole } from './KartaCwiczenia'

const NOWE = 'nowe'

type Props = {
  dzienId: string
  pozycje: Pozycja[] // tego dnia, w kolejności
  cwiczenia: Cwiczenie[]
  onZmiana: () => Promise<void> // ponownie czyta plan z bazy
}

/** Dodawanie, zmiana, kolejność i usuwanie ćwiczeń w jednym dniu planu. */
export default function EdycjaDnia({ dzienId, pozycje, cwiczenia, onZmiana }: Props) {
  const [wybrane, setWybrane] = useState('')
  const [nazwa, setNazwa] = useState('')
  const [typ, setTyp] = useState<TypCwiczenia>('weight')
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)

  async function zapisz(akcja: () => Promise<unknown>) {
    setBlad('')
    setTrwa(true)
    try {
      await akcja()
    } catch (e) {
      setBlad((e as Error).message)
    }
    await onZmiana()
    setTrwa(false)
  }

  function popraw(e: FormEvent<HTMLFormElement>, p: Pozycja) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const n = (k: string) => Math.round(Number(f.get(k)))
    if (!(n('sets') >= 1 && n('rep_min') >= 1 && n('rep_max') >= n('rep_min'))) {
      setBlad('Serie i powtórzenia muszą być dodatnie, a „do” nie mniejsze niż „od”.')
      return
    }
    zapisz(() =>
      zmienPozycje(p.id, {
        sets: n('sets'),
        rep_min: n('rep_min'),
        rep_max: n('rep_max'),
        rest: String(f.get('rest')).trim() || null,
        optional: f.get('optional') === 'on',
      }),
    )
  }

  // zamiana miejscami z sąsiadem
  function przesun(i: number, o: -1 | 1) {
    const [a, b] = [pozycje[i], pozycje[i + o]]
    zapisz(async () => {
      await zmienPozycje(a.id, { position: b.position })
      await zmienPozycje(b.id, { position: a.position })
    })
  }

  function dodaj(e: FormEvent) {
    e.preventDefault()
    if (!wybrane || (wybrane === NOWE && !nazwa.trim())) return
    zapisz(async () => {
      const exercise_id =
        wybrane === NOWE
          ? (await dodajCwiczenie({ name: nazwa.trim(), muscles: null, equipment: null, kind: typ })).id
          : wybrane
      await dodajPozycje({
        plan_day_id: dzienId,
        exercise_id,
        position: Math.max(0, ...pozycje.map((p) => p.position)) + 1,
        sets: 3,
        rep_min: 8,
        rep_max: 12,
        rest: '2 min',
        optional: false,
      })
      setWybrane('')
      setNazwa('')
    })
  }

  const ikona = 'cursor-pointer rounded-full bg-card p-2 text-muted hover:text-ink disabled:opacity-30'

  return (
    <div className="space-y-3 text-[11px] text-muted">
      {blad && (
        <p role="alert" className="text-minus">
          {blad}
        </p>
      )}
      <ul className="space-y-2">
        {pozycje.map((p, i) => {
          const c = cwiczenia.find((x) => x.id === p.exercise_id)
          return (
            <li key={p.id} className="rounded-2xl bg-shell p-4">
              <div className="mb-2 flex items-center gap-2">
                <p className="min-w-0 flex-1 text-sm font-medium text-ink">{c?.name}</p>
                <button type="button" disabled={trwa || i === 0} onClick={() => przesun(i, -1)} aria-label={`Wyżej: ${c?.name}`} className={ikona}>
                  <ArrowUp size={14} />
                </button>
                <button type="button" disabled={trwa || i === pozycje.length - 1} onClick={() => przesun(i, 1)} aria-label={`Niżej: ${c?.name}`} className={ikona}>
                  <ArrowDown size={14} />
                </button>
                <button
                  type="button"
                  disabled={trwa}
                  onClick={() => window.confirm(`Usunąć „${c?.name}” z tego dnia?`) && zapisz(() => usunPozycje(p.id))}
                  aria-label={`Usuń: ${c?.name}`}
                  className={ikona}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <form key={`${p.sets}-${p.rep_min}-${p.rep_max}-${p.rest}-${p.optional}`} onSubmit={(e) => popraw(e, p)} className="grid grid-cols-2 items-end gap-2 sm:grid-cols-5">
                <label>
                  Serie
                  <input name="sets" type="number" min={1} required defaultValue={p.sets} className={pole} />
                </label>
                <label>
                  Od
                  <input name="rep_min" type="number" min={1} required defaultValue={p.rep_min} className={pole} />
                </label>
                <label>
                  Do
                  <input name="rep_max" type="number" min={1} required defaultValue={p.rep_max} className={pole} />
                </label>
                <label>
                  Przerwa
                  <input name="rest" defaultValue={p.rest ?? ''} className={pole} />
                </label>
                <button type="submit" disabled={trwa} className="h-9.5 cursor-pointer rounded-full border border-accent/50 px-3 text-ink">
                  Zapisz
                </button>
                <label className="col-span-2 flex items-center gap-2 sm:col-span-5">
                  <input name="optional" type="checkbox" defaultChecked={p.optional} className="size-4 accent-accent" />
                  opcjonalne
                </label>
              </form>
            </li>
          )
        })}
      </ul>

      <form onSubmit={dodaj} className="space-y-2 rounded-2xl bg-shell p-4">
        <label className="block">
          Dodaj ćwiczenie
          <select value={wybrane} onChange={(e) => setWybrane(e.target.value)} className={pole}>
            <option value="">Wybierz…</option>
            <option value={NOWE}>+ Nowe ćwiczenie</option>
            {cwiczenia
              .filter((c) => !pozycje.some((p) => p.exercise_id === c.id))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </label>
        {wybrane === NOWE && (
          <div className="grid gap-2 sm:grid-cols-2">
            <label>
              Nazwa
              <input value={nazwa} onChange={(e) => setNazwa(e.target.value)} className={pole} />
            </label>
            <label>
              Co liczymy
              <select value={typ} onChange={(e) => setTyp(e.target.value as TypCwiczenia)} className={pole}>
                <option value="weight">Ciężar i powtórzenia</option>
                <option value="reps">Powtórzenia (masa ciała)</option>
                <option value="time">Sekundy</option>
              </select>
            </label>
          </div>
        )}
        <button
          type="submit"
          disabled={trwa || !wybrane || (wybrane === NOWE && !nazwa.trim())}
          className="cursor-pointer rounded-full bg-linear-to-r from-accent to-accent-2 px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
        >
          Dodaj
        </button>
      </form>
    </div>
  )
}
