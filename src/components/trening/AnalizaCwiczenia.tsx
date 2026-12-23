import { useReducedMotion } from 'framer-motion'
import { LineChart as IkonaWykresu } from 'lucide-react'
import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { krotkaData } from '../../lib/date'
import { ileKg, jednostka, moc, opisWyniku, podpowiedz, type DaneTreningu } from '../../lib/training'
import Karta from '../pulpit/Karta'
import { pole } from './KartaCwiczenia'
import { bezRoku, dymek, os } from './wykres'

export default function AnalizaCwiczenia({ dane }: { dane: DaneTreningu }) {
  const bezRuchu = useReducedMotion()
  const [szukaj, setSzukaj] = useState('')
  // na start ostatnio ćwiczone
  const [wybrane, setWybrane] = useState(dane.wyniki[0]?.exercise_id ?? dane.cwiczenia[0]?.id ?? '')

  const pasujace = dane.cwiczenia.filter((c) => c.name.toLowerCase().includes(szukaj.trim().toLowerCase()))
  const cwiczenie = pasujace.find((c) => c.id === wybrane) ?? pasujace[0]
  const wyniki = dane.wyniki.filter((w) => w.exercise_id === cwiczenie?.id) // najnowsze najpierw
  const ciezar = cwiczenie?.kind === 'weight'
  const opisMocy = (n: number) => (ciezar ? ileKg(Math.round(n * 10) / 10) : `${n} ${jednostka(cwiczenie!.kind)}`)

  const najlepszy = wyniki.length
    ? wyniki.reduce((a, w) => (moc(w, cwiczenie!.kind) >= moc(a, cwiczenie!.kind) ? w : a))
    : undefined
  const punkty = [...wyniki].reverse().map((w) => ({
    data: w.date,
    ciezar: ciezar ? (w.weight_kg === null ? null : Number(w.weight_kg)) : null,
    moc: Math.round(moc(w, cwiczenie!.kind) * 10) / 10,
  }))

  const aktywny = dane.plany.find((p) => p.active)
  const dniPlanu = dane.dni.filter((d) => d.plan_id === aktywny?.id).map((d) => d.id)
  const pozycja =
    dane.pozycje.find((p) => p.exercise_id === cwiczenie?.id && dniPlanu.includes(p.plan_day_id)) ??
    dane.pozycje.find((p) => p.exercise_id === cwiczenie?.id)

  return (
    <Karta Ikona={IkonaWykresu} tytul="Ćwiczenie">
      <div className="grid gap-2 text-[11px] text-muted sm:grid-cols-2">
        <label>
          Szukaj
          <input type="search" value={szukaj} onChange={(e) => setSzukaj(e.target.value)} className={pole} />
        </label>
        <label className="min-w-0">
          Ćwiczenie
          <select value={cwiczenie?.id ?? ''} onChange={(e) => setWybrane(e.target.value)} className={pole}>
            {pasujace.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!cwiczenie && <p className="mt-3 text-xs text-muted">Nie ma takiego ćwiczenia.</p>}
      {cwiczenie && !najlepszy && (
        <p className="mt-3 text-xs text-muted">Brak wpisów. Zapisz wynik w zakładce Trening.</p>
      )}

      {cwiczenie && najlepszy && (
        <>
          <p className="mt-3 text-[11px] text-muted">Rekord ({krotkaData(najlepszy.date)})</p>
          <p className="text-2xl font-semibold">
            {opisMocy(moc(najlepszy, cwiczenie.kind))}
            {ciezar && <span className="text-xs text-muted"> e1RM</span>}
          </p>
          <div className="mt-2 flex gap-4 text-[11px] text-muted">
            {ciezar && (
              <span className="flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-muted" /> ciężar
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-accent-2" /> {ciezar ? 'e1RM' : 'łącznie'}
            </span>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={punkty} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="rgb(255 255 255 / 0.05)" vertical={false} />
                <XAxis dataKey="data" tickFormatter={bezRoku} minTickGap={24} {...os} />
                <YAxis width={36} domain={['auto', 'auto']} {...os} />
                <Tooltip
                  contentStyle={dymek}
                  labelFormatter={(d) => krotkaData(String(d))}
                  formatter={(v, nazwa) => [String(v).replace('.', ','), nazwa === 'ciezar' ? 'Ciężar' : ciezar ? 'e1RM' : 'Łącznie']}
                />
                {ciezar && <Line dataKey="ciezar" stroke="#8e88a8" strokeWidth={1.5} dot={{ r: 2 }} isAnimationActive={!bezRuchu} />}
                <Line dataKey="moc" stroke="#a855f7" strokeWidth={2.5} dot={{ r: 3, fill: '#f4f2ff', strokeWidth: 0 }} isAnimationActive={!bezRuchu} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <table className="mt-3 w-full text-left text-[11px]">
            <thead className="text-muted">
              <tr>
                <th className="py-1 font-normal">Data</th>
                <th className="py-1 font-normal">Wynik</th>
                <th className="py-1 text-right font-normal">{ciezar ? 'e1RM' : ''}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {wyniki.slice(0, 10).map((w) => (
                <tr key={w.id}>
                  <td className="py-1.5 pr-2 whitespace-nowrap">{krotkaData(w.date)}</td>
                  <td className="py-1.5">{opisWyniku(w, cwiczenie.kind)}</td>
                  <td className="py-1.5 pl-2 text-right whitespace-nowrap">{ciezar && opisMocy(moc(w, cwiczenie.kind))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {pozycja && (
            <p className="mt-3 rounded-xl bg-shell p-3 text-[11px]">
              <span className="text-muted">Następny trening: </span>
              {podpowiedz(cwiczenie.kind, pozycja, wyniki[0])}
            </p>
          )}
        </>
      )}
    </Karta>
  )
}
