import { motion } from 'framer-motion'
import { Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { krotkaData, opisDni } from '../lib/date'
import {
  dodajKamien,
  odhaczKamien,
  pobierzKamienie,
  postep,
  usunKamien,
  zapiszWartosc,
  type Cel,
  type Kamien,
} from '../lib/goals'
import { odblokuj } from '../lib/odblokuj'
import Ptaszek from './motion/Ptaszek'
import Szkielet from './motion/Szkielet'
import { EASE } from './motion/ustawienia'
import PasekPostepu from './PasekPostepu'
import WykresCelu from './trening/WykresCelu'
import Wartosc from './Wartosc'

const pole =
  'rounded-xl border border-white/10 bg-shell px-3 py-2 text-sm text-ink outline-none focus:border-accent'
const przycisk =
  'flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-linear-to-r from-accent to-accent-2 px-4 py-2 text-xs font-medium disabled:cursor-default disabled:opacity-50'

const poTerminie = (a: Kamien, b: Kamien) =>
  (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') || a.title.localeCompare(b.title, 'pl')

type Props = {
  cel: Cel
  zadania: { id: string; tytul: string; postep: string }[]
  onZmiana: (cel: Cel) => void
  onZamknij: () => void
}

export default function PanelCelu({ cel, zadania, onZmiana, onZamknij }: Props) {
  const [wartosc, setWartosc] = useState(String(cel.current_value).replace('.', ','))
  const [kamienie, setKamienie] = useState<Kamien[] | null>(null)
  const [tytul, setTytul] = useState('')
  const [termin, setTermin] = useState('')
  const [blad, setBlad] = useState('')
  const [komunikat, setKomunikat] = useState('')
  const [trwa, setTrwa] = useState(false)

  useEffect(() => {
    pobierzKamienie(cel.id)
      .then(setKamienie)
      .catch((e: Error) => setBlad(e.message))
  }, [cel.id])

  useEffect(() => {
    const klawisz = (e: KeyboardEvent) => e.key === 'Escape' && onZamknij()
    window.addEventListener('keydown', klawisz)
    return () => window.removeEventListener('keydown', klawisz)
  }, [onZamknij])

  /** Wspólna obsługa zapisu: blokada przycisków i błąd po polsku. */
  async function zapisz(akcja: () => Promise<void>) {
    setBlad('')
    setKomunikat('')
    setTrwa(true)
    try {
      await akcja()
    } catch (e) {
      setBlad((e as Error).message)
    }
    setTrwa(false)
  }

  function zapiszObecna(e: FormEvent) {
    e.preventDefault()
    const tekst = wartosc.replace(/\s/g, '').replace(',', '.')
    const liczba = Number(tekst)
    if (tekst === '' || !Number.isFinite(liczba)) {
      setKomunikat('')
      setBlad('Wpisz liczbę, np. 12,5.')
      return
    }
    zapisz(async () => {
      onZmiana(await zapiszWartosc(cel.id, liczba))
      setKomunikat('Zapisano.')
    })
  }

  function dodaj(e: FormEvent) {
    e.preventDefault()
    if (!tytul.trim()) return
    zapisz(async () => {
      const nowy = await dodajKamien(cel.id, tytul.trim(), termin || null)
      setKamienie((k) => [...(k ?? []), nowy].sort(poTerminie))
      setTytul('')
      setTermin('')
    })
  }

  function przelacz(kamien: Kamien) {
    zapisz(async () => {
      const zmieniony = await odhaczKamien(kamien.id, !kamien.done)
      if (zmieniony.done) odblokuj({ tytul: zmieniony.title, opis: cel.title })
      setKamienie((k) => k!.map((x) => (x.id === zmieniony.id ? zmieniony : x)))
    })
  }

  function usun(kamien: Kamien) {
    if (!window.confirm(`Usunąć kamień milowy „${kamien.title}”?`)) return
    zapisz(async () => {
      await usunKamien(kamien.id)
      setKamienie((k) => k!.filter((x) => x.id !== kamien.id))
    })
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-black/60" onClick={onZamknij} />
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        transition={{ duration: 0.3, ease: EASE }}
        role="dialog"
        aria-modal="true"
        aria-label={cel.title}
        className="relative flex h-full w-full max-w-md flex-col gap-6 overflow-y-auto border-l border-white/10 bg-card p-5"
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] text-muted">
              {cel.parent_id ? 'Podcel celu 7' : `Cel ${cel.nr}`} · {cel.area}
            </p>
            <h2 className="text-lg font-semibold">{cel.title}</h2>
          </div>
          <button
            type="button"
            autoFocus
            onClick={onZamknij}
            aria-label="Zamknij"
            className="cursor-pointer rounded-full bg-shell p-2 text-muted hover:text-ink"
          >
            <X size={16} />
          </button>
        </header>

        <section className="space-y-2">
          <Wartosc cel={cel} />
          <PasekPostepu wartosc={postep(cel)} />
          {cel.exercise_id ? (
            <p className="pt-2 text-[11px] text-muted">Ta wartość liczy się sama z treningów.</p>
          ) : (
          <form onSubmit={zapiszObecna} className="flex items-end gap-2 pt-2">
            <label className="flex-1 text-xs text-muted">
              Obecna wartość ({cel.unit})
              <input
                inputMode="decimal"
                value={wartosc}
                onChange={(e) => setWartosc(e.target.value)}
                className={`${pole} mt-1 w-full`}
              />
            </label>
            <button type="submit" disabled={trwa} className={`${przycisk} h-9.5`}>
              Zapisz
            </button>
          </form>
          )}
        </section>

        {cel.exercise_id && (
          <section>
            <h3 className="mb-2 text-sm font-medium">Wyniki ćwiczenia</h3>
            <WykresCelu exerciseId={cel.exercise_id} />
          </section>
        )}

        {zadania.length > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-medium">Zadania</h3>
            <ul className="space-y-1">
              {zadania.map((z) => (
                <li key={z.id} className="flex justify-between gap-3 rounded-xl bg-shell px-3 py-2.5 text-xs">
                  <span className="min-w-0">{z.tytul}</span>
                  <span className="whitespace-nowrap text-muted">{z.postep}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {blad && (
          <p role="alert" className="text-xs text-minus">
            {blad}
          </p>
        )}
        {komunikat && (
          <p role="status" className="text-xs text-plus">
            {komunikat}
          </p>
        )}

        <section>
          <h3 className="mb-2 text-sm font-medium">Kamienie milowe</h3>
          {kamienie === null && !blad && <Szkielet ile={2} />}
          {kamienie?.length === 0 && (
            <p className="text-xs text-muted">Jeszcze nie ma kamieni. Dodaj pierwszy poniżej.</p>
          )}
          <ul className="space-y-1">
            {kamienie?.map((k) => (
              <li key={k.id} className="flex items-start gap-3 rounded-xl bg-shell px-3 py-2.5">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={k.done}
                  aria-label={k.title}
                  disabled={trwa}
                  onClick={() => przelacz(k)}
                  className={`mt-0.5 flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md border ${
                    k.done ? 'border-accent bg-accent' : 'border-white/25'
                  }`}
                >
                  {k.done && <Ptaszek />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${k.done ? 'text-muted line-through' : ''}`}>{k.title}</p>
                  {k.due_date && (
                    <p className="text-[11px] text-muted">
                      {krotkaData(k.due_date)}
                      {!k.done && ` · ${opisDni(k.due_date)}`}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={trwa}
                  onClick={() => usun(k)}
                  aria-label={`Usuń: ${k.title}`}
                  className="cursor-pointer p-1 text-muted hover:text-ink"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>

          <form onSubmit={dodaj} className="mt-3 space-y-2">
            <input
              value={tytul}
              onChange={(e) => setTytul(e.target.value)}
              placeholder="Nowy kamień milowy"
              aria-label="Nazwa kamienia milowego"
              className={`${pole} w-full`}
            />
            <div className="flex gap-2">
              <input
                type="date"
                value={termin}
                onChange={(e) => setTermin(e.target.value)}
                aria-label="Termin (opcjonalnie)"
                className={`${pole} min-w-0 flex-1`}
              />
              <button type="submit" disabled={trwa || !tytul.trim()} className={przycisk}>
                <Plus size={14} />
                Dodaj
              </button>
            </div>
          </form>
        </section>
      </motion.aside>
    </div>
  )
}
