import { motion, useReducedMotion } from 'framer-motion'
import { BarChart3, CalendarCheck, Dumbbell, Flame, Grid3x3, TrendingUp, Trophy, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { krotkaData, naTekst } from '../../lib/date'
import { ileKg, jednostka } from '../../lib/training'
import {
  CWICZENIA_INDEKSU,
  indeksSily,
  objetosc,
  pobierzStatystyki,
  rekordy,
  rekordyWMiesiacu,
  seriaTygodni,
  treningiWMiesiacu,
  tygodnie,
  zaDni,
  type DaneStatystyk,
} from '../../lib/trainingStats'
import CountUp from '../motion/CountUp'
import Szkielet from '../motion/Szkielet'
import { kaskada } from '../motion/ustawienia'
import Karta from '../pulpit/Karta'
import AnalizaCwiczenia from './AnalizaCwiczenia'
import CeleSilowe from './CeleSilowe'
import { bezRoku, dymek, os } from './wykres'

const liczba = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 })
const zakresy = [
  { nazwa: '3 mies.', tygodni: 13 },
  { nazwa: '6 mies.', tygodni: 26 },
  { nazwa: 'Rok', tygodni: 52 },
]

/** Liczba, zmiana względem stanu sprzed 4 tygodni i mały wykres z 8 tygodni. */
function KartaLiczby({
  Ikona,
  tytul,
  licz,
  jedn = '',
}: {
  Ikona: LucideIcon
  tytul: string
  licz: (doDnia: string) => number | null
  jedn?: string
}) {
  const bezRuchu = useReducedMotion()
  const dzis = new Date()
  const punkty = Array.from({ length: 9 }, (_, i) => ({ v: licz(naTekst(zaDni(dzis, -7 * (8 - i)))) }))
  const teraz = punkty[8].v
  const dawniej = punkty[4].v // 4 tygodnie temu
  const zmiana = teraz !== null && dawniej !== null ? Math.round((teraz - dawniej) * 10) / 10 : null

  return (
    <Karta Ikona={Ikona} tytul={tytul}>
      <p className="text-2xl font-semibold">
        {teraz === null ? '–' : <CountUp n={teraz} />}
        {teraz !== null && jedn && <span className="text-sm text-muted"> {jedn}</span>}
      </p>
      {zmiana !== null && (
        <p
          className={`mt-1 w-fit rounded-full px-2 py-0.5 text-[10px] ${
            zmiana > 0 ? 'bg-plus/15 text-plus' : zmiana < 0 ? 'bg-minus/15 text-minus' : 'bg-white/5 text-muted'
          }`}
        >
          {zmiana > 0 ? '+' : ''}
          {liczba.format(zmiana)} vs 4 tyg. temu
        </p>
      )}
      <div className="mt-2 h-10" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={punkty} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
            <YAxis hide domain={['dataMin - 1', 'dataMax + 1']} />
            <Line dataKey="v" type="monotone" stroke="#a855f7" strokeWidth={1.75} dot={false} isAnimationActive={!bezRuchu} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Karta>
  )
}

