import { Target } from 'lucide-react'
import { useEffect, useState } from 'react'
import { pobierzCele, postep, wszystkie, type Cel } from '../../lib/goals'
import Karta from '../pulpit/Karta'
import Polokrag from '../pulpit/Polokrag'
import WykresCelu from './WykresCelu'

const liczba = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 })

export default function CeleSilowe() {
  const [cele, setCele] = useState<Cel[] | null>(null)
  const [blad, setBlad] = useState('')

  useEffect(() => {
    pobierzCele()
      .then((c) => setCele(wszystkie(c).filter((x) => x.exercise_id)))
      .catch((e: Error) => setBlad(e.message))
  }, [])

  if (!blad && !cele?.length) return null

  return (
    <Karta Ikona={Target} tytul="Cele siłowe">
      {blad && <p className="text-xs text-minus">{blad}</p>}
      <div className="grid grid-cols-2 gap-3">
        {cele?.map((c) => (
          <div key={c.id} className="min-w-0">
            <p className="text-[11px] text-muted">{c.title}</p>
            <div className="mx-auto mt-2 max-w-44">
              <Polokrag wartosc={postep(c)} opis={`${c.title}: ${Math.round(postep(c) * 100)}%`} />
            </div>
            <p className="mb-2 text-center text-sm font-semibold">
              {liczba.format(Number(c.current_value))}
              <span className="text-[11px] font-normal text-muted">
                {' '}
                / {liczba.format(Number(c.target_value))} {c.unit}
              </span>
            </p>
            <WykresCelu exerciseId={c.exercise_id!} />
          </div>
        ))}
      </div>
    </Karta>
  )
}
