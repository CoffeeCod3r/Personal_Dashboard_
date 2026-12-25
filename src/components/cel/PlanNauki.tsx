import { ChevronLeft, ChevronRight, FileText, Pencil, Plus } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { krotkaData, naTekst, pierwszyDzienMiesiaca, poniedzialek } from '../../lib/date'
import { usunTemat, zapiszTemat, type Poziom, type Temat } from '../../lib/matura'
import { pobierzZadania, type Zadanie } from '../../lib/tasks'
import { egzamin, nrEgzaminu, skrotPoziomu, TEMATY, useTematy, ustawTemat, ZADANIA, zapiszZadanieTematu } from '../../lib/tematy'
import UczZClaude from '../matura/UczZClaude'
import Ptaszek from '../motion/Ptaszek'
import Szkielet from '../motion/Szkielet'
import { poleCelu, przyciskCelu } from './Kamienie'
import { pigulkaFiltra } from './Materialy'

type Robocze = { id?: string; subject: string; level: Poziom; topic: string; section: string; planned_date: string }

const zTekstu = (t: string) => {
  const [r, m, d] = t.split('-').map(Number)
  return new Date(r, m - 1, d)
}
const przesun = (t: string, dni: number) => {
  const d = zTekstu(t)
  d.setDate(d.getDate() + dni)
  return naTekst(d)
}
const nazwaDnia = new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })

