import { ArrowLeft, CalendarDays } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import Arkusze from '../components/cel/Arkusze'
import FormularzWartosci from '../components/cel/FormularzWartosci'
import Kamienie from '../components/cel/Kamienie'
import Materialy from '../components/cel/Materialy'
import PlanNauki from '../components/cel/PlanNauki'
import Licznik from '../components/matura/Licznik'
import StosKsiazek from '../components/matura/StosKsiazek'
import { useRozwiniecie } from '../components/motion/rozwiniecie'
import TerminyMatury from '../components/cel/TerminyMatury'
import Szkielet from '../components/motion/Szkielet'
import PasekPostepu from '../components/PasekPostepu'
import TaskBoard from '../components/TaskBoard'
import WykresCelu from '../components/trening/WykresCelu'
import Wartosc from '../components/Wartosc'
import { krotkaData, opisDni } from '../lib/date'
import { pobierzCele, podmienCel, postep, wszystkie, type Cel } from '../lib/goals'
import { useZadania } from '../lib/useZadania'

const NR_MATURY = 2

export default function CelStrona() {
  const nr = Number(useParams().nr)
  const [cele, setCele] = useState<Cel[] | null>(null)
  const [blad, setBlad] = useState('')
  const [zakladka, setZakladka] = useState('Przegląd')

  useEffect(() => {
    pobierzCele()
      .then(setCele)
      .catch((e: Error) => setBlad(e.message))
  }, [])

  const podmien = useCallback((nowy: Cel) => setCele((l) => l && podmienCel(l, nowy)), [])
  const stan = useZadania(podmien)
  const rozwin = useRozwiniecie()

  if (!cele) {
    return blad ? (
      <p role="alert" className="text-xs text-minus">
        {blad}
      </p>
    ) : (
      <Szkielet ile={3} />
    )
  }

  const plaskie = wszystkie(cele)
  const cel = plaskie.find((c) => c.nr === nr)
  if (!cel) return <Navigate to="/cele" replace />

  const zakladki = ['Przegląd', 'Materiały', ...(cel.nr === NR_MATURY ? ['Plan nauki', 'Arkusze'] : [])]
  // zadania celu razem z zadaniami jego podcelów
  const idCelow = [cel.id, ...(cel.podcele ?? []).map((p) => p.id)]
  const zadaniaCelu = {
    ...stan,
    zadania: stan.zadania?.filter((z) => z.goal_id && idCelow.includes(z.goal_id)) ?? null,
  }

  return (
    <div className="space-y-4">
      <Link to="/cele" className="flex w-fit items-center gap-1 text-[11px] text-muted hover:text-ink">
        <ArrowLeft size={12} />
        Wszystkie cele
      </Link>

      <header ref={rozwin} className="space-y-3">
        <div>
          <p className="text-[11px] text-muted">
            {cel.parent_id ? 'Podcel celu 7' : `Cel ${cel.nr}`} · {cel.area}
          </p>
          <h1 className="text-2xl font-semibold">{cel.title}</h1>
        </div>
        <Wartosc cel={cel} />
        <PasekPostepu wartosc={postep(cel)} />
        {cel.deadline && (
          <p className="flex items-center gap-1.5 text-[11px] text-muted">
            <CalendarDays size={12} />
            {krotkaData(cel.deadline)} · {opisDni(cel.deadline)}
          </p>
        )}
      </header>

      {cel.nr === NR_MATURY && <Licznik />}
      {cel.nr === NR_MATURY && <StosKsiazek />}
      {cel.nr === NR_MATURY && <TerminyMatury />}

      <div role="tablist" className="flex flex-wrap gap-2">
        {zakladki.map((z) => (
          <button
            key={z}
            type="button"
            role="tab"
            aria-selected={zakladka === z}
            onClick={() => setZakladka(z)}
            className={`cursor-pointer rounded-full px-4 py-2 text-xs ${
              zakladka === z ? 'bg-linear-to-r from-accent to-accent-2' : 'bg-card text-muted'
            }`}
          >
            {z}
          </button>
        ))}
      </div>

      {zakladka === 'Przegląd' && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-4">
            <section className="rounded-2xl border border-line bg-card p-5">
              <FormularzWartosci key={cel.id} cel={cel} onZmiana={podmien} />
              {cel.exercise_id && (
                <div className="mt-3">
                  <WykresCelu exerciseId={cel.exercise_id} />
                </div>
              )}
              {cel.podcele?.map((p) => (
                <Link key={p.id} to={`/cele/${p.nr}`} className="mt-3 block rounded-xl bg-shell p-3">
                  <span className="text-xs font-medium">{p.title}</span>
                  <PasekPostepu wartosc={postep(p)} />
                </Link>
              ))}
            </section>
            <div className="rounded-2xl border border-line bg-card p-5">
              <Kamienie key={cel.id} cel={cel} os />
            </div>
          </div>
          <TaskBoard stan={zadaniaCelu} cele={plaskie} domyslnyCel={cel.id} />
        </div>
      )}
      {zakladka === 'Materiały' && <Materialy key={cel.id} goalId={cel.id} />}
      {zakladka === 'Plan nauki' && <PlanNauki goalId={cel.id} />}
      {zakladka === 'Arkusze' && <Arkusze goalId={cel.id} />}
    </div>
  )
}
