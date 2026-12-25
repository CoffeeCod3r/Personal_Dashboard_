import { dniDo } from '../../lib/date'
import { egzamin, nrEgzaminu, useTematy } from '../../lib/tematy'
import PasekPostepu from '../PasekPostepu'
import Gauge3D from '../three-d/Gauge3D'
import Tempo from './Tempo'

/** Licznik tematów na górze strony Matury. */
export default function Licznik() {
  const { tematy, blad } = useTematy()
  if (blad) return <p role="alert" className="text-xs text-minus">{blad}</p>
  if (!tematy?.length) return null

  const zrobione = tematy.filter((t) => t.done).length
  const udzial = zrobione / tematy.length
  const egzaminy = [...new Set(tematy.map(egzamin))].sort((a, b) => nrEgzaminu(a) - nrEgzaminu(b))

  return (
    <section className="rounded-2xl border border-accent/30 bg-card p-5 shadow-[0_0_60px_-25px_rgb(139_92_246/0.6)]">
      <div className="grid items-center gap-4 sm:grid-cols-[1fr_11rem]">
        <div>
          <p className="text-4xl font-semibold">
            {zrobione} <span className="text-xl text-muted">/ {tematy.length} tematów</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Tempo tematy={tematy} />
            <span className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] text-muted">
              {Math.max(0, dniDo('2027-05-04'))} dni do 4 maja 2027
            </span>
          </div>
        </div>
        <div className="mx-auto w-44 text-center">
          <Gauge3D wartosc={udzial} opis={`Zrobione ${Math.round(udzial * 100)}% tematów`} />
          <p className="text-sm font-semibold">{Math.round(udzial * 100)}%</p>
        </div>
      </div>
      <div className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {egzaminy.map((e) => {
          const moje = tematy.filter((t) => egzamin(t) === e)
          const ile = moje.filter((t) => t.done).length
          return (
            <div key={e}>
              <p className="flex justify-between text-[11px] text-muted">
                <span>{e}</span>
                <span>
                  {ile} / {moje.length}
                </span>
              </p>
              <PasekPostepu wartosc={ile / moje.length} />
            </div>
          )
        })}
      </div>
    </section>
  )
}