export default function PlanNauki({ goalId }: { goalId: string }) {
  const { tematy, blad: bladTematow } = useTematy()
  const [arkusze, setArkusze] = useState<Zadanie[]>([])
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)
  const [edytowany, setEdytowany] = useState<Robocze | null>(null)
  const [widok, setWidok] = useState<'lista' | 'kalendarz'>('lista')
  const [przedmiot, setPrzedmiot] = useState('')
  const [poziom, setPoziom] = useState<Poziom | ''>('')
  const [niezrobione, setNiezrobione] = useState(false)
  const [tydzien, setTydzien] = useState('')

  useEffect(() => {
    pobierzZadania()
      .then((z) => setArkusze(z.filter((x) => x.title.startsWith('Arkusz CKE'))))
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

  const odswiez = () => {
    window.dispatchEvent(new Event(TEMATY))
    window.dispatchEvent(new Event(ZADANIA))
  }

  function wyslij(e: FormEvent) {
    e.preventDefault()
    if (!edytowany) return
    const { id, subject, level, topic, section, planned_date } = edytowany
    if (!topic.trim() || !subject.trim() || !planned_date) return setBlad('Wpisz przedmiot, temat i dzień.')
    zapisz(async () => {
      const temat = await zapiszTemat(
        {
          level,
          planned_date,
          topic: topic.trim(),
          subject: subject.trim(),
          section: section.trim() || null,
          month: naTekst(pierwszyDzienMiesiaca(zTekstu(planned_date))),
          position: tematy?.find((t) => t.id === id)?.position ?? Math.max(0, ...(tematy ?? []).map((t) => t.position)) + 1,
          goal_id: goalId,
        },
        id,
      )
      await zapiszZadanieTematu(temat)
      odswiez()
      setEdytowany(null)
    })
  }

  function usun(id: string) {
    if (!window.confirm('Usunąć ten temat z planu razem z jego zadaniem?')) return
    zapisz(async () => {
      await usunTemat(id)
      odswiez()
      setEdytowany(null)
    })
  }

  if (!tematy) return bladTematow ? <p role="alert" className="text-xs text-minus">{bladTematow}</p> : <Szkielet ile={3} />

  const przedmioty = [...new Set(tematy.map((t) => t.subject))].sort((a, b) => a.localeCompare(b, 'pl'))
  const wybrany = przedmiot || przedmioty[0] || ''
  const widoczne = tematy.filter(
    (t) => t.subject === wybrany && (!poziom || t.level === poziom) && (!niezrobione || !t.done),
  )
  const egzaminy = [...new Set(widoczne.map(egzamin))].sort((a, b) => nrEgzaminu(a) - nrEgzaminu(b))

  const daty = tematy.flatMap((t) => (t.planned_date ? [t.planned_date] : [])).sort()
  const dzis = naTekst(new Date())
  // bieżący tydzień, a przed startem planu – pierwszy tydzień planu
  const poczatek = tydzien || naTekst(poniedzialek(daty[0] && daty[0] > dzis ? zTekstu(daty[0]) : new Date()))

  const nowy = () => setEdytowany({ subject: wybrany, level: poziom || 'podstawa', topic: '', section: '', planned_date: dzis })

  const wiersz = (t: Temat, zData: boolean) => (
    <li key={t.id} className="flex items-start gap-2 rounded-xl bg-shell px-2.5 py-2">
      <button
        type="button"
        role="checkbox"
        aria-checked={t.done}
        aria-label={t.topic}
        disabled={trwa}
        onClick={() => zapisz(() => ustawTemat(t.id, !t.done))}
        className={`mt-0.5 flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md border ${
          t.done ? 'border-accent bg-accent' : 'border-white/25'
        }`}
      >
        {t.done && <Ptaszek />}
      </button>
      <div className="min-w-0 flex-1 space-y-1">
        <p className={`text-[13px] break-words ${t.done ? 'text-muted line-through' : ''}`}>{t.topic}</p>
        <p className="text-[10px] text-muted">
          {zData ? (t.planned_date ? krotkaData(t.planned_date) : 'bez daty') : `${egzamin(t)}${t.section ? ` · ${t.section}` : ''}`}
        </p>
        <UczZClaude temat={t} />
      </div>
      <button
        type="button"
        aria-label={`Edytuj: ${t.topic}`}
        onClick={() =>
          setEdytowany({
            id: t.id,
            subject: t.subject,
            level: t.level,
            topic: t.topic,
            section: t.section ?? '',
            planned_date: t.planned_date ?? '',
          })
        }
        className="cursor-pointer p-1 text-muted hover:text-ink"
      >
        <Pencil size={12} />
      </button>
    </li>
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {(['lista', 'kalendarz'] as const).map((w) => (
          <button key={w} type="button" aria-pressed={widok === w} onClick={() => setWidok(w)} className={pigulkaFiltra(widok === w)}>
            {w === 'lista' ? 'Lista' : 'Kalendarz'}
          </button>
        ))}
        <button type="button" onClick={nowy} className={`${przyciskCelu} ml-auto`}>
          <Plus size={14} />
          Temat
        </button>
      </div>

      {edytowany && (
        <form onSubmit={wyslij} className="space-y-2 rounded-2xl border border-accent/40 bg-card p-4">
          <input
            autoFocus
            value={edytowany.topic}
            onChange={(e) => setEdytowany({ ...edytowany, topic: e.target.value })}
            placeholder="Temat"
            aria-label="Temat"
            className={`${poleCelu} w-full`}
          />
          <input
            value={edytowany.section}
            onChange={(e) => setEdytowany({ ...edytowany, section: e.target.value })}
            placeholder="Dział (opcjonalnie)"
            aria-label="Dział"
            className={`${poleCelu} w-full`}
          />
          <div className="grid gap-2 sm:grid-cols-3">
            <input
              value={edytowany.subject}
              onChange={(e) => setEdytowany({ ...edytowany, subject: e.target.value })}
              placeholder="Przedmiot"
              aria-label="Przedmiot"
              list="przedmioty-planu"
              className={`${poleCelu} min-w-0`}
            />
            <select
              value={edytowany.level}
              onChange={(e) => setEdytowany({ ...edytowany, level: e.target.value as Poziom })}
              aria-label="Poziom"
              className={`${poleCelu} min-w-0`}
            >
              <option value="podstawa">podstawa</option>
              <option value="rozszerzenie">rozszerzenie</option>
            </select>
            <input
              type="date"
              value={edytowany.planned_date}
              onChange={(e) => setEdytowany({ ...edytowany, planned_date: e.target.value })}
              aria-label="Dzień"
              className={`${poleCelu} min-w-0`}
            />
          </div>
          <datalist id="przedmioty-planu">
            {przedmioty.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={trwa} className={przyciskCelu}>
              Zapisz
            </button>
            <button type="button" onClick={() => setEdytowany(null)} className="cursor-pointer px-3 text-xs text-muted">
              Anuluj
            </button>
            {edytowany.id && (
              <button type="button" disabled={trwa} onClick={() => usun(edytowany.id!)} className="ml-auto cursor-pointer px-3 text-xs text-muted underline">
                Usuń temat
              </button>
            )}
          </div>
        </form>
      )}

      {blad && (
        <p role="alert" className="text-xs text-minus">
          {blad}
        </p>
      )}

      {widok === 'lista' ? (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            {przedmioty.map((p) => (
              <button key={p} type="button" aria-pressed={wybrany === p} onClick={() => setPrzedmiot(p)} className={pigulkaFiltra(wybrany === p)}>
                {p}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {([['', 'Oba poziomy'], ['podstawa', 'PP'], ['rozszerzenie', 'PR']] as const).map(([id, nazwa]) => (
              <button key={id} type="button" aria-pressed={poziom === id} onClick={() => setPoziom(id)} className={pigulkaFiltra(poziom === id)}>
                {nazwa}
              </button>
            ))}
            <label className="ml-auto flex cursor-pointer items-center gap-2 text-[11px] text-muted">
              <input type="checkbox" checked={niezrobione} onChange={(e) => setNiezrobione(e.target.checked)} className="accent-accent" />
              tylko niezrobione
            </label>
          </div>

          {widoczne.length === 0 && <p className="text-xs text-muted">Brak tematów dla tych filtrów.</p>}
          {egzaminy.map((e) => {
            const zEgzaminu = widoczne.filter((t) => egzamin(t) === e)
            const dzialy = [...new Set(zEgzaminu.map((t) => t.section ?? ''))]
            return (
              <section key={e} className="space-y-2">
                <h3 className="text-sm font-medium">
                  {zEgzaminu[0].subject} {skrotPoziomu(zEgzaminu[0])}
                </h3>
                {dzialy.map((d, i) => {
                  const wDziale = zEgzaminu.filter((t) => (t.section ?? '') === d)
                  const wszystkie = tematy.filter((t) => egzamin(t) === e && (t.section ?? '') === d)
                  return (
                    <details key={d} open={i === 0} className="rounded-2xl border border-line bg-card p-3">
                      <summary className="cursor-pointer text-xs text-accent-2">
                        {d || 'Tematy'}{' '}
                        <span className="text-muted">
                          · {wszystkie.filter((t) => t.done).length} / {wszystkie.length}
                        </span>
                      </summary>
                      <ul className="mt-2 space-y-1.5">{wDziale.map((t) => wiersz(t, true))}</ul>
                    </details>
                  )
                })}
              </section>
            )
          })}
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <button type="button" aria-label="Poprzedni tydzień" onClick={() => setTydzien(przesun(poczatek, -7))} className="cursor-pointer rounded-full bg-card p-2">
              <ChevronLeft size={14} />
            </button>
            <p className="text-xs">
              {krotkaData(poczatek)} – {krotkaData(przesun(poczatek, 6))}
            </p>
            <button type="button" aria-label="Następny tydzień" onClick={() => setTydzien(przesun(poczatek, 7))} className="cursor-pointer rounded-full bg-card p-2">
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="grid items-start gap-3 md:grid-cols-2">
            {Array.from({ length: 7 }, (_, i) => przesun(poczatek, i)).map((d) => {
              const tego = tematy.filter((t) => t.planned_date === d)
              const arkuszeDnia = arkusze.filter((a) => a.due_date === d)
              return (
                <section key={d} className={`rounded-2xl border bg-card p-3 ${d === dzis ? 'border-accent/60' : 'border-line'}`}>
                  <h3 className="mb-2 text-xs font-medium first-letter:uppercase">{nazwaDnia.format(zTekstu(d))}</h3>
                  <ul className="space-y-1.5">
                    {arkuszeDnia.map((a) => (
                      <li key={a.id} className="flex items-start gap-2 rounded-xl bg-accent/15 px-2.5 py-2 text-xs">
                        <FileText size={14} className="shrink-0 text-accent-2" />
                        {a.title}
                      </li>
                    ))}
                    {tego.map((t) => wiersz(t, false))}
                  </ul>
                  {tego.length + arkuszeDnia.length === 0 && <p className="text-[11px] text-muted">Wolne.</p>}
                </section>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
