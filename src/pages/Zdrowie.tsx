import { motion } from 'framer-motion'
import Szkielet from '../components/motion/Szkielet'
import { EASE } from '../components/motion/ustawienia'
import StatystykiEnergii from '../components/energia/StatystykiEnergii'
import ZakladkaSylwetka from '../components/sylwetka/ZakladkaSylwetka'
import ZakladkaPostep from '../components/trening/ZakladkaPostep'
import ZakladkaTrening from '../components/trening/ZakladkaTrening'
import { Dumbbell, History, PersonStanding, Scale, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Karta from '../components/pulpit/Karta'
import Polokrag from '../components/pulpit/Polokrag'
import { krotkaData, naTekst, poniedzialek } from '../lib/date'
import {
  dodajTrening,
  nazwyTreningow,
  pobierzZdrowie,
  usunTrening,
  usunWage,
  zapiszWage,
  type Rodzaj,
  type Trening,
  type Waga,
} from '../lib/health'

const CEL_KG = 74
const zakladki = ['Trening', 'Postęp', 'Sylwetka', 'Waga', 'Energia'] as const
type Zakladka = (typeof zakladki)[number]
const pole =
  'mt-1 w-full rounded-xl border border-white/10 bg-shell px-3 py-2 text-sm text-ink outline-none focus:border-accent'
const liczba = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 })
const przyciski: { id: Rodzaj; Ikona: typeof Dumbbell }[] = [
  { id: 'silownia', Ikona: Dumbbell },
  { id: 'kalistenika', Ikona: PersonStanding },
]

