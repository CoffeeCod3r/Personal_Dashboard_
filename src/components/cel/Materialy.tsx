import { BookOpen, FileText, Globe, GraduationCap, Headphones, Play, Plus, Star, Trash2, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import {
  dodajMaterial,
  pobierzMaterialy,
  poprawnyLink,
  rodzaje,
  rodzajZLinku,
  usunMaterial,
  zmienMaterial,
  type Material,
  type Rodzaj,
} from '../../lib/matura'
import Ptaszek from '../motion/Ptaszek'
import Szkielet from '../motion/Szkielet'
import { poleCelu, przyciskCelu } from './Kamienie'

const ikony: Record<Rodzaj, LucideIcon> = {
  film: Play,
  podcast: Headphones,
  artykul: BookOpen,
  arkusze: FileText,
  kurs: GraduationCap,
  strona: Globe,
}

export const pigulkaFiltra = (aktywna: boolean) =>
  `cursor-pointer rounded-full px-3 py-1.5 text-[11px] ${aktywna ? 'bg-accent text-white' : 'bg-card text-muted'}`

/** Ulubione na górze, przerobione na dole. */
const kolejnosc = (a: Material, b: Material) =>
  Number(a.done) - Number(b.done) || Number(b.favorite) - Number(a.favorite) || a.title.localeCompare(b.title, 'pl')

export default function Materialy({ goalId }: { goalId: string }) {
  const [lista, setLista] = useState<Material[] | null>(null)
  const [blad, setBlad] = useState('')
  const [rodzaj, setRodzaj] = useState<Rodzaj | ''>('')
  const [przedmiot, setPrzedmiot] = useState('')
  const [szukaj, setSzukaj] = useState('')
  const [formularz, setFormularz] = useState(false)
  const [nowy, setNowy] = useState({ url: '', title: '', kind: 'strona' as Rodzaj, subject: '', note: '' })
  const [trwa, setTrwa] = useState(false)

  useEffect(() => {
    pobierzMaterialy(goalId)
      .then(setLista)
      .catch((e: Error) => setBlad(e.message))
  }, [goalId])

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

  const zmien = (m: Material, zmiany: Partial<Material>) =>
    zapisz(async () => {
      const po = await zmienMaterial(m.id, zmiany)
      setLista((l) => l!.map((x) => (x.id === po.id ? po : x)))
    })

  function usun(m: Material) {
    if (!window.confirm(`Usunąć materiał „${m.title}”?`)) return
    zapisz(async () => {
      await usunMaterial(m.id)
      setLista((l) => l!.filter((x) => x.id !== m.id))
    })
  }

  function dodaj(e: FormEvent) {
    e.preventDefault()
    const url = poprawnyLink(nowy.url)
    if (!url) return setBlad('Wklej poprawny link, np. https://youtube.com/…')
    if (!nowy.title.trim()) return setBlad('Wpisz tytuł.')
    zapisz(async () => {
      const m = await dodajMaterial({
        goal_id: goalId,
        url,
        title: nowy.title.trim(),
        kind: nowy.kind,
        subject: nowy.subject.trim() || null,
        note: nowy.note.trim() || null,
      })
      setLista((l) => [...(l ?? []), m])
      setNowy({ url: '', title: '', kind: 'strona', subject: '', note: '' })
      setFormularz(false)
    })
  }

  const przedmioty = [...new Set((lista ?? []).flatMap((m) => m.subject ?? []))].sort((a, b) => a.localeCompare(b, 'pl'))
  const widoczne = (lista ?? [])
    .filter(
      (m) =>
        (!rodzaj || m.kind === rodzaj) &&
        (!przedmiot || m.subject === przedmiot) &&
        m.title.toLowerCase().includes(szukaj.trim().toLowerCase()),
    )
    .sort(kolejnosc)

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          type="search"
          value={szukaj}
          onChange={(e) => setSzukaj(e.target.value)}
          placeholder="Szukaj po tytule"
          aria-label="Szukaj po tytule"
          className={`${poleCelu} min-w-0 flex-1`}
        />
        <button type="button" aria-expanded={formularz} onClick={() => setFormularz((v) => !v)} className={przyciskCelu}>
          <Plus size={14} />
          Materiał
        </button>
      </div>

      {formularz && (
        <form onSubmit={dodaj} className="space-y-2 rounded-2xl border border-line bg-card p-4">
          <input
            value={nowy.url}
            onChange={(e) => {
              const url = e.target.value
              setNowy((n) => ({ ...n, url, kind: rodzajZLinku(url) ?? n.kind }))
            }}
            placeholder="Link"
            aria-label="Link"
            inputMode="url"
            className={`${poleCelu} w-full`}
          />
          <input
            value={nowy.title}
            onChange={(e) => setNowy({ ...nowy, title: e.target.value })}
            placeholder="Tytuł"
            aria-label="Tytuł"
            className={`${poleCelu} w-full`}
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={nowy.kind}
              onChange={(e) => setNowy({ ...nowy, kind: e.target.value as Rodzaj })}
              aria-label="Rodzaj"
              className={poleCelu}
            >
              {Object.entries(rodzaje).map(([id, nazwa]) => (
                <option key={id} value={id}>
                  {nazwa}
                </option>
              ))}
            </select>
            <input
              value={nowy.subject}
              onChange={(e) => setNowy({ ...nowy, subject: e.target.value })}
              placeholder="Przedmiot / temat"
              aria-label="Przedmiot"
              list="przedmioty-materialow"
              className={`${poleCelu} min-w-0`}
            />
          </div>
          <datalist id="przedmioty-materialow">
            {przedmioty.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
          <input
            value={nowy.note}
            onChange={(e) => setNowy({ ...nowy, note: e.target.value })}
            placeholder="Notatka"
            aria-label="Notatka"
            className={`${poleCelu} w-full`}
          />
          <button type="submit" disabled={trwa} className={`${przyciskCelu} w-full`}>
            Dodaj materiał
          </button>
        </form>
      )}

      <div className="flex flex-wrap gap-1.5">
        <button type="button" aria-pressed={!rodzaj} onClick={() => setRodzaj('')} className={pigulkaFiltra(!rodzaj)}>
          Wszystkie
        </button>
        {(Object.keys(rodzaje) as Rodzaj[]).map((r) => (
          <button key={r} type="button" aria-pressed={rodzaj === r} onClick={() => setRodzaj(rodzaj === r ? '' : r)} className={pigulkaFiltra(rodzaj === r)}>
            {rodzaje[r]}
          </button>
        ))}
      </div>
      {przedmioty.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {przedmioty.map((p) => (
            <button key={p} type="button" aria-pressed={przedmiot === p} onClick={() => setPrzedmiot(przedmiot === p ? '' : p)} className={pigulkaFiltra(przedmiot === p)}>
              {p}
            </button>
          ))}
        </div>
      )}

      {blad && (
        <p role="alert" className="text-xs text-minus">
          {blad}
        </p>
      )}
      {lista === null && !blad && <Szkielet ile={3} />}
      {lista && widoczne.length === 0 && (
        <p className="text-xs text-muted">{lista.length ? 'Nic nie pasuje do filtrów.' : 'Nie ma jeszcze materiałów.'}</p>
      )}

      <ul className="grid gap-2 md:grid-cols-2">
        {widoczne.map((m) => {
          const Ikona = ikony[m.kind]
          return (
            <li key={m.id} className={`flex items-start gap-3 rounded-2xl border border-line bg-card p-3 ${m.done ? 'opacity-50' : ''}`}>
              <span className="rounded-lg bg-accent/20 p-2 text-accent-2">
                <Ikona size={14} />
              </span>
              <a
                href={/^https?:/i.test(m.url) ? m.url : undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 flex-1 hover:text-accent-2"
              >
                <span className="block text-[13px] break-words">{m.title}</span>
                <span className="block text-[11px] text-muted">{[m.subject, m.note].filter(Boolean).join(' · ')}</span>
              </a>
              <span className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-pressed={m.favorite}
                  aria-label={`Ulubione: ${m.title}`}
                  disabled={trwa}
                  onClick={() => zmien(m, { favorite: !m.favorite })}
                  className={`cursor-pointer p-1 ${m.favorite ? 'text-accent-2' : 'text-muted'}`}
                >
                  <Star size={15} fill={m.favorite ? 'currentColor' : 'none'} />
                </button>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={m.done}
                  aria-label={`Przerobione: ${m.title}`}
                  disabled={trwa}
                  onClick={() => zmien(m, { done: !m.done })}
                  className={`flex size-5 cursor-pointer items-center justify-center rounded-md border ${m.done ? 'border-accent bg-accent' : 'border-white/25'}`}
                >
                  {m.done && <Ptaszek />}
                </button>
                <button type="button" aria-label={`Usuń: ${m.title}`} disabled={trwa} onClick={() => usun(m)} className="cursor-pointer p-1 text-muted hover:text-ink">
                  <Trash2 size={13} />
                </button>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
