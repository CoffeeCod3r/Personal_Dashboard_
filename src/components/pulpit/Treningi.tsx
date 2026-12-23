import { Dumbbell } from 'lucide-react'
import { Bar, BarChart, ResponsiveContainer, XAxis } from 'recharts'
import { naTekst, poniedzialek } from '../../lib/date'
import { miesiac } from '../../lib/pulpit'
import Karta from './Karta'
import Polokrag from './Polokrag'

type Props = { daty: string[]; naTydzien: number; className?: string }

export default function Treningi({ daty, naTydzien, className }: Props) {
  const pierwszy = miesiac(0)
  const prefiks = naTekst(pierwszy).slice(0, 7)
  const ileDni = new Date(pierwszy.getFullYear(), pierwszy.getMonth() + 1, 0).getDate()
  const dane = Array.from({ length: ileDni }, (_, i) => {
    const data = `${prefiks}-${String(i + 1).padStart(2, '0')}`
    return { dzien: i + 1, ile: daty.filter((d) => d === data).length }
  })
  const wMiesiacu = daty.filter((d) => d.startsWith(prefiks)).length
  const odPoniedzialku = naTekst(poniedzialek(new Date()))
  const dzis = naTekst(new Date())
  const wTygodniu = daty.filter((d) => d >= odPoniedzialku && d <= dzis).length

  return (
    <Karta Ikona={Dumbbell} tytul="Treningi w tym miesiącu" className={className}>
      <p className="mb-3 text-xs text-muted">
        {wMiesiacu > 0
          ? `Treningi od początku miesiąca: ${wMiesiacu}.`
          : 'Nie ma jeszcze treningów w tym miesiącu.'}
      </p>
      <div className="flex flex-1 flex-col gap-3 sm:flex-row">
        <div className="h-28 min-w-0 rounded-xl border border-line p-2 sm:flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dane} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <XAxis
                dataKey="dzien"
                ticks={[1, 15, ileDni]}
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#8e88a8', fontSize: 10 }}
              />
              <Bar dataKey="ile" fill="#8b5cf6" radius={2} minPointSize={3} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="flex flex-col items-center justify-center rounded-xl border border-line px-4 py-2 sm:w-32">
          <div className="w-24">
            <Polokrag
              wartosc={wTygodniu / naTydzien}
              opis={`${wTygodniu} z ${naTydzien} treningów w tym tygodniu`}
            />
          </div>
          <p className="mt-1 text-sm font-medium">
            {wTygodniu} z {naTydzien}
          </p>
          <p className="text-[11px] text-muted">w tym tygodniu</p>
        </div>
      </div>
    </Karta>
  )
}
