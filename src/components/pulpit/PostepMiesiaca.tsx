import { BarChart3 } from 'lucide-react'
import { useState } from 'react'
import { naTekst } from '../../lib/date'
import { miesiac, suma, sumyDzienne, zmianaProcent, type Wpis } from '../../lib/pulpit'
import { Liczba } from '../Wartosc'
import Karta, { Zmiana } from './Karta'

const KROPKI = 10
const nazwaMiesiaca = new Intl.DateTimeFormat('pl-PL', { month: 'long', year: 'numeric' })

/** `dniZrobione`: jedna data na każdą zrobioną rzecz. */
export default function PostepMiesiaca({
  wpisy,
  dniZrobione,
}: {
  wpisy: Wpis[]
  dniZrobione: string[]
}) {
  const [ktory, setKtory] = useState<0 | -1>(0)
  const pierwszy = miesiac(ktory)
  const splaty = sumyDzienne(wpisy, pierwszy, ['splata'])
  const splacone = suma(splaty)
  const wczesniej = suma(sumyDzienne(wpisy, miesiac(ktory - 1), ['splata']))

  const prefiks = naTekst(pierwszy).slice(0, 7)
  const dni = splaty.map((_, i) => {
    const data = `${prefiks}-${String(i + 1).padStart(2, '0')}`
    return dniZrobione.filter((d) => d === data).length
  })
  const razem = suma(dni)

  return (
    <Karta
      Ikona={BarChart3}
      tytul={ktory === 0 ? 'Twój postęp w tym miesiącu' : 'Twój postęp w poprzednim miesiącu'}
      wyrozniona
      akcja={
        <div className="flex rounded-full bg-shell p-0.5 text-[11px]">
          {([0, -1] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={ktory === k}
              onClick={() => setKtory(k)}
              className={`cursor-pointer rounded-full px-2.5 py-1 whitespace-nowrap ${ktory === k ? 'bg-accent' : 'text-muted'}`}
            >
              {k === 0 ? 'Ten miesiąc' : 'Poprzedni'}
            </button>
          ))}
        </div>
      }
    >
      {splacone > 0 || wczesniej > 0 ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-4xl font-semibold">
              <Liczba n={splacone} zl /> <span className="text-xl text-muted">zł</span>
            </p>
            <Zmiana procent={zmianaProcent(splacone, wczesniej)} />
          </div>
          <p className="mt-1 text-xs text-muted">
            spłaconego długu · {nazwaMiesiaca.format(pierwszy)}
          </p>
        </>
      ) : (
        <p className="text-xs text-muted">
          {nazwaMiesiaca.format(pierwszy)}: nie ma jeszcze spłat. Pierwsza pojawi się tutaj.
        </p>
      )}

      <div className="mt-5 flex justify-between gap-[2px]" aria-hidden="true">
        {dni.map((n, i) => (
          <div key={i} title={`${i + 1}: ${n}`} className="flex flex-1 flex-col-reverse items-center gap-[3px]">
            {Array.from({ length: KROPKI }, (_, k) => (
              <span
                key={k}
                className={`aspect-square w-full max-w-2 rounded-[2px] ${
                  k < n
                    ? 'bg-linear-to-t from-accent to-accent-2 shadow-[0_0_6px_rgb(168_85_247/0.7)]'
                    : 'bg-white/5'
                }`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-muted">
        {[1, 8, 15, 22, dni.length].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted">
        {razem > 0
          ? `Rzeczy zrobione w tym okresie: ${razem}. Jedna kropka to jedna rzecz.`
          : 'Odhacz zadanie, a kropki zaczną świecić.'}
      </p>
    </Karta>
  )
}