export default function Zdrowie() {
  const [dane, setDane] = useState<{ treningi: Trening[]; wagi: Waga[]; naTydzien: number } | null>(null)
  const [zakladka, setZakladka] = useState<Zakladka>('Trening')
  const [data, setData] = useState(naTekst(new Date()))
  const [kg, setKg] = useState('')
  const [blad, setBlad] = useState('')
  const [komunikat, setKomunikat] = useState('')
  const [trwa, setTrwa] = useState(false)

  const pobierz = useCallback(() => {
    setBlad('')
    pobierzZdrowie()
      .then(setDane)
      .catch((e: Error) => setBlad(e.message))
  }, [])

  useEffect(pobierz, [pobierz])

  /** Po każdym zapisie czytamy stan z bazy na nowo. */
  async function zapisz(akcja: () => Promise<unknown>, sukces: string) {
    setBlad('')
    setKomunikat('')
    setTrwa(true)
    try {
      await akcja()
      setKomunikat(sukces)
    } catch (e) {
      setBlad((e as Error).message)
    }
    await pobierzZdrowie()
      .then(setDane)
      .catch((e: Error) => setBlad(e.message))
    setTrwa(false)
  }

  function wyslijWage(e: FormEvent) {
    e.preventDefault()
    const n = Number(kg.replace(',', '.'))
    if (!Number.isFinite(n) || n < 30 || n > 200) {
      setKomunikat('')
      setBlad('Wpisz wagę w kilogramach, np. 68,5.')
      return
    }
    const istniejacy = dane?.wagi.find((w) => w.date === data)
    zapisz(async () => {
      await zapiszWage(data, Math.round(n * 10) / 10, istniejacy)
      setKg('')
    }, 'Zapisano wagę.')
  }

  const od = naTekst(poniedzialek(new Date()))
  const dzis = naTekst(new Date())
  const wTygodniu = dane?.treningi.filter((t) => t.date >= od && t.date <= dzis).length ?? 0
  const punkty = dane?.wagi.map((w) => ({ t: new Date(`${w.date}T12:00:00`).getTime(), kg: Number(w.kg) })) ?? []
  const ostatnia = dane?.wagi.at(-1)

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Zdrowie</h1>

      <div role="tablist" className="mb-4 flex flex-wrap gap-1.5">
        {zakladki.map((z) => (
          <button
            key={z}
            type="button"
            role="tab"
            aria-selected={zakladka === z}
            onClick={() => setZakladka(z)}
            className={`relative shrink-0 cursor-pointer rounded-full bg-card px-4 py-2 text-xs ${
              zakladka === z ? 'text-white' : 'text-muted'
            }`}
          >
            {zakladka === z && (
              <motion.span
                layoutId="zakladka-zdrowie"
                className="absolute inset-0 rounded-full bg-linear-to-r from-accent to-accent-2"
                transition={{ duration: 0.3, ease: EASE }}
              />
            )}
            <span className="relative">{z}</span>
          </button>
        ))}
      </div>

      {blad && (
        <p role="alert" className="mb-3 text-xs text-minus">
          {blad}{' '}
          <button type="button" onClick={pobierz} className="cursor-pointer text-ink underline">
            Odśwież
          </button>
        </p>
      )}
      {komunikat && (
        <p role="status" className="mb-3 text-xs text-plus">
          {komunikat}
        </p>
      )}
      {!dane && !blad && <Szkielet ile={3} />}

      {zakladka === 'Postęp' && <ZakladkaPostep />}
      {zakladka === 'Sylwetka' && <ZakladkaSylwetka />}
      {zakladka === 'Energia' && <StatystykiEnergii />}

      {dane && zakladka === 'Trening' && (
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="min-w-0 space-y-4 lg:col-span-2">
            <ZakladkaTrening onZmiana={pobierz} />
            <p className="text-[11px] text-muted">Trening spoza planu:</p>
            <div className="grid grid-cols-2 gap-4">
              {przyciski.map(({ id, Ikona }) => (
                <button
                  key={id}
                  type="button"
                  disabled={trwa}
                  onClick={() => zapisz(() => dodajTrening(id), `Dodano trening: ${nazwyTreningow[id]}.`)}
                  className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl bg-linear-to-br from-accent to-accent-2 py-4 text-sm font-semibold shadow-[0_10px_40px_-15px_rgb(139_92_246/0.8)] disabled:opacity-50"
                >
                  <Ikona size={22} />
                  {nazwyTreningow[id]}
                </button>
              ))}
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            <Karta Ikona={Dumbbell} tytul="Ten tydzień">
              <div className="mx-auto w-full max-w-44">
                <Polokrag wartosc={wTygodniu / dane.naTydzien} opis={`${wTygodniu} z ${dane.naTydzien} treningów`} />
              </div>
              <p className="mt-1 text-center text-2xl font-semibold">
                {wTygodniu} z {dane.naTydzien}
              </p>
              <p className="text-center text-[11px] text-muted">treningów w tym tygodniu</p>
            </Karta>

            <Karta Ikona={History} tytul="Ostatnie treningi">
              {dane.treningi.length === 0 && (
                <p className="text-xs text-muted">Pierwszy trening dodasz jednym kliknięciem.</p>
              )}
              <ul className="divide-y divide-white/5">
                {dane.treningi.slice(0, 6).map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-2">
                    <div className="flex-1">
                      <p className="text-[13px]">{nazwyTreningow[t.kind]}</p>
                      <p className="text-[11px] text-muted">{krotkaData(t.date)}</p>
                    </div>
                    <button
                      type="button"
                      disabled={trwa}
                      onClick={() =>
                        window.confirm('Usunąć ten trening?') &&
                        zapisz(() => usunTrening(t.id), 'Usunięto trening.')
                      }
                      aria-label={`Usuń trening: ${nazwyTreningow[t.kind]} ${krotkaData(t.date)}`}
                      className="cursor-pointer p-1 text-muted hover:text-ink"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            </Karta>
          </div>
        </div>
      )}

      {dane && zakladka === 'Waga' && (
        <div>
            <Karta Ikona={Scale} tytul="Waga" wyrozniona>
              <form onSubmit={wyslijWage} className="mb-4 flex flex-wrap items-end gap-2 text-xs text-muted">
                <label className="min-w-0 flex-1">
                  Data
                  <input type="date" required max={dzis} value={data} onChange={(e) => setData(e.target.value)} className={pole} />
                </label>
                <label className="w-28">
                  Waga (kg)
                  <input required inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} className={pole} />
                </label>
                <button
                  type="submit"
                  disabled={trwa}
                  className="h-9.5 cursor-pointer rounded-full bg-linear-to-r from-accent to-accent-2 px-4 font-medium text-white disabled:opacity-50"
                >
                  Zapisz
                </button>
              </form>

              {punkty.length === 0 ? (
                <p className="text-xs text-muted">Wpisz pierwszą wagę, a pojawi się wykres.</p>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={punkty} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                      <CartesianGrid stroke="rgb(255 255 255 / 0.05)" vertical={false} />
                      <XAxis
                        dataKey="t"
                        type="number"
                        domain={['dataMin', 'dataMax']}
                        tickFormatter={(t: number) => krotkaData(naTekst(new Date(t))).replace(/ \d{4}$/, '')}
                        tick={{ fill: '#8e88a8', fontSize: 10 }}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={30}
                      />
                      <YAxis
                        width={32}
                        domain={[
                          (min: number) => Math.floor(Math.min(min, CEL_KG) - 1),
                          (max: number) => Math.ceil(Math.max(max, CEL_KG) + 1),
                        ]}
                        tick={{ fill: '#8e88a8', fontSize: 10 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={{ background: '#110d24', border: '1px solid rgb(255 255 255 / 0.1)', borderRadius: 12, fontSize: 11 }}
                        labelFormatter={(t) => krotkaData(naTekst(new Date(Number(t))))}
                        formatter={(v) => [`${liczba.format(Number(v))} kg`, 'Waga']}
                      />
                      <ReferenceLine
                        y={CEL_KG}
                        stroke="#22c55e"
                        strokeDasharray="4 4"
                        label={{ value: `cel ${CEL_KG} kg`, fill: '#22c55e', fontSize: 10, position: 'insideTopRight' }}
                      />
                      <Line dataKey="kg" type="monotone" stroke="#a855f7" strokeWidth={2} dot={{ r: 3, fill: '#f4f2ff', strokeWidth: 0 }} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {ostatnia && (
                <p className="mt-2 flex items-center gap-2 text-[11px] text-muted">
                  Ostatni wpis: {liczba.format(Number(ostatnia.kg))} kg, {krotkaData(ostatnia.date)}
                  <button
                    type="button"
                    disabled={trwa}
                    onClick={() =>
                      window.confirm('Usunąć ostatni wpis wagi?') &&
                      zapisz(() => usunWage(ostatnia.id), 'Usunięto wpis.')
                    }
                    aria-label="Usuń ostatni wpis wagi"
                    className="cursor-pointer p-1 hover:text-ink"
                  >
                    <Trash2 size={12} />
                  </button>
                </p>
              )}
            </Karta>
        </div>
      )}
    </>
  )
}
