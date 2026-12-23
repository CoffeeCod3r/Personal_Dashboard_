import { Camera, Columns2, ImagePlus, Images, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { krotkaData, naTekst } from '../../lib/date'
import { dodajZdjecie, nazwyPoz, pobierzZdjecia, usunZdjecie, type Poza, type Zdjecie } from '../../lib/photos'
import Szkielet from '../motion/Szkielet'
import Karta from '../pulpit/Karta'
import { pole } from '../trening/KartaCwiczenia'
import Porownanie from './Porownanie'

const liczba = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 })
const miesiac = new Intl.DateTimeFormat('pl-PL', { month: 'long', year: 'numeric' })
const glowny =
  'cursor-pointer rounded-full bg-linear-to-r from-accent to-accent-2 px-4 py-2 text-xs font-medium text-white disabled:opacity-50'

function Formularz({ ostatniaWaga, onGotowe }: { ostatniaWaga: number | null; onGotowe: () => void }) {
  const [plik, setPlik] = useState<File | null>(null)
  const [podglad, setPodglad] = useState('')
  const [poza, setPoza] = useState<Poza>('przod')
  const [data, setData] = useState(naTekst(new Date()))
  const [waga, setWaga] = useState(ostatniaWaga === null ? '' : String(ostatniaWaga).replace('.', ','))
  const [notatka, setNotatka] = useState('')
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)

  useEffect(() => {
    if (!plik) return
    const url = URL.createObjectURL(plik)
    setPodglad(url)
    return () => URL.revokeObjectURL(url)
  }, [plik])

  const wybierz = (e: ChangeEvent<HTMLInputElement>) => setPlik(e.target.files?.[0] ?? null)

  async function wyslij(e: FormEvent) {
    e.preventDefault()
    if (!plik) {
      setBlad('Najpierw zrób albo wybierz zdjęcie.')
      return
    }
    const kg = waga.trim() === '' ? null : Number(waga.replace(',', '.'))
    if (kg !== null && !(kg >= 30 && kg <= 200)) {
      setBlad('Waga: wpisz kilogramy, np. 68,5, albo zostaw puste.')
      return
    }
    setBlad('')
    setTrwa(true)
    try {
      await dodajZdjecie({ plik, date: data, pose: poza, weight_kg: kg, note: notatka.trim() || null })
      onGotowe()
    } catch (err) {
      setBlad((err as Error).message)
      setTrwa(false)
    }
  }

  const przyciskPliku =
    'flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-accent/50 px-3 py-2 text-xs text-ink'

  return (
    <form onSubmit={wyslij} className="space-y-3 text-[11px] text-muted">
      <div className="flex gap-2">
        {/* capture otwiera od razu aparat, drugi przycisk – pliki i galerię */}
        <label className={przyciskPliku}>
          <Camera size={14} />
          Aparat
          <input type="file" accept="image/*" capture="environment" onChange={wybierz} className="sr-only" />
        </label>
        <label className={przyciskPliku}>
          <ImagePlus size={14} />
          Z plików
          <input type="file" accept="image/*" onChange={wybierz} className="sr-only" />
        </label>
      </div>
      {podglad && <img src={podglad} alt="Wybrane zdjęcie" className="mx-auto max-h-60 rounded-2xl" />}
      <div className="grid grid-cols-3 gap-2">
        <label>
          Poza
          <select value={poza} onChange={(e) => setPoza(e.target.value as Poza)} className={pole}>
            {(Object.keys(nazwyPoz) as Poza[]).map((p) => (
              <option key={p} value={p}>
                {nazwyPoz[p]}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0">
          Data
          <input type="date" required max={naTekst(new Date())} value={data} onChange={(e) => setData(e.target.value)} className={pole} />
        </label>
        <label>
          Waga (kg)
          <input inputMode="decimal" value={waga} onChange={(e) => setWaga(e.target.value)} className={pole} />
        </label>
      </div>
      <label className="block">
        Notatka
        <input value={notatka} onChange={(e) => setNotatka(e.target.value)} className={pole} />
      </label>
      {blad && (
        <p role="alert" className="text-minus">
          {blad}
        </p>
      )}
      <button type="submit" disabled={trwa || !plik} className={`${glowny} w-full`}>
        {trwa ? 'Wysyłam…' : 'Zapisz zdjęcie'}
      </button>
    </form>
  )
}

export default function ZakladkaSylwetka() {
  const [dane, setDane] = useState<{ zdjecia: Zdjecie[]; ostatniaWaga: number | null } | null>(null)
  const [filtr, setFiltr] = useState<Poza | 'wszystkie'>('wszystkie')
  const [formularz, setFormularz] = useState(false)
  const [porownaj, setPorownaj] = useState(false)
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)

  const pobierz = useCallback(() => {
    setBlad('')
    return pobierzZdjecia()
      .then(setDane)
      .catch((e: Error) => setBlad(e.message))
  }, [])
  useEffect(() => {
    pobierz()
  }, [pobierz])

  if (!dane) {
    return blad ? (
      <p role="alert" className="text-xs text-minus">
        {blad}{' '}
        <button type="button" onClick={pobierz} className="cursor-pointer text-ink underline">
          Spróbuj ponownie
        </button>
      </p>
    ) : (
      <Szkielet ile={2} />
    )
  }

  async function usun(z: Zdjecie) {
    if (!window.confirm(`Usunąć zdjęcie (${nazwyPoz[z.pose]}, ${krotkaData(z.date)})? Nie da się tego cofnąć.`)) return
    setTrwa(true)
    let komunikat = ''
    try {
      await usunZdjecie(z)
    } catch (e) {
      komunikat = (e as Error).message
    }
    await pobierz()
    setBlad(komunikat)
    setTrwa(false)
  }

  const widoczne = dane.zdjecia.filter((z) => filtr === 'wszystkie' || z.pose === filtr)
  // zdjęcia są od najnowszych, więc miesiące też
  const miesiace = [...new Set(widoczne.map((z) => z.date.slice(0, 7)))]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-expanded={formularz} onClick={() => setFormularz((v) => !v)} className={`${glowny} flex items-center gap-1`}>
          <Plus size={14} />
          Zdjęcie
        </button>
        <button
          type="button"
          aria-pressed={porownaj}
          onClick={() => setPorownaj((v) => !v)}
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-accent/50 px-4 py-2 text-xs"
        >
          <Columns2 size={14} />
          {porownaj ? 'Wróć do galerii' : 'Porównaj'}
        </button>
      </div>

      {blad && (
        <p role="alert" className="text-xs text-minus">
          {blad}
        </p>
      )}

      {formularz && (
        <Karta Ikona={Camera} tytul="Nowe zdjęcie" wyrozniona>
          <Formularz
            ostatniaWaga={dane.ostatniaWaga}
            onGotowe={() => {
              setFormularz(false)
              pobierz()
            }}
          />
        </Karta>
      )}

      {porownaj ? (
        <Karta Ikona={Columns2} tytul="Porównaj">
          <Porownanie zdjecia={dane.zdjecia} />
        </Karta>
      ) : (
        <>
          <div className="flex gap-1.5">
            {(['wszystkie', 'przod', 'bok', 'tyl'] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={filtr === p}
                onClick={() => setFiltr(p)}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] ${filtr === p ? 'bg-accent' : 'bg-card text-muted'}`}
              >
                {p === 'wszystkie' ? 'Wszystkie' : nazwyPoz[p]}
              </button>
            ))}
          </div>

          {widoczne.length === 0 && (
            <p className="text-xs text-muted">Nie ma jeszcze zdjęć. Dodaj pierwsze: przód, bok i tył.</p>
          )}
          {miesiace.map((m) => (
            <Karta key={m} Ikona={Images} tytul={miesiac.format(new Date(`${m}-01T12:00:00`))}>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {widoczne
                  .filter((z) => z.date.startsWith(m))
                  .map((z) => (
                    <li key={z.id}>
                      <div className="relative overflow-hidden rounded-2xl bg-shell">
                        <img src={z.url} alt={`${nazwyPoz[z.pose]}, ${krotkaData(z.date)}`} loading="lazy" className="aspect-[3/4] w-full object-cover" />
                        <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px]">
                          {nazwyPoz[z.pose]}
                        </span>
                        <button
                          type="button"
                          disabled={trwa}
                          onClick={() => usun(z)}
                          aria-label={`Usuń zdjęcie: ${nazwyPoz[z.pose]}, ${krotkaData(z.date)}`}
                          className="absolute top-2 right-2 cursor-pointer rounded-full bg-black/60 p-1.5 text-muted hover:text-ink"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] text-muted">
                        {krotkaData(z.date)}
                        {z.weight_kg != null && ` · ${liczba.format(Number(z.weight_kg))} kg`}
                      </p>
                      {z.note && <p className="text-[11px] break-words">{z.note}</p>}
                    </li>
                  ))}
              </ul>
            </Karta>
          ))}
        </>
      )}
    </div>
  )
}
