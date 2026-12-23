import { useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { krotkaData } from '../../lib/date'
import { pobierzHistorieCelu } from '../../lib/training'
import { bezRoku, dymek, os } from './wykres'

type Punkt = { data: string; v: number }
const liczba = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 })

/** Mały wykres wyników ćwiczenia powiązanego z celem i data ostatniego rekordu. */
export default function WykresCelu({ exerciseId }: { exerciseId: string }) {
  const bezRuchu = useReducedMotion()
  const [dane, setDane] = useState<{ punkty: Punkt[]; jedn: string } | null>(null)
  const [blad, setBlad] = useState('')

  useEffect(() => {
    pobierzHistorieCelu(exerciseId)
      .then(setDane)
      .catch((e: Error) => setBlad(e.message))
  }, [exerciseId])

  if (!dane) return <p className="text-[11px] text-muted">{blad || 'Ładuję wyniki…'}</p>
  const { punkty, jedn } = dane
  if (punkty.length === 0) {
    return <p className="text-[11px] text-muted">Brak wpisów. Zapisz wynik w Zdrowie → Trening.</p>
  }

  // rekord = pierwszy dzień z najlepszą wartością
  const rekord = punkty.reduce((a, p) => (p.v > a.v ? p : a))

  return (
    <div>
      <div className="h-28">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={punkty} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="rgb(255 255 255 / 0.05)" vertical={false} />
            <XAxis dataKey="data" tickFormatter={bezRoku} minTickGap={24} {...os} />
            <YAxis width={30} domain={['auto', 'auto']} {...os} />
            <Tooltip
              contentStyle={dymek}
              labelFormatter={(d) => krotkaData(String(d))}
              formatter={(v) => [`${liczba.format(Number(v))} ${jedn}`, 'Wynik']}
            />
            <Line dataKey="v" stroke="#a855f7" strokeWidth={2} dot={{ r: 3, fill: '#f4f2ff', strokeWidth: 0 }} isAnimationActive={!bezRuchu} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-[11px] text-muted">Ostatni rekord: {krotkaData(rekord.data)}</p>
    </div>
  )
}
