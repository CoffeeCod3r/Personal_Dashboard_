import Szkielet from '../components/motion/Szkielet'
import { CalendarHeart, Check, Heart, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import PasekPostepu from '../components/PasekPostepu'
import Karta from '../components/pulpit/Karta'
import { Liczba } from '../components/Wartosc'
import { krotkaData, naTekst } from '../lib/date'
import { dodajRandke, pobierzRandki, przelaczRandke, usunRandke, type Randka } from '../lib/natalia'

const NA_KWARTAL = 13
const pole =
  'mt-1 w-full rounded-xl border border-white/10 bg-shell px-3 py-2 text-sm text-ink outline-none focus:border-accent'

export default function Natalia() {
  const [randki, setRandki] = useState<Randka[] | null>(null)
  const [pomysl, setPomysl] = useState('')
  const [data, setData] = useState(naTekst(new Date()))
  const [koszt, setKoszt] = useState('')
  const [wyjazd, setWyjazd] = useState(false)
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)

  const pobierz = useCallback(() => {
    setBlad('')
    pobierzRandki()
      .then(setRandki)
      .catch((e: Error) => setBlad(e.message))
  }, [])

  useEffect(pobierz, [pobierz])

  /** Po każdym zapisie czytamy listę z bazy na nowo. */
  async function zapisz(akcja: () => Promise<unknown>) {
    setBlad('')
    setTrwa(true)
    try {
      await akcja()
    } catch (e) {
      setBlad((e as Error).message)
    }
    await pobierzRandki()
      .then(setRandki)
      .catch((e: Error) => setBlad(e.message))
    setTrwa(false)
  }

  function dodaj(e: FormEvent) {
    e.preventDefault()
    const n = Number(koszt.replace(/\s/g, '').replace(',', '.') || 0)
    if (!Number.isFinite(n) || n < 0) {
      setBlad('Wpisz koszt jako liczbę, np. 80.')
      return
    }
    if (!pomysl.trim()) return
    zapisz(async () => {
      await dodajRandke({ idea: pomysl.trim(), date: data, cost: n, is_trip: wyjazd })
      setPomysl('')
      setKoszt('')
      setWyjazd(false)
    })
  }

  function usun(r: Randka) {
    if (window.confirm(`Usunąć „${r.idea}”?`)) zapisz(() => usunRandke(r))
  }

  const teraz = new Date()
  const poczatekKwartalu = naTekst(new Date(teraz.getFullYear(), Math.floor(teraz.getMonth() / 3) * 3, 1))
  const wKwartale =
    randki?.filter((r) => r.done && !r.is_trip && r.date >= poczatekKwartalu && r.date <= naTekst(teraz))
      .length ?? 0

  const grupy = [
    { tytul: 'Zaplanowane', Ikona: CalendarHeart, lista: randki?.filter((r) => !r.done) ?? [], pusto: 'Nic nie jest zaplanowane. Dodaj pierwszy pomysł.' },
    { tytul: 'Odbyte', Ikona: Heart, lista: randki?.filter((r) => r.done).reverse() ?? [], pusto: 'Odhaczone randki pojawią się tutaj.' },
  ]

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Natalia</h1>

      {blad && (
        <p role="alert" className="mb-3 text-xs text-minus">
          {blad}{' '}
          <button type="button" onClick={pobierz} className="cursor-pointer text-ink underline">
            Odśwież
          </button>
        </p>
      )}
      {!randki && !blad && <Szkielet ile={2} />}

      {randki && (
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="min-w-0 space-y-4">
            <Karta Ikona={Heart} tytul="Randki w tym kwartale" wyrozniona>
              <p className="mb-2 text-3xl font-semibold">
                {wKwartale} <span className="text-base text-muted">z {NA_KWARTAL}</span>
              </p>
              <PasekPostepu wartosc={Math.min(1, wKwartale / NA_KWARTAL)} />
              <p className="mt-3 text-[11px] text-muted">
                Odhaczaj randkę tutaj albo w zadaniach, nie w obu miejscach, bo policzy się dwa razy.
              </p>
            </Karta>

            <Karta Ikona={Plus} tytul="Nowy pomysł">
              <form onSubmit={dodaj} className="space-y-3 text-xs text-muted">
                <label className="block">
                  Pomysł
                  <input required value={pomysl} onChange={(e) => setPomysl(e.target.value)} className={pole} />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label>
                    Data
                    <input type="date" required value={data} onChange={(e) => setData(e.target.value)} className={pole} />
                  </label>
                  <label>
                    Koszt (zł)
                    <input inputMode="decimal" value={koszt} onChange={(e) => setKoszt(e.target.value)} className={pole} />
                  </label>
                </div>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={wyjazd} onChange={(e) => setWyjazd(e.target.checked)} className="size-4 accent-accent" />
                  To wyjazd
                </label>
                <button
                  type="submit"
                  disabled={trwa}
                  className="w-full cursor-pointer rounded-full bg-linear-to-r from-accent to-accent-2 py-2.5 text-sm font-medium text-white disabled:opacity-50"
                >
                  Dodaj
                </button>
              </form>
            </Karta>
          </div>

          <div className="min-w-0 space-y-4 lg:col-span-2">
            {grupy.map((g) => (
              <Karta key={g.tytul} Ikona={g.Ikona} tytul={g.tytul}>
                {g.lista.length === 0 && <p className="text-xs text-muted">{g.pusto}</p>}
                <ul className="space-y-1.5">
                  {g.lista.map((r) => (
                    <li key={r.id} className="flex items-center gap-3 rounded-xl bg-shell px-3 py-2.5">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={r.done}
                        aria-label={r.idea}
                        disabled={trwa}
                        onClick={() => zapisz(() => przelaczRandke(r))}
                        className={`flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md border ${
                          r.done ? 'border-accent bg-accent' : 'border-white/25'
                        }`}
                      >
                        {r.done && <Check size={13} />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] break-words">{r.idea}</p>
                        <p className="text-[11px] text-muted">
                          {krotkaData(r.date)}
                          {r.is_trip && ' · wyjazd'}
                        </p>
                      </div>
                      {Number(r.cost) > 0 && (
                        <p className="text-[13px] whitespace-nowrap text-muted">
                          <Liczba n={Number(r.cost)} zl /> zł
                        </p>
                      )}
                      <button
                        type="button"
                        disabled={trwa}
                        onClick={() => usun(r)}
                        aria-label={`Usuń: ${r.idea}`}
                        className="cursor-pointer p-1 text-muted hover:text-ink"
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              </Karta>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
