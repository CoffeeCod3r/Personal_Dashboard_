import { GitCommitHorizontal, ImagePlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { naTekst } from '../../lib/date'
import { dodajWpis, pobierzDzisiejszeCommity, PROJEKTY, type Commit } from '../../lib/journal'
import { poprawnyLink } from '../../lib/matura'
import { czytaj, zapisz } from '../../lib/ustawienia'
import { poleCelu, przyciskCelu } from '../cel/Kamienie'
import { pigulkaFiltra } from '../cel/Materialy'

const KLUCZ_PROJEKTU = 'dziennik:projekt'
const pole = `${poleCelu} w-full`

export default function Formularz({ onZapisano }: { onZapisano: () => void }) {
  const [date, setDate] = useState(naTekst(new Date()))
  const [projekt, setProjekt] = useState(() => czytaj(KLUCZ_PROJEKTU) ?? PROJEKTY[0])
  const [done, setDone] = useState('')
  const [problem, setProblem] = useState('')
  const [solution, setSolution] = useState('')
  const [minutes, setMinutes] = useState('')
  const [learned, setLearned] = useState('')
  const [tagi, setTagi] = useState('')
  const [linki, setLinki] = useState('')
  const [publish, setPublish] = useState(false)
  const [zrzut, setZrzut] = useState<File | null>(null)
  const [commity, setCommity] = useState<Commit[] | null>(null)
  const [podpowiedz, setPodpowiedz] = useState('')
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)

  const zaznaczone = linki.split(/\s+/).filter(Boolean)

  async function pobierzCommity() {
    setBlad('')
    setTrwa(true)
    try {
      setCommity(await pobierzDzisiejszeCommity())
    } catch (e) {
      setBlad((e as Error).message)
    }
    setTrwa(false)
  }

  function przelacz(url: string) {
    const nowe = zaznaczone.includes(url) ? zaznaczone.filter((u) => u !== url) : [...zaznaczone, url]
    setLinki(nowe.join('\n'))
    const tekst = (commity ?? [])
      .filter((c) => nowe.includes(c.url))
      .map((c) => c.wiadomosc)
      .join('; ')
    // podpowiadamy tylko, dopóki pole jest puste albo ma naszą poprzednią podpowiedź
    if (!done || done === podpowiedz) setDone(tekst)
    setPodpowiedz(tekst)
  }

  async function wyslij(e: FormEvent) {
    e.preventDefault()
    if (!done.trim()) return setBlad('Napisz, co zrobiłeś(-aś).')
    const commit_urls = zaznaczone.map((l) => poprawnyLink(l))
    if (commit_urls.some((u) => !u)) return setBlad('Jeden z linków do commitów jest niepoprawny.')
    setBlad('')
    setTrwa(true)
    try {
      await dodajWpis(
        {
          date,
          project: projekt,
          done: done.trim(),
          problem: problem.trim() || null,
          solution: solution.trim() || null,
          minutes: minutes ? Math.round(Number(minutes)) : null,
          learned: learned.trim() || null,
          commit_urls: commit_urls as string[],
          tags: [...new Set(tagi.split(',').map((t) => t.trim()).filter(Boolean))],
          publish,
        },
        zrzut,
      )
      zapisz(KLUCZ_PROJEKTU, projekt)
      onZapisano()
    } catch (e) {
      setBlad((e as Error).message)
      setTrwa(false)
    }
  }

  return (
    <form onSubmit={wyslij} className="space-y-2 rounded-2xl border border-accent/40 bg-card p-4">
      <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} aria-label="Data" className={pole} />
      <div className="flex flex-wrap gap-1.5">
        {PROJEKTY.map((p) => (
          <button key={p} type="button" aria-pressed={projekt === p} onClick={() => setProjekt(p)} className={pigulkaFiltra(projekt === p)}>
            {p}
          </button>
        ))}
      </div>
      <textarea value={done} onChange={(e) => setDone(e.target.value)} rows={2} placeholder="Co zrobiłem (1–2 zdania) *" aria-label="Co zrobiłem" className={pole} />
      <textarea value={problem} onChange={(e) => setProblem(e.target.value)} rows={2} placeholder="Problem" aria-label="Problem" className={pole} />
      <textarea value={solution} onChange={(e) => setSolution(e.target.value)} rows={2} placeholder="Jak rozwiązałem" aria-label="Jak rozwiązałem" className={pole} />
      <input value={learned} onChange={(e) => setLearned(e.target.value)} placeholder="Czego się nauczyłem (1 zdanie)" aria-label="Czego się nauczyłem" className={pole} />
      <div className="grid grid-cols-[7rem_1fr] gap-2">
        <input type="number" min="0" max="1440" value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="Minuty" aria-label="Ile minut" className={`${poleCelu} min-w-0`} />
        <input value={tagi} onChange={(e) => setTagi(e.target.value)} placeholder="Tagi po przecinku: React, CSS" aria-label="Tagi" className={`${poleCelu} min-w-0`} />
      </div>

      <textarea value={linki} onChange={(e) => setLinki(e.target.value)} rows={2} placeholder="Linki do commitów (po jednym w linii)" aria-label="Linki do commitów" className={`${pole} text-xs`} />
      <button type="button" disabled={trwa} onClick={pobierzCommity} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-accent/50 px-3 py-2 text-xs hover:bg-accent/15">
        <GitCommitHorizontal size={14} />
        Pobierz dzisiejsze commity
      </button>
      {commity?.length === 0 && <p className="text-[11px] text-muted">Dziś nie ma publicznych commitów.</p>}
      {!!commity?.length && (
        <ul className="max-h-56 space-y-1 overflow-y-auto">
          {commity.map((c) => (
            <li key={c.url}>
              <label className="flex cursor-pointer items-start gap-2 rounded-xl bg-shell px-3 py-2 text-xs">
                <input type="checkbox" checked={zaznaczone.includes(c.url)} onChange={() => przelacz(c.url)} className="mt-0.5 accent-accent" />
                <span className="min-w-0 break-words">
                  <span className="text-accent-2">{c.repo}</span> · {c.wiadomosc}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}

      <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
        <ImagePlus size={14} />
        <span className="min-w-0 flex-1 truncate">{zrzut ? zrzut.name : 'Zrzut ekranu (opcjonalnie)'}</span>
        <input type="file" accept="image/*" onChange={(e) => setZrzut(e.target.files?.[0] ?? null)} className="sr-only" />
      </label>
      <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
        Do publikacji
        <input type="checkbox" role="switch" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="size-5 accent-accent" />
      </label>

      {blad && (
        <p role="alert" className="text-xs text-minus">
          {blad}
        </p>
      )}
      <button type="submit" disabled={trwa} className={przyciskCelu}>
        {trwa ? 'Chwila…' : 'Zapisz wpis'}
      </button>
    </form>
  )
}
