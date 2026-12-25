import { ChevronRight, GraduationCap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { naTekst } from '../../lib/date'
import { egzamin, useTematy } from '../../lib/tematy'
import Karta from '../pulpit/Karta'
import Tempo from './Tempo'

/** Mała karta na pulpicie: licznik, tempo i dzisiejsze tematy. */
export default function KartaMatury() {
  const { tematy } = useTematy()
  if (!tematy?.length) return null

  const dzis = naTekst(new Date())
  const dzisiejsze = tematy.filter((t) => t.planned_date === dzis)

  return (
    <Karta Ikona={GraduationCap} tytul="Matura">
      <Link to="/cele/2" className="block">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-2xl font-semibold">
            {tematy.filter((t) => t.done).length} <span className="text-sm text-muted">/ {tematy.length} tematów</span>
          </p>
          <Tempo tematy={tematy} />
        </div>
        <ul className="mt-3 space-y-1">
          {dzisiejsze.map((t) => (
            <li key={t.id} className={`rounded-xl bg-shell px-3 py-2 text-xs ${t.done ? 'text-muted line-through' : ''}`}>
              <span className="text-accent-2">{egzamin(t)}</span> · {t.topic}
            </li>
          ))}
        </ul>
        {dzisiejsze.length === 0 && <p className="mt-2 text-[11px] text-muted">Na dziś nie ma zaplanowanych tematów.</p>}
        <p className="mt-3 flex items-center justify-end text-[11px]">
          Strona Matury <ChevronRight size={12} />
        </p>
      </Link>
    </Karta>
  )
}
