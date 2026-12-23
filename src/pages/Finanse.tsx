import Szkielet from '../components/motion/Szkielet'
import {
  ArrowUpRight,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Landmark,
  Plus,
  ShoppingBag,
  Trash2,
  Wallet,
} from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import Karta from '../components/pulpit/Karta'
import { Liczba } from '../components/Wartosc'
import { ZNACZNIK_RATY } from '../lib/debts'
import { krotkaData, naTekst } from '../lib/date'
import {
  dodajWpis,
  jestPrzychodem,
  nazwyTypow,
  pobierzMiesiac,
  usunWpis,
  type WpisKasy,
} from '../lib/finance'
import { miesiac, suma, type TypWpisu } from '../lib/pulpit'

const pole =
  'mt-1 w-full rounded-xl border border-white/10 bg-shell px-3 py-2 text-sm text-ink outline-none focus:border-accent'
const nazwaMiesiaca = new Intl.DateTimeFormat('pl-PL', { month: 'long', year: 'numeric' })
const ikony: Record<TypWpisu, typeof Wallet> = {
  wyplata: Briefcase,
  dorobek: ArrowUpRight,
  wydatek: ShoppingBag,
  splata: Landmark,
}

export default function Finanse() {
  const [ktory, setKtory] = useState(0) // 0 = bieżący miesiąc, -1 = poprzedni
  const [wpisy, setWpisy] = useState<WpisKasy[] | null>(null)
  const [data, setData] = useState(naTekst(new Date()))
  const [typ, setTyp] = useState<TypWpisu>('wydatek')
  const [zrodlo, setZrodlo] = useState('')
  const [kwota, setKwota] = useState('')
  const [notatka, setNotatka] = useState('')
  const [blad, setBlad] = useState('')
  const [komunikat, setKomunikat] = useState('')
  const [trwa, setTrwa] = useState(false)

  const pierwszy = miesiac(ktory)
  const prefiks = naTekst(pierwszy).slice(0, 7)

  const pobierz = useCallback(() => {
    setBlad('')
    setWpisy(null)
    pobierzMiesiac(miesiac(ktory))
      .then(setWpisy)
      .catch((e: Error) => setBlad(e.message))
  }, [ktory])

  useEffect(pobierz, [pobierz])

  async function zapisz(e: FormEvent) {
    e.preventDefault()
    setBlad('')
    setKomunikat('')
    const liczba = Number(kwota.replace(/\s/g, '').replace(',', '.'))
    if (!Number.isFinite(liczba) || liczba <= 0) {
      setBlad('Wpisz kwotę większą od zera, np. 49,99.')
      return
    }
    setTrwa(true)
    try {
      const nowy = await dodajWpis({
        date: data,
        type: typ,
        source: zrodlo.trim() || null,
        amount: Math.round(liczba * 100) / 100,
        note: notatka.trim() || null,
      })
      setZrodlo('')
      setKwota('')
      setNotatka('')
      if (nowy.date.startsWith(prefiks)) {
        setWpisy((l) => [nowy, ...(l ?? [])].sort((a, b) => b.date.localeCompare(a.date)))
        setKomunikat('Zapisano.')
      } else {
        setKomunikat('Zapisano w innym miesiącu niż ten na liście.')
      }
    } catch (err) {
      setBlad((err as Error).message)
    }
    setTrwa(false)
  }

  async function usun(w: WpisKasy) {
    const uwaga = w.type === 'splata' ? ' Saldo długu i raty się nie zmienią.' : ''
    if (!window.confirm(`Usunąć ten wpis?${uwaga}`)) return
    setBlad('')
    setKomunikat('')
    setTrwa(true)
    try {
      await usunWpis(w.id)
      setWpisy((l) => l!.filter((x) => x.id !== w.id))
    } catch (err) {
      setBlad((err as Error).message)
    }
    setTrwa(false)
  }

  const sumaTypow = (...typy: TypWpisu[]) =>
    suma((wpisy ?? []).filter((w) => typy.includes(w.type)).map((w) => Number(w.amount)))
  const przychody = sumaTypow('wyplata', 'dorobek')
  const wydatki = sumaTypow('wydatek')
  const splaty = sumaTypow('splata')
  // liczymy w groszach, żeby nie wyszło -0,00
  const bilans = Math.round((przychody - wydatki - splaty) * 100) / 100

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Finanse</h1>
        <div className="flex items-center gap-1 rounded-full bg-card p-1 text-xs">
          <button
            type="button"
            onClick={() => setKtory((k) => k - 1)}
            aria-label="Poprzedni miesiąc"
            className="cursor-pointer rounded-full p-1.5 hover:bg-white/5"
          >
            <ChevronLeft size={14} />
          </button>
          <span className="w-32 text-center">{nazwaMiesiaca.format(pierwszy)}</span>
          <button
            type="button"
            onClick={() => setKtory((k) => k + 1)}
            aria-label="Następny miesiąc"
            className="cursor-pointer rounded-full p-1.5 hover:bg-white/5"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { nazwa: 'Przychody', n: przychody, kolor: 'text-plus' },
          { nazwa: 'Wydatki', n: wydatki, kolor: '' },
          { nazwa: 'Spłaty', n: splaty, kolor: 'text-accent-2' },
          { nazwa: 'Bilans', n: bilans, kolor: bilans < 0 ? 'text-minus' : '' },
        ].map((k) => (
          <div key={k.nazwa} className="rounded-2xl border border-line bg-card p-4">
            <p className="text-[11px] text-muted">{k.nazwa}</p>
            <p className={`mt-1 text-lg font-semibold sm:text-2xl ${k.kolor}`}>
              <Liczba n={k.n} zl /> <span className="text-xs text-muted">zł</span>
            </p>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Karta Ikona={Plus} tytul="Nowy wpis" wyrozniona>
          <form onSubmit={zapisz} className="space-y-3 text-xs text-muted">
            <div className="grid grid-cols-2 gap-3">
              <label>
                Data
                <input type="date" required value={data} onChange={(e) => setData(e.target.value)} className={pole} />
              </label>
              <label>
                Typ
                <select value={typ} onChange={(e) => setTyp(e.target.value as TypWpisu)} className={pole}>
                  {Object.entries(nazwyTypow).map(([id, nazwa]) => (
                    <option key={id} value={id}>
                      {nazwa}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block">
              Kwota (zł)
              <input
                required
                inputMode="decimal"
                value={kwota}
                onChange={(e) => setKwota(e.target.value)}
                className={pole}
              />
            </label>
            <label className="block">
              Źródło
              <input value={zrodlo} onChange={(e) => setZrodlo(e.target.value)} className={pole} />
            </label>
            <label className="block">
              Notatka
              <input value={notatka} onChange={(e) => setNotatka(e.target.value)} className={pole} />
            </label>
            {typ === 'splata' && (
              <p className="text-[11px]">
                Raty z harmonogramu odhaczaj w zakładce Długi. Ten wpis nie zmniejszy salda długu.
              </p>
            )}
            {blad && (
              <p role="alert" className="text-minus">
                {blad}
              </p>
            )}
            {komunikat && (
              <p role="status" className="text-plus">
                {komunikat}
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
        </Karta>

        <Karta Ikona={Wallet} tytul="Historia" className="lg:col-span-2">
          {wpisy === null && !blad && <Szkielet ile={2} />}
          {wpisy === null && blad && (
            <button type="button" onClick={pobierz} className="cursor-pointer text-left text-xs underline">
              Spróbuj ponownie
            </button>
          )}
          {wpisy?.length === 0 && (
            <p className="text-xs text-muted">W tym miesiącu nie ma jeszcze wpisów.</p>
          )}
          <ul className="divide-y divide-white/5">
            {wpisy?.map((w) => {
              const Ikona = ikony[w.type]
              const przychod = jestPrzychodem(w.type)
              const notka = w.note?.startsWith(ZNACZNIK_RATY) ? 'rata z harmonogramu' : w.note
              return (
                <li key={w.id} className="flex items-center gap-3 py-2.5">
                  <span className="rounded-xl bg-shell p-2.5 text-accent-2">
                    <Ikona size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px]">{w.source || nazwyTypow[w.type]}</p>
                    <p className="truncate text-[11px] text-muted">
                      {[nazwyTypow[w.type], krotkaData(w.date), notka].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <p className={`text-[13px] whitespace-nowrap ${przychod ? 'text-plus' : 'text-muted'}`}>
                    {przychod ? '+' : ''}
                    <Liczba n={Number(w.amount)} zl /> zł
                  </p>
                  <button
                    type="button"
                    disabled={trwa}
                    onClick={() => usun(w)}
                    aria-label={`Usuń wpis: ${w.source || nazwyTypow[w.type]}`}
                    className="cursor-pointer p-1 text-muted hover:text-ink"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              )
            })}
          </ul>
        </Karta>
      </div>
    </>
  )
}
