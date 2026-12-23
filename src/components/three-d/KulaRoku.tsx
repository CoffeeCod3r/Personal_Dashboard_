import { Globe } from 'lucide-react'
import { useId } from 'react'
import { dniDo } from '../../lib/date'
import Karta from '../pulpit/Karta'
import { useEfekty } from './efekty'

const DNI = 365

/** Kula wypełniona od dołu do poziomu, jaki rok 2027 ma już za sobą. */
export default function KulaRoku() {
  const { trzyD, ruch } = useEfekty()
  const id = useId()
  const doStartu = dniDo('2027-01-01')
  const dzien = Math.min(DNI, Math.max(0, 1 - doStartu))
  const ile = dzien / DNI
  const poziom = 100 - ile * 100
  const opis = dzien > 0 ? `Dzień ${dzien} z ${DNI}` : `Start za ${doStartu} dni`

  return (
    <Karta Ikona={Globe} tytul="Rok 2027">
      <div className="relative mx-auto size-32">
        <svg viewBox="0 0 100 100" role="img" aria-label={`${opis}, minęło ${Math.round(ile * 100)}% roku`} className="size-full">
          <defs>
            <clipPath id={`${id}k`}>
              <circle cx="50" cy="50" r="48" />
            </clipPath>
          </defs>
          <circle cx="50" cy="50" r="48" fill="#1d1640" />
          {ile > 0 && (
            <g clipPath={`url(#${id}k)`}>
              {/* dwie długości fali: przesunięcie o 50 zapętla się bez szwu */}
              <path
                className={ruch ? 'fala' : undefined}
                d={`M0 ${poziom} q12.5 -4 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 V100 H0 Z`}
                fill="#8b5cf6"
              />
            </g>
          )}
        </svg>
        {/* odblask i cień robią z koła kulę */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full"
          style={{
            background: trzyD
              ? 'radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.45), transparent 32%), radial-gradient(circle at 50% 45%, transparent 55%, rgb(0 0 0 / 0.55))'
              : undefined,
            boxShadow: trzyD ? '0 14px 22px -10px rgb(0 0 0 / 0.8)' : undefined,
          }}
        />
        <span className="absolute inset-0 flex items-center justify-center px-3 text-center text-xs font-semibold drop-shadow-[0_1px_2px_rgb(0_0_0/0.9)]">
          {opis}
        </span>
      </div>
    </Karta>
  )
}