function SilaWCzasie({ dane }: { dane: DaneStatystyk }) {
  const bezRuchu = useReducedMotion()
  const [zakres, setZakres] = useState(13)
  const punkty = tygodnie(zakres).flatMap((pon) => {
    const v = indeksSily(dane, naTekst(zaDni(pon, 6)))
    return v === null ? [] : [{ data: naTekst(pon), v }]
  })

  return (
    <Karta
      Ikona={TrendingUp}
      tytul="Siła w czasie"
      wyrozniona
      akcja={
        <div className="flex rounded-full bg-shell p-0.5 text-[11px]">
          {zakresy.map((z) => (
            <button
              key={z.tygodni}
              type="button"
              aria-pressed={zakres === z.tygodni}
              onClick={() => setZakres(z.tygodni)}
              className={`cursor-pointer rounded-full px-2.5 py-1 whitespace-nowrap ${zakres === z.tygodni ? 'bg-accent' : 'text-muted'}`}
            >
              {z.nazwa}
            </button>
          ))}
        </div>
      }
    >
      {punkty.length === 0 ? (
        <p className="text-xs text-muted">
          Indeks siły pojawi się po pierwszym wyniku z: {CWICZENIA_INDEKSU.join(', ')}.
        </p>
      ) : (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={punkty} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="gradient-sily" x1="0" y1="0" x2="100%" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="1" stopColor="#a855f7" />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgb(255 255 255 / 0.05)" vertical={false} />
              <XAxis dataKey="data" tickFormatter={bezRoku} minTickGap={30} {...os} />
              <YAxis width={36} domain={['auto', 'auto']} {...os} />
              <Tooltip
                contentStyle={dymek}
                labelFormatter={(d) => `Tydzień od ${krotkaData(String(d))}`}
                formatter={(v) => [`${liczba.format(Number(v))} kg`, 'Indeks siły']}
              />
              <Line
                dataKey="v"
                type="monotone"
                stroke="url(#gradient-sily)"
                strokeWidth={2.5}
                isAnimationActive={!bezRuchu}
                dot={(p: { cx?: number; cy?: number; index?: number }) =>
                  p.index === punkty.length - 1 ? (
                    <circle
                      key="kropka"
                      cx={p.cx}
                      cy={p.cy}
                      r={4}
                      fill="#f4f2ff"
                      style={{ filter: 'drop-shadow(0 0 5px #a855f7)' }}
                    />
                  ) : (
                    <g key={p.index} />
                  )
                }
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Karta>
  )
}

function Objetosc({ dane }: { dane: DaneStatystyk }) {
  const bezRuchu = useReducedMotion()
  const slupki = objetosc(dane)
  const jest = slupki.some((t) => t.silownia + t.dom > 0)
  return (
    <Karta Ikona={BarChart3} tytul="Objętość tygodniowa">
      {!jest ? (
        <p className="text-xs text-muted">Wpisz ciężar i powtórzenia, a zobaczysz, ile kilogramów przerzucasz.</p>
      ) : (
        <>
          <div className="mb-2 flex gap-4 text-[11px] text-muted">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-sm bg-accent" /> siłownia
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-sm bg-[#c4b5fd]" /> dom
            </span>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={slupki} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                <XAxis dataKey="tydzien" tickFormatter={bezRoku} minTickGap={24} {...os} />
                <YAxis width={40} {...os} />
                <Tooltip
                  cursor={{ fill: 'rgb(255 255 255 / 0.05)' }}
                  contentStyle={dymek}
                  labelFormatter={(d) => `Tydzień od ${krotkaData(String(d))}`}
                  formatter={(v, nazwa) => [`${liczba.format(Number(v))} kg`, nazwa === 'dom' ? 'Dom' : 'Siłownia']}
                />
                <Bar dataKey="silownia" stackId="a" fill="#8b5cf6" isAnimationActive={!bezRuchu} />
                <Bar dataKey="dom" stackId="a" fill="#c4b5fd" isAnimationActive={!bezRuchu} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </Karta>
  )
}

/** 26 tygodni w kolumnach, poniedziałek u góry. */
function Regularnosc({ daty }: { daty: string[] }) {
  const zTreningiem = new Set(daty)
  const dzis = naTekst(new Date())
  return (
    <Karta Ikona={Grid3x3} tytul="Regularność">
      <div className="flex justify-between gap-[2px]" role="img" aria-label="Dni z treningiem w ostatnich 26 tygodniach">
        {tygodnie(26).map((pon, kolumna) => (
          <div key={kolumna} className="flex flex-1 flex-col items-center gap-[3px]">
            {Array.from({ length: 7 }, (_, i) => {
              const data = naTekst(zaDni(pon, i))
              return (
                <span key={data} title={krotkaData(data)} className="relative aspect-square w-full max-w-2.5 rounded-[2px] bg-white/5">
                  {zTreningiem.has(data) && (
                    <span
                      className="zapal absolute inset-0 rounded-[2px] bg-linear-to-t from-accent to-accent-2 shadow-[0_0_6px_rgb(168_85_247/0.7)]"
                      style={{ animationDelay: `${kolumna * 10}ms` }}
                    />
                  )}
                  {data > dzis && <span className="absolute inset-0 rounded-[2px] bg-card/70" />}
                </span>
              )
            })}
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted">Ostatnie 26 tygodni. Świecąca kropka to dzień z treningiem.</p>
    </Karta>
  )
}

function Rekordy({ dane }: { dane: DaneStatystyk }) {
  const lista = rekordy(dane)
  return (
    <Karta Ikona={Trophy} tytul="Rekordy">
      {lista.length === 0 ? (
        <p className="text-xs text-muted">Pierwsze rekordy pojawią się po pierwszych wpisach.</p>
      ) : (
        <ul className="max-h-96 divide-y divide-white/5 overflow-y-auto">
          {lista.map((r) => (
            <li key={r.cwiczenie.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-[13px]">{r.cwiczenie.name}</p>
                <p className="text-[11px] text-muted">{krotkaData(r.wynik.date)}</p>
              </div>
              <p className="text-[13px] whitespace-nowrap">
                {r.cwiczenie.kind === 'weight'
                  ? ileKg(Math.round(r.moc * 10) / 10)
                  : `${r.moc} ${jednostka(r.cwiczenie.kind)}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Karta>
  )
}

export default function ZakladkaPostep() {
  const [dane, setDane] = useState<DaneStatystyk | null>(null)
  const [blad, setBlad] = useState('')

  const pobierz = useCallback(() => {
    setBlad('')
    pobierzStatystyki()
      .then(setDane)
      .catch((e: Error) => setBlad(e.message))
  }, [])
  useEffect(pobierz, [pobierz])

  if (!dane) {
    return blad ? (
      <p role="alert" className="text-xs text-minus">
        {blad}{' '}
        <button type="button" onClick={pobierz} className="cursor-pointer text-ink underline">
          Spróbuj ponownie
        </button>
      </p>
    ) : (
      <Szkielet ile={3} />
    )
  }

  const naTydzien = dane.plany.find((p) => p.active)?.days_per_week ?? 2

  return (
    <motion.div variants={kaskada} initial="ukryta" animate="widoczna" className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KartaLiczby Ikona={Dumbbell} tytul="Treningi w tym miesiącu" licz={(d) => treningiWMiesiacu(dane.treningi, d)} />
        <KartaLiczby Ikona={Trophy} tytul="Rekordy w tym miesiącu" licz={(d) => rekordyWMiesiacu(dane, d)} />
        <KartaLiczby Ikona={Flame} tytul="Indeks siły" jedn="kg" licz={(d) => indeksSily(dane, d)} />
        <KartaLiczby Ikona={CalendarCheck} tytul="Seria tygodni" licz={(d) => seriaTygodni(dane.treningi, naTydzien, d)} />
      </div>
      <CeleSilowe />
      <SilaWCzasie dane={dane} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <AnalizaCwiczenia dane={dane} />
        <div className="min-w-0 space-y-4">
          <Objetosc dane={dane} />
          <Regularnosc daty={dane.treningi} />
          <Rekordy dane={dane} />
        </div>
      </div>
    </motion.div>
  )
}
