import { Award } from 'lucide-react'
import { useEffect, useState } from 'react'
import { pobierzWszystkieKamienie, postepWlasny, wszystkie, type Cel, type Kamien } from '../../lib/goals'
import { dataZdobycia } from '../../lib/ustawienia'
import Karta from '../pulpit/Karta'
import Medal3D from './Medal3D'

const NA_START = 12

/** Medale: za każdy kamień milowy i za cel na 100%. */
export default function Odznaki({ cele }: { cele: Cel[] }) {
  const [kamienie, setKamienie] = useState<Kamien[] | null>(null)
  const [blad, setBlad] = useState('')
  const [calosc, setCalosc] = useState(false)

  // po zmianie celów (np. zamknięcie panelu) odznaki mogły się zmienić
  useEffect(() => {
    pobierzWszystkieKamienie()
      .then(setKamienie)
      .catch((e: Error) => setBlad(e.message))
  }, [cele])

  const plaskie = wszystkie(cele)
  const medale = [
    ...plaskie.map((c) => ({ id: c.id, nr: c.nr, zloty: true, zdobyty: postepWlasny(c) >= 1, nazwa: c.title })),
    ...(kamienie ?? []).map((k) => ({
      id: k.id,
      nr: plaskie.find((c) => c.id === k.goal_id)?.nr,
      zloty: false,
      zdobyty: k.done,
      nazwa: k.title,
    })),
  ].sort((a, b) => Number(b.zdobyty) - Number(a.zdobyty))
  const zdobyte = medale.filter((m) => m.zdobyty).length

  return (
    <Karta Ikona={Award} tytul="Odznaki" className="mt-4">
      {blad && <p className="text-xs text-minus">{blad}</p>}
      <p className="mb-3 text-[11px] text-muted">
        Zdobyte: {zdobyte} z {medale.length}. Kliknij medal, żeby zobaczyć rewers.
      </p>
      <ul className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {(calosc ? medale : medale.slice(0, Math.max(NA_START, zdobyte))).map((m) => (
          <li key={m.id} className="flex flex-col items-center gap-2 text-center">
            <Medal3D nr={m.nr} zloty={m.zloty} zdobyty={m.zdobyty} data={m.zdobyty ? dataZdobycia(m.id) : null} opis={m.nazwa} />
            <span className={`text-[10px] ${m.zdobyty ? '' : 'text-muted'}`}>{m.nazwa}</span>
          </li>
        ))}
      </ul>
      {medale.length > NA_START && (
        <button type="button" onClick={() => setCalosc((c) => !c)} className="mt-3 cursor-pointer self-center text-[11px] text-accent-2">
          {calosc ? 'Pokaż mniej' : 'Pokaż wszystkie'}
        </button>
      )}
    </Karta>
  )
}
