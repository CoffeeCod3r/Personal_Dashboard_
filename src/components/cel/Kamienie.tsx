import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { krotkaData, opisDni } from '../../lib/date'
import { dodajKamien, odhaczKamien, pobierzKamienie, usunKamien, type Cel, type Kamien } from '../../lib/goals'
import { odblokuj } from '../../lib/odblokuj'
import Ptaszek from '../motion/Ptaszek'
import Szkielet from '../motion/Szkielet'

export const poleCelu =
  'rounded-xl border border-white/10 bg-shell px-3 py-2 text-sm text-ink outline-none focus:border-accent'
export const przyciskCelu =
  'flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-linear-to-r from-accent to-accent-2 px-4 py-2 text-xs font-medium disabled:cursor-default disabled:opacity-50'

const poTerminie = (a: Kamien, b: Kamien) =>
  (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') || a.title.localeCompare(b.title, 'pl')

/** Kamienie milowe celu: lista w panelu albo oś czasu na stronie celu. */
export default function Kamienie({ cel, os = false }: { cel: Cel; os?: boolean }) {
  const [kamienie, setKamienie] = useState<Kamien[] | null>(null)
  const [tytul, setTytul] = useState('')
  const [termin, setTermin] = useState('')
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)

  useEffect(() => {
    pobierzKamienie(cel.id)
      .then(setKamienie)
      .catch((e: Error) => setBlad(e.message))
  }, [cel.id])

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
      if (zmieniony.done) odblokuj({ nr: cel.nr, tytul: zmieniony.title, opis: cel.title })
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
    <section>
      <h3 className="mb-2 text-sm font-medium">Kamienie milowe</h3>
      {blad && (
        <p role="alert" className="mb-2 text-xs text-minus">
          {blad}
        </p>
      )}
      {kamienie === null && !blad && <Szkielet ile={2} />}
      {kamienie?.length === 0 && <p className="text-xs text-muted">Jeszcze nie ma kamieni. Dodaj pierwszy poniżej.</p>}
      <ul className="space-y-1">
        {kamienie?.map((k) => (
          <li key={k.id} className={`relative flex items-start gap-3 ${os ? 'py-1.5' : 'rounded-xl bg-shell px-3 py-2.5'}`}>
            {/* kreska osi czasu łączy kropki */}
            {os && <span aria-hidden="true" className="absolute top-0 -bottom-1 left-[9px] w-px bg-white/10" />}
            <button
              type="button"
              role="checkbox"
              aria-checked={k.done}
              aria-label={k.title}
              disabled={trwa}
              onClick={() => przelacz(k)}
              className={`relative mt-0.5 flex size-5 shrink-0 cursor-pointer items-center justify-center border ${
                os ? 'rounded-full' : 'rounded-md'
              } ${k.done ? 'border-accent bg-accent' : 'border-white/25 bg-card'} ${
                os && k.done ? 'shadow-[0_0_12px_rgb(168_85_247/0.9)]' : ''
              }`}
            >
              {k.done && <Ptaszek />}
            </button>
            <div className="min-w-0 flex-1">
              <p className={`text-sm ${k.done ? (os ? 'text-ink' : 'text-muted line-through') : ''}`}>{k.title}</p>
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
          className={`${poleCelu} w-full`}
        />
        <div className="flex gap-2">
          <input
            type="date"
            value={termin}
            onChange={(e) => setTermin(e.target.value)}
            aria-label="Termin (opcjonalnie)"
            className={`${poleCelu} min-w-0 flex-1`}
          />
          <button type="submit" disabled={trwa || !tytul.trim()} className={przyciskCelu}>
            <Plus size={14} />
            Dodaj
          </button>
        </div>
      </form>
    </section>
  )
}
