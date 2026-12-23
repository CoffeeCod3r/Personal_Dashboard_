import { useReducedMotion } from 'framer-motion'
import { Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { krotkaData, naTekst } from '../../lib/date'
import {
  dodajArkusz,
  pobierzArkusze,
  procent,
  PROG_ZDANIA,
  sprawdzKamienPolskiego,
  usunArkusz,
  type Arkusz,
  type Poziom,
} from '../../lib/matura'
import Szkielet from '../motion/Szkielet'
import { bezRoku, dymek, os } from '../trening/wykres'
import { poleCelu, przyciskCelu } from './Kamienie'

const PRZEDMIOTY = ['Polski', 'Matematyka', 'Angielski', 'Informatyka', 'Fizyka']
const KOLORY = ['#a855f7', '#22c55e', '#38bdf8', '#f59e0b', '#c4b5fd', '#f4f2ff']
const liczba = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 })

export default function Arkusze({ goalId }: { goalId: string }) {
  const bezRuchu = useReducedMotion()
  const [lista, setLista] = useState<Arkusz[] | null>(null)
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)
  const [f, setF] = useState({
    date: naTekst(new Date()),
    subject: 'Polski',
    level: 'podstawa' as Poziom,
    points: '',
    max: '',
    source: '',
    note: '',
  })

  useEffect(() => {
    pobierzArkusze()
      .then(setLista)
      .catch((e: Error) => setBlad(e.message))
  }, [])

  async function zapisz(akcja: () => Promise<void>) {
    setBlad('')
    setTrwa(true)
    try {
      await akcja()
    } catch (e) {
      setBlad((e as Error).message)
    }
    setTrwa(false)
  }

  function dodaj(e: FormEvent) {
    e.preventDefault()
    const points = Number(f.points.replace(',', '.'))
    const max = Number(f.max.replace(',', '.'))
    if (!f.subject.trim() || f.points === '' || !(max > 0) || !(points >= 0 && points <= max)) {
      return setBlad('Wpisz przedmiot, punkty i maksimum (punkty nie większe niż maksimum).')
    }
    zapisz(async () => {
      const nowy = await dodajArkusz({
        date: f.date,
        subject: f.subject.trim(),
        level: f.level,
        points,
        max_points: max,
        source: f.source.trim() || null,
        note: f.note.trim() || null,
      })
      const wszystkie = [...(lista ?? []), nowy].sort((a, b) => a.date.localeCompare(b.date))
      setLista(wszystkie)
      setF({ ...f, points: '', source: '', note: '' })
      await sprawdzKamienPolskiego(goalId, wszystkie)
    })
  }

  function usun(a: Arkusz) {
    if (!window.confirm(`Usunąć arkusz: ${a.subject}, ${krotkaData(a.date)}?`)) return
    zapisz(async () => {
      await usunArkusz(a.id)
      setLista((l) => l!.filter((x) => x.id !== a.id))
    })
  }

  const przedmioty = [...new Set((lista ?? []).map((a) => a.subject))]
  // jeden punkt na datę; każdy przedmiot ma własną linię
  const punkty = [...new Set((lista ?? []).map((a) => a.date))].map((data) => ({
    data,
    ...Object.fromEntries((lista ?? []).filter((a) => a.date === data).map((a) => [a.subject, procent(a)])),
  }))
  const pole = (klucz: keyof typeof f) => ({
    value: f[klucz],
    onChange: (e: { target: { value: string } }) => setF({ ...f, [klucz]: e.target.value }),
    className: `${poleCelu} mt-1 w-full`,
  })

  return (
    <div className="space-y-3">
      <form onSubmit={dodaj} className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-card p-4 text-[11px] text-muted md:grid-cols-3">
        <label className="min-w-0">
          Data
          <input type="date" required {...pole('date')} />
        </label>
        <label>
          Przedmiot
          <input list="przedmioty-arkuszy" {...pole('subject')} />
        </label>
        <label>
          Poziom
          <select {...pole('level')}>
            <option value="podstawa">podstawa</option>
            <option value="rozszerzenie">rozszerzenie</option>
          </select>
        </label>
        <label>
          Punkty
          <input inputMode="decimal" {...pole('points')} />
        </label>
        <label>
          Maks. punktów
          <input inputMode="decimal" {...pole('max')} />
        </label>
        <label>
          Źródło
          <input placeholder="np. CKE 2025" {...pole('source')} />
        </label>
        <label className="col-span-2 md:col-span-3">
          Notatka
          <input {...pole('note')} />
        </label>
        <datalist id="przedmioty-arkuszy">
          {PRZEDMIOTY.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        <button type="submit" disabled={trwa} className={`${przyciskCelu} col-span-2 text-white md:col-span-3`}>
          Zapisz wynik arkusza
        </button>
      </form>

      {blad && (
        <p role="alert" className="text-xs text-minus">
          {blad}
        </p>
      )}
      {lista === null && !blad && <Szkielet ile={2} />}

      {lista && (
        <div className="rounded-2xl border border-line bg-card p-4">
          <h3 className="mb-2 text-sm font-medium">Wyniki w czasie (%)</h3>
          {lista.length === 0 ? (
            <p className="text-xs text-muted">Zapisz pierwszy arkusz, a pojawi się wykres.</p>
          ) : (
            <>
              <div className="mb-2 flex flex-wrap gap-3 text-[11px] text-muted">
                {przedmioty.map((p, i) => (
                  <span key={p} className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: KOLORY[i % KOLORY.length] }} />
                    {p}
                  </span>
                ))}
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={punkty} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid stroke="rgb(255 255 255 / 0.05)" vertical={false} />
                    <XAxis dataKey="data" tickFormatter={bezRoku} minTickGap={24} {...os} />
                    <YAxis width={30} domain={[0, 100]} {...os} />
                    <Tooltip contentStyle={dymek} labelFormatter={(d) => krotkaData(String(d))} formatter={(v) => `${liczba.format(Number(v))}%`} />
                    <ReferenceLine y={PROG_ZDANIA} stroke="#8e88a8" strokeDasharray="4 4" label={{ value: 'próg 30%', fill: '#8e88a8', fontSize: 10, position: 'insideBottomRight' }} />
                    {przedmioty.map((p, i) => (
                      <Line key={p} dataKey={(d: Record<string, unknown>) => d[p] as number} name={p} stroke={KOLORY[i % KOLORY.length]} strokeWidth={2} dot={{ r: 3 }} connectNulls isAnimationActive={!bezRuchu} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      )}

      <ul className="space-y-1.5">
        {[...(lista ?? [])].reverse().map((a) => (
          <li key={a.id} className="flex items-center gap-3 rounded-xl bg-card px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="text-[13px]">
                {a.subject} <span className="text-[11px] text-muted">({a.level})</span>
              </p>
              <p className="text-[11px] break-words text-muted">{[krotkaData(a.date), a.source, a.note].filter(Boolean).join(' · ')}</p>
            </div>
            <p className="text-right text-[13px] whitespace-nowrap">
              {liczba.format(procent(a))}%
              <span className="block text-[11px] text-muted">
                {liczba.format(Number(a.points))} / {liczba.format(Number(a.max_points))} pkt
              </span>
            </p>
            <button type="button" aria-label={`Usuń arkusz: ${a.subject}`} disabled={trwa} onClick={() => usun(a)} className="cursor-pointer p-1 text-muted hover:text-ink">
              <Trash2 size={14} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
