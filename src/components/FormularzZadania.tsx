import { X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { naTekst } from '../lib/date'
import type { Cel } from '../lib/goals'
import type { Czestotliwosc, NoweZadanie, Zadanie } from '../lib/tasks'

const pole =
  'mt-1 w-full rounded-xl border border-white/10 bg-shell px-3 py-2 text-sm text-ink outline-none focus:border-accent'

type Props = {
  zadanie?: Zadanie
  cele: Cel[]
  domyslnyCel?: string
  blad: string
  trwa: boolean
  onZapisz: (dane: NoweZadanie) => Promise<boolean>
  onZamknij: () => void
}

export default function FormularzZadania({ zadanie, cele, domyslnyCel, blad, trwa, onZapisz, onZamknij }: Props) {
  const [tytul, setTytul] = useState(zadanie?.title ?? '')
  const [cel, setCel] = useState(zadanie?.goal_id ?? domyslnyCel ?? '')
  const [czest, setCzest] = useState<Czestotliwosc>(zadanie?.frequency ?? 'daily')
  const [ile, setIle] = useState(String(zadanie?.times_per_period ?? 1))
  const [od, setOd] = useState(zadanie?.active_from ?? naTekst(new Date()))
  const [termin, setTermin] = useState(zadanie?.due_date ?? naTekst(new Date()))
  const [robocze, setRobocze] = useState(zadanie?.weekdays_only ?? false)
  const [przyrost, setPrzyrost] = useState(String(zadanie?.goal_increment ?? 0).replace('.', ','))

  const [effort, setEffort] = useState(String(zadanie?.effort ?? 2))
  const [waznosc, setWaznosc] = useState<NonNullable<Zadanie['importance']>>(zadanie?.importance ?? 'normal')
  const [przenosne, setPrzenosne] = useState(zadanie?.movable ?? true)
  const [lzejsza, setLzejsza] = useState(zadanie?.light_title ?? '')

  useEffect(() => {
    const klawisz = (e: KeyboardEvent) => e.key === 'Escape' && onZamknij()
    window.addEventListener('keydown', klawisz)
    return () => window.removeEventListener('keydown', klawisz)
  }, [onZamknij])

  async function wyslij(e: FormEvent) {
    e.preventDefault()
    if (!tytul.trim()) return
    const jednorazowe = czest === 'once'
    const ok = await onZapisz({
      title: tytul.trim(),
      goal_id: cel || null,
      frequency: czest,
      times_per_period: Math.max(1, Math.round(Number(ile)) || 1),
      weekdays_only: robocze,
      goal_increment: cel ? Math.max(0, Number(przyrost.replace(',', '.')) || 0) : 0,
      active_from: od,
      active_to: zadanie?.active_to ?? null,
      due_date: jednorazowe ? termin : null,
      effort: Number(effort),
      importance: waznosc,
      movable: przenosne,
      light_title: lzejsza.trim() || null,
      light_effort: lzejsza.trim() ? Math.min(zadanie?.light_effort ?? 1, Number(effort)) : null,
      // ręczna zmiana terminu staje się nowym terminem pierwotnym
      ...(jednorazowe && termin !== zadanie?.due_date ? { original_due_date: termin } : {}),
    })
    if (ok) onZamknij()
  }

  // portal: karta z zadaniami porusza się na hover, a okno ma zostać na środku ekranu
  return createPortal(
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onZamknij} />
      <form
        role="dialog"
        aria-modal="true"
        aria-label={zadanie ? 'Edytuj zadanie' : 'Nowe zadanie'}
        onSubmit={wyslij}
        className="relative max-h-full w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-card p-5 text-xs text-muted"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">
            {zadanie ? 'Edytuj zadanie' : 'Nowe zadanie'}
          </h2>
          <button type="button" onClick={onZamknij} aria-label="Zamknij" className="cursor-pointer p-1">
            <X size={16} />
          </button>
        </div>

        <label className="block">
          Tytuł
          <input
            autoFocus
            required
            value={tytul}
            onChange={(e) => setTytul(e.target.value)}
            className={pole}
          />
        </label>
        <label className="block">
          Cel
          <select value={cel} onChange={(e) => setCel(e.target.value)} className={pole}>
            <option value="">Bez celu</option>
            {cele.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nr}. {c.title}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            Częstotliwość
            <select
              value={czest}
              onChange={(e) => setCzest(e.target.value as Czestotliwosc)}
              className={pole}
            >
              <option value="daily">Codziennie</option>
              <option value="weekly">Co tydzień</option>
              <option value="monthly">Co miesiąc</option>
              <option value="once">Jednorazowo</option>
            </select>
          </label>
          <label className="block">
            Ile razy w okresie
            <input
              type="number"
              min={1}
              required
              value={ile}
              onChange={(e) => setIle(e.target.value)}
              className={pole}
            />
          </label>
          <label className="block">
            Od kiedy
            <input type="date" required value={od} onChange={(e) => setOd(e.target.value)} className={pole} />
          </label>
          {czest === 'once' && (
            <label className="block">
              Termin
              <input
                type="date"
                required
                value={termin}
                onChange={(e) => setTermin(e.target.value)}
                className={pole}
              />
            </label>
          )}
          {cel && (
            <label className="block">
              O ile zwiększa cel
              <input
                inputMode="decimal"
                value={przyrost}
                onChange={(e) => setPrzyrost(e.target.value)}
                className={pole}
              />
            </label>
          )}
        </div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={robocze}
            onChange={(e) => setRobocze(e.target.checked)}
            className="size-4 accent-accent"
          />
          Tylko dni robocze
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            Trudność
            <select value={effort} onChange={(e) => setEffort(e.target.value)} className={pole}>
              <option value="1">Lekkie</option>
              <option value="2">Średnie</option>
              <option value="3">Ciężkie</option>
            </select>
          </label>
          <label className="block">
            Ważność
            <select value={waznosc} onChange={(e) => setWaznosc(e.target.value as typeof waznosc)} className={pole}>
              <option value="must">Musi być</option>
              <option value="normal">Normalne</option>
              <option value="optional">Opcjonalne</option>
            </select>
          </label>
        </div>
        <label className="block">
          Lżejsza wersja na słabszy dzień (opcjonalnie)
          <input value={lzejsza} onChange={(e) => setLzejsza(e.target.value)} className={pole} />
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={przenosne} onChange={(e) => setPrzenosne(e.target.checked)} className="size-4 accent-accent" />
          Można przenieść na inny dzień
        </label>

        {blad && (
          <p role="alert" className="text-minus">
            {blad}
          </p>
        )}
        <button
          type="submit"
          disabled={trwa}
          className="w-full cursor-pointer rounded-full bg-linear-to-r from-accent to-accent-2 py-2.5 text-sm font-medium text-white disabled:opacity-50"
        >
          Zapisz
        </button>
      </form>
    </div>,
    document.body,
  )
}
