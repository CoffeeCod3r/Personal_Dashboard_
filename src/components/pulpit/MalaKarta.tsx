import { useReducedMotion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { Line, LineChart, ResponsiveContainer, YAxis } from 'recharts'
import CountUp from '../motion/CountUp'
import Karta, { Zmiana } from './Karta'

type Props = {
  Ikona: LucideIcon
  tytul: string
  kwota: number | null // null = pusty stan
  punkty: number[]
  procent?: number | null
  opis: string
  czerwona?: boolean
}

export default function MalaKarta({ Ikona, tytul, kwota, punkty, procent, opis, czerwona }: Props) {
  const id = `linia-${tytul.replace(/\W/g, '')}`
  const dane = punkty.map((v) => ({ v }))
  const bezRuchu = useReducedMotion()
  const kolor = czerwona ? '#f43f5e' : '#a855f7'

  return (
    <Karta Ikona={Ikona} tytul={tytul}>
      {kwota === null ? (
        <p className="text-xs text-muted">{opis}</p>
      ) : (
        <>
          <p className={`text-2xl font-semibold ${czerwona ? 'text-minus' : ''}`}>
            <CountUp n={kwota} zl dlug={tytul.includes('dług')} /> <span className="text-sm text-muted">zł</span>
          </p>
          {procent != null && (
            <div className="mt-1">
              <Zmiana procent={procent} />
            </div>
          )}
          {dane.length > 1 && (
            <div className="my-2 h-14">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dane} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                  <defs>
                    <linearGradient id={id} x1="0" y1="0" x2="100%" y2="0" gradientUnits="userSpaceOnUse">
                      <stop offset="0" stopColor={kolor} stopOpacity={0.2} />
                      <stop offset="1" stopColor={kolor} />
                    </linearGradient>
                  </defs>
                  <YAxis hide domain={['dataMin - 1', 'dataMax + 1']} />
                  <Line
                    dataKey="v"
                    type="monotone"
                    stroke={`url(#${id})`}
                    strokeWidth={1.75}
                    isAnimationActive={!bezRuchu}
                    animationDuration={800}
                    dot={(p: { cx?: number; cy?: number; index?: number }) =>
                      p.index === dane.length - 1 ? (
                        <circle
                          key="kropka"
                          className="zapal"
                          cx={p.cx}
                          cy={p.cy}
                          r={3.5}
                          fill="#f4f2ff"
                          style={{ filter: `drop-shadow(0 0 4px ${kolor})`, animationDelay: '0.8s' }}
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
          <p className="mt-auto text-[11px] text-muted">{opis}</p>
        </>
      )}
    </Karta>
  )
}
