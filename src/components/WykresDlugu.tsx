import { useReducedMotion } from 'framer-motion'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { krotkaData, naTekst } from '../lib/date'
import type { Dlug, Rata } from '../lib/debts'

const czas = (data: string) => new Date(`${data}T12:00:00`).getTime()
const miesiacRok = new Intl.DateTimeFormat('pl-PL', { month: 'short', year: '2-digit' })
const kwota = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2, useGrouping: 'always' })

type Props = { dlugi: Dlug[]; raty: Rata[]; dniWplat: Record<string, string> }

export default function WykresDlugu({ dlugi, raty, dniWplat }: Props) {
  const bezRuchu = useReducedMotion()
  const razem = dlugi.reduce((s, d) => s + Number(d.total), 0)
  const dzis = naTekst(new Date())
  const oplacone = raty
    .filter((r) => r.paid)
    .map((r) => ({ dzien: dniWplat[r.id] ?? r.due_date, amount: Number(r.amount) }))

  const daty = [...new Set([dzis, ...raty.map((r) => r.due_date), ...oplacone.map((o) => o.dzien)])].sort()
  const zostalo = (lista: { dzien: string; amount: number }[], doDnia: string) =>
    Math.round(
      (razem - lista.filter((x) => x.dzien <= doDnia).reduce((s, x) => s + x.amount, 0)) * 100,
    ) / 100
  const plan = raty.map((r) => ({ dzien: r.due_date, amount: Number(r.amount) }))

  const dane = daty.map((d) => ({
    t: czas(d),
    plan: zostalo(plan, d),
    // faktyczne saldo znamy tylko do dziś
    fakt: d <= dzis ? zostalo(oplacone, d) : null,
  }))

  return (
    <>
      <div className="mb-2 flex gap-4 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-muted" /> plan z harmonogramu
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-accent-2" /> faktyczne saldo
        </span>
      </div>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={dane} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="rgb(255 255 255 / 0.05)" vertical={false} />
            <XAxis
              dataKey="t"
              type="number"
              domain={['dataMin', 'dataMax']}
              tickFormatter={(t: number) => miesiacRok.format(t)}
              tick={{ fill: '#8e88a8', fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              minTickGap={30}
            />
            <YAxis
              width={46}
              tickFormatter={(v: number) => kwota.format(v)}
              tick={{ fill: '#8e88a8', fontSize: 10 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{ background: '#110d24', border: '1px solid rgb(255 255 255 / 0.1)', borderRadius: 12, fontSize: 11 }}
              labelFormatter={(t) => krotkaData(naTekst(new Date(Number(t))))}
              formatter={(v, nazwa) => [`${kwota.format(Number(v))} zł`, nazwa === 'plan' ? 'Plan' : 'Faktycznie']}
            />
            <Line dataKey="plan" type="stepAfter" stroke="#8e88a8" strokeDasharray="4 4" strokeWidth={1.5} dot={false} isAnimationActive={!bezRuchu} animationDuration={800} />
            <Line dataKey="fakt" type="stepAfter" stroke="#a855f7" strokeWidth={2.5} dot={{ r: 2.5, fill: '#f4f2ff', strokeWidth: 0 }} isAnimationActive={!bezRuchu} animationDuration={800} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </>
  )
}
