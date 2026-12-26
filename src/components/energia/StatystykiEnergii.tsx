import { Activity, BatteryCharging, BatteryLow } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { krotkaData, naTekst, poniedzialek } from '../../lib/date'
import { pobierzEnergie, pobierzRuchy, type Ruch, type WpisEnergii } from '../../lib/energyDane'
import Karta from '../pulpit/Karta'
import Szkielet from '../motion/Szkielet'

const dniTemu = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return naTekst(d)
}
const srednia = (w: WpisEnergii[]) => (w.length ? Math.round(w.reduce((s, x) => s + x.level, 0) / w.length) : null)

export default function StatystykiEnergii() {
  const [dane, setDane] = useState<{ wpisy: WpisEnergii[]; ruchy: Ruch[] } | null>(null)
  const [blad, setBlad] = useState('')

  useEffect(() => {
    Promise.all([pobierzEnergie(dniTemu(29)), pobierzRuchy(naTekst(poniedzialek(new Date())))])
      .then(([wpisy, ruchy]) => setDane({ wpisy, ruchy }))
      .catch((e: Error) => setBlad(e.message))
  }, [])

  if (blad) return <p role="alert" className="text-xs text-minus">{blad}</p>
  if (!dane) return <Szkielet ile={2} />

  const { wpisy, ruchy } = dane
  const tydzien = srednia(wpisy.filter((w) => w.date >= dniTemu(6)))
  // trzy kolejne dni z rzędu, kończące się dziś albo wczoraj
  const slabo = [0, 1].some((start) =>
    [0, 1, 2].every((i) => wpisy.some((w) => w.date === dniTemu(start + i) && w.level <= 30)),
  )
  const ile = (a: Ruch['action']) => ruchy.filter((r) => r.action === a).length

  return (
    <div className="space-y-4">
      {slabo && (
        <div className="flex gap-3 rounded-2xl border border-accent/40 bg-card p-4 text-xs">
          <BatteryLow size={18} className="shrink-0 text-accent-2" />
          <p>
            Kilka słabszych dni z rzędu – może warto odpuścić coś na stałe albo dłużej się wyspać.{' '}
            <Link to="/tydzien" className="text-accent-2 underline">
              Edytuj zadania
            </Link>
          </p>
        </div>
      )}

      <Karta Ikona={BatteryCharging} tytul="Bateria z ostatnich 30 dni">
        {wpisy.length === 0 ? (
          <p className="text-xs text-muted">Ustaw baterię na Pulpicie, a pojawi się tu wykres.</p>
        ) : (
          <>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={wpisy} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                  <CartesianGrid stroke="rgb(255 255 255 / 0.05)" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={krotkaData} tick={{ fill: '#8e88a8', fontSize: 10 }} minTickGap={24} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#8e88a8', fontSize: 10 }} />
                  <Tooltip
                    formatter={(v) => [`${v}%`, 'Bateria']}
                    labelFormatter={(d) => krotkaData(String(d))}
                    contentStyle={{ background: '#110d24', border: '1px solid rgb(255 255 255 / 0.1)', borderRadius: 12, fontSize: 12 }}
                  />
                  <Line type="monotone" dataKey="level" stroke="#a855f7" strokeWidth={2} dot={{ r: 3, fill: '#a855f7' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-xs text-muted">
              Średnia z ostatnich 7 dni: <span className="text-ink">{tydzien === null ? 'brak wpisów' : `${tydzien}%`}</span>
            </p>
          </>
        )}
      </Karta>

      <Karta Ikona={Activity} tytul="Zmiany w tym tygodniu">
        <dl className="grid grid-cols-3 gap-2 text-center">
          {(
            [
              ['Przeniesione', ile('przeniesione')],
              ['Zamienione', ile('zamienione')],
              ['Odpuszczone', ile('pominiete')],
            ] as const
          ).map(([nazwa, n]) => (
            <div key={nazwa} className="rounded-xl bg-shell py-3">
              <dd className="text-2xl font-semibold">{n}</dd>
              <dt className="text-[11px] text-muted">{nazwa}</dt>
            </div>
          ))}
        </dl>
      </Karta>
    </div>
  )
}
