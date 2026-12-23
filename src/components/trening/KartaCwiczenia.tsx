import { useState, type FormEvent } from 'react'
import { krotkaData, naTekst } from '../../lib/date'
import { odblokuj } from '../../lib/odblokuj'
import {
  czyRekord,
  ileKg,
  jednostka,
  naDzis,
  norma,
  opisWyniku,
  podpowiedz,
  przeliczCele,
  zakres,
  zapiszWynik,
  type Cwiczenie,
  type Pozycja,
  type Wynik,
} from '../../lib/training'
import Ptaszek from '../motion/Ptaszek'

export const pole =
  'mt-1 w-full rounded-xl border border-white/10 bg-card px-3 py-2 text-sm text-ink outline-none focus:border-accent'

type Props = {
  cwiczenie: Cwiczenie
  pozycja: Pozycja
  wyniki: Wynik[] // tylko tego ćwiczenia, najnowsze najpierw
  onZapisano: (wynik: Wynik) => void
}

const naLiczbe = (t: string) => (t.trim() === '' ? null : Number(t.replace(',', '.')))
const tekst = (n: number | null | undefined) => (n == null ? '' : String(n).replace('.', ','))

export default function KartaCwiczenia({ cwiczenie, pozycja, wyniki, onZapisano }: Props) {
  const dzis = naTekst(new Date())
  const dzisiejszy = wyniki.find((w) => w.date === dzis)
  const ostatni = wyniki.find((w) => w.date < dzis)
  const ciezar = cwiczenie.kind === 'weight'

  const [a, setA] = useState(tekst(ciezar ? dzisiejszy?.weight_kg : dzisiejszy?.sets_done))
  const [b, setB] = useState(tekst(ciezar ? dzisiejszy?.weakest_set_reps : dzisiejszy?.total))
  const czas = cwiczenie.kind === 'time'
  const [c, setC] = useState(tekst(dzisiejszy?.best_hold_sec))
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)

  async function zapisz(e: FormEvent) {
    e.preventDefault()
    const x = naLiczbe(a)
    const y = naLiczbe(b)
    const calkowita = (n: number) => Number.isInteger(n) && n >= 0 && n <= 10000
    const dobre = ciezar
      ? x !== null && x >= 0 && x <= 500 && (y === null || calkowita(y))
      : x !== null && y !== null && calkowita(x) && calkowita(y)
    const z = czas ? naLiczbe(c) : null
    if (z !== null && !calkowita(z)) {
      setBlad('Najdłuższe utrzymanie to całkowita liczba sekund.')
      return
    }
    if (!dobre) {
      setBlad(ciezar ? 'Wpisz ciężar, np. 17,5, i całkowitą liczbę powtórzeń.' : 'Wpisz dwie liczby całkowite.')
      return
    }
    setBlad('')
    setTrwa(true)
    try {
      const zapisany = await zapiszWynik(
          {
            exercise_id: cwiczenie.id,
            plan_day_id: pozycja.plan_day_id,
            date: dzis,
            weight_kg: ciezar ? x : null,
            weakest_set_reps: ciezar ? y : null,
            sets_done: ciezar ? null : x,
            total: ciezar ? null : y,
            best_hold_sec: z,
          },
          dzisiejszy,
        )
      onZapisano(zapisany)
      // poprawka tego samego dnia nie świętuje drugi raz
      const juzByl = dzisiejszy && czyRekord(dzisiejszy, wyniki, cwiczenie.kind)
      if (!juzByl && czyRekord(zapisany, wyniki, cwiczenie.kind)) {
        odblokuj({ naglowek: 'Nowy rekord!', tytul: cwiczenie.name, opis: opisWyniku(zapisany, cwiczenie.kind) })
      }
      await przeliczCele(cwiczenie)
    } catch (err) {
      setBlad((err as Error).message)
    }
    setTrwa(false)
  }

  const dzisCel = naDzis(cwiczenie.kind, pozycja, ostatni)
  const celTekst = [
    dzisCel.kg !== null && ileKg(dzisCel.kg),
    dzisCel.ile !== null && `${dzisCel.ile} ${jednostka(cwiczenie.kind)}${ciezar ? '' : ' razem'}`,
  ]
    .filter(Boolean)
    .join(' × ')
  const oceniany = dzisiejszy ?? ostatni
  const zaliczona = !ciezar && oceniany ? (oceniany.total ?? 0) >= norma(pozycja) : null

  return (
    <li className="rounded-2xl bg-shell p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">{cwiczenie.name}</p>
          <p className="text-[13px] text-accent-2">
            {zakres(pozycja, cwiczenie.kind)}
            {pozycja.rest && <span className="text-muted"> · przerwa {pozycja.rest}</span>}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {pozycja.optional && (
            <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-muted">opcjonalne</span>
          )}
          {dzisiejszy && (
            <span role="img" aria-label="Zapisane dziś" className="rounded-full bg-plus/15 p-1 text-plus">
              <Ptaszek />
            </span>
          )}
        </div>
      </div>
      <p className="mt-1 text-[11px] text-muted">
        {[cwiczenie.muscles, cwiczenie.equipment].filter(Boolean).join(' · ')}
      </p>
      {cwiczenie.tips && (
        <details className="mt-2 text-[11px] text-muted">
          <summary className="cursor-pointer text-ink">Technika i wskazówki</summary>
          <p className="mt-1 whitespace-pre-wrap">{cwiczenie.tips}</p>
        </details>
      )}

      <div className="mt-3 rounded-xl border border-accent/30 bg-card p-3">
        <p className="text-[11px] text-muted">
          {ostatni
            ? `Ostatnio (${krotkaData(ostatni.date)}): ${opisWyniku(ostatni, cwiczenie.kind)}`
            : 'Ostatnio: jeszcze nie ma wpisu'}
        </p>
        <p className="mt-1 text-sm font-semibold">
          <span className="text-accent-2">Dziś: {dzisCel.haslo}</span>
          {celTekst && ` → ${celTekst}`}
        </p>
        <p className="mt-1 text-[11px] text-muted">{podpowiedz(cwiczenie.kind, pozycja, ostatni)}</p>
      </div>

      <form onSubmit={zapisz} className="mt-3 flex flex-wrap items-end gap-2 text-[11px] text-muted">
        <label className="min-w-0 flex-1">
          {ciezar ? 'Ciężar kg' : 'Serie'}
          <input inputMode="decimal" placeholder={ciezar ? (dzisCel.kg?.toString().replace('.', ',') ?? '') : String(pozycja.sets)} value={a} onChange={(e) => setA(e.target.value)} className={pole} />
        </label>
        <label className="min-w-0 flex-1">
          {ciezar ? 'Najsłabsza seria (powt.)' : cwiczenie.kind === 'time' ? 'Sekundy razem' : 'Powtórzenia razem'}
          <input inputMode="numeric" placeholder={dzisCel.ile?.toString() ?? ''} value={b} onChange={(e) => setB(e.target.value)} className={pole} />
        </label>
        {czas && (
          <label className="w-full">
            Najdłuższe utrzymanie (s)
            <input inputMode="numeric" value={c} onChange={(e) => setC(e.target.value)} className={pole} />
          </label>
        )}
        <button
          type="submit"
          disabled={trwa}
          className="h-9.5 cursor-pointer rounded-full bg-linear-to-r from-accent to-accent-2 px-4 text-xs font-medium text-white disabled:opacity-50"
        >
          {dzisiejszy ? 'Popraw' : 'Zapisz'}
        </button>
      </form>
      {blad && (
        <p role="alert" className="mt-2 text-[11px] text-minus">
          {blad}
        </p>
      )}

      {!ciezar && (
        <p className="mt-2 text-[11px] text-muted">
          Norma: {pozycja.sets} ser. / {norma(pozycja)} {jednostka(cwiczenie.kind)} razem
          {zaliczona !== null && (
            <span className={zaliczona ? 'text-plus' : ''}>
              {' '}
              · {zaliczona ? 'norma zaliczona' : 'niezaliczona'}
              {!dzisiejszy && ' (ostatnio)'}
            </span>
          )}
        </p>
      )}
      {cwiczenie.name === 'Wyciskanie sztangi na ławce płaskiej' && (
        <p className="mt-1 text-[10px] text-muted">
          Cięższe serie z asekuracją. Maksa nie testujesz – liczy się z serii po 5–8.
        </p>
      )}
    </li>
  )
}
