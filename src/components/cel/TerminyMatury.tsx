import { dniDo, krotkaData } from '../../lib/date'
import { czytaj } from '../../lib/ustawienia'
import CountUp from '../motion/CountUp'

const TERMINY = [
  ['4 maja', 'polski (podstawa)'],
  ['5 maja', 'matematyka (podstawa)'],
  ['6 maja', 'angielski (podstawa)'],
  ['do 24 maja', 'pozostałe egzaminy pisemne'],
  ['9 lipca', 'wyniki'],
]

export default function TerminyMatury() {
  const dni = dniDo('2027-05-04')
  const rozszerzenia = ['Matematyka', 'Informatyka', 'Fizyka', 'Angielski']
    .flatMap((p) => {
      const data = czytaj(`matura:${p}`)
      return data ? [[krotkaData(data).replace(/ \d{4}$/, ''), `${p.toLowerCase()} (rozszerzenie)`]] : []
    })
  return (
    <section className="rounded-2xl border border-accent/40 bg-card p-5 shadow-[0_0_60px_-25px_rgb(139_92_246/0.6)]">
      {dni > 0 ? (
        <p>
          <span className="text-3xl font-semibold">
            <CountUp n={dni} />
          </span>{' '}
          <span className="text-xs text-muted">dni do matury z polskiego (4 maja 2027)</span>
        </p>
      ) : (
        <p className="text-sm font-medium">Matury już trwają albo są za Tobą.</p>
      )}
      <ul className="mt-3 space-y-1 text-[12px]">
        {[...TERMINY, ...rozszerzenia].map(([data, co]) => (
          <li key={data + co} className="flex gap-3">
            <span className="w-20 shrink-0 text-accent-2">{data}</span>
            <span className="text-muted">{co}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
