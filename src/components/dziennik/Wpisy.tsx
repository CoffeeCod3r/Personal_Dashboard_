import { CalendarCheck, Clock, Flame, FolderGit2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { krotkaData, naTekst } from '../../lib/date'
import { statystyki, ustawPublikacje, usunWpis, type WpisDziennika } from '../../lib/journal'
import { poleCelu, przyciskCelu } from '../cel/Kamienie'
import { pigulkaFiltra } from '../cel/Materialy'
import Karta from '../pulpit/Karta'
import Formularz from './Formularz'

type Props = { wpisy: WpisDziennika[]; odswiez: () => void; onBlad: (b: string) => void }

export default function Wpisy({ wpisy, odswiez, onBlad }: Props) {
  // formularz od razu otwarty, dopóki nie ma dzisiejszego wpisu
  const [formularz, setFormularz] = useState(() => !wpisy.some((w) => w.date === naTekst(new Date())))
  const [projekt, setProjekt] = useState('')
  const [tag, setTag] = useState('')
  const [szukaj, setSzukaj] = useState('')

  const s = statystyki(wpisy)
  const projekty = [...new Set(wpisy.map((w) => w.project))]
  const tagi = [...new Set(wpisy.flatMap((w) => w.tags))].sort((a, b) => a.localeCompare(b, 'pl'))
  const fraza = szukaj.trim().toLowerCase()
  const widoczne = wpisy.filter(
    (w) =>
      (!projekt || w.project === projekt) &&
      (!tag || w.tags.includes(tag)) &&
      (!fraza || [w.done, w.problem, w.solution, w.learned, ...w.tags].join(' ').toLowerCase().includes(fraza)),
  )

  async function zmien(akcja: () => Promise<void>) {
    onBlad('')
    try {
      await akcja()
      odswiez()
    } catch (e) {
      onBlad((e as Error).message)
    }
  }

  const liczby = [
    { Ikona: CalendarCheck, tytul: 'Wpisy w tym miesiącu', wartosc: s.wMiesiacu },
    { Ikona: Clock, tytul: 'Minuty w tym tygodniu', wartosc: s.minutyWTygodniu },
    { Ikona: Flame, tytul: 'Seria dni', wartosc: s.seria },
    { Ikona: FolderGit2, tytul: 'Najczęstszy projekt', wartosc: s.projekt },
  ]

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {liczby.map((l) => (
          <Karta key={l.tytul} Ikona={l.Ikona} tytul={l.tytul}>
            <p className="text-2xl font-semibold break-words">{l.wartosc}</p>
          </Karta>
        ))}
      </div>

      {formularz ? (
        <Formularz
          onZapisano={() => {
            setFormularz(false)
            odswiez()
          }}
        />
      ) : (
        <button type="button" onClick={() => setFormularz(true)} className={przyciskCelu}>
          <Plus size={14} />
          Nowy wpis
        </button>
      )}

      {wpisy.length > 0 && (
        <div className="space-y-2">
          <input value={szukaj} onChange={(e) => setSzukaj(e.target.value)} placeholder="Szukaj w dzienniku" aria-label="Szukaj" className={`${poleCelu} w-full`} />
          <div className="flex flex-wrap gap-1.5">
            {['', ...projekty].map((p) => (
              <button key={p} type="button" aria-pressed={projekt === p} onClick={() => setProjekt(p)} className={pigulkaFiltra(projekt === p)}>
                {p || 'Wszystkie projekty'}
              </button>
            ))}
          </div>
          {tagi.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tagi.map((t) => (
                <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(tag === t ? '' : t)} className={pigulkaFiltra(tag === t)}>
                  #{t}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {wpisy.length === 0 && <p className="text-xs text-muted">Dziennik jest pusty. Pierwszy wpis zajmie 2 minuty.</p>}
      {wpisy.length > 0 && widoczne.length === 0 && <p className="text-xs text-muted">Nic nie pasuje do filtrów.</p>}

      <ol className="space-y-3 border-l border-accent/30 pl-4">
        {widoczne.map((w) => (
          <li key={w.id} id={`wpis-${w.id}`} className="relative scroll-mt-4 rounded-2xl border border-line bg-card p-4">
            <span aria-hidden="true" className="absolute top-5 -left-[21px] size-2.5 rounded-full bg-accent-2 shadow-[0_0_8px_rgb(168_85_247)]" />
            <div className="flex flex-wrap items-center gap-2 pr-7 text-[11px] text-muted">
              <span>{krotkaData(w.date)}</span>
              <span className="rounded-full bg-white/5 px-2 py-0.5">{w.project}</span>
              {w.minutes !== null && <span>{w.minutes} min</span>}
              {w.publish && <span className="rounded-full bg-accent/25 px-2 py-0.5 text-accent-2">Do publikacji</span>}
              {w.used_in_post && <span className="rounded-full bg-plus/15 px-2 py-0.5 text-plus">Użyte w poście</span>}
              <button
                type="button"
                aria-label={`Usuń wpis z ${krotkaData(w.date)}`}
                onClick={() => window.confirm('Usunąć ten wpis?') && zmien(() => usunWpis(w))}
                className="absolute top-3 right-3 cursor-pointer p-1 hover:text-ink"
              >
                <Trash2 size={13} />
              </button>
            </div>
            <p className="mt-2 text-sm break-words whitespace-pre-wrap">{w.done}</p>
            {[
              ['Problem', w.problem],
              ['Rozwiązanie', w.solution],
              ['Nauka', w.learned],
            ].map(
              ([nazwa, tresc]) =>
                tresc && (
                  <p key={nazwa} className="mt-1 text-xs break-words whitespace-pre-wrap text-muted">
                    <span className="text-accent-2">{nazwa}:</span> {tresc}
                  </p>
                ),
            )}
            {w.url && (
              <a href={w.url} target="_blank" rel="noopener noreferrer">
                <img src={w.url} alt={`Zrzut: ${w.done}`} loading="lazy" className="mt-2 max-h-52 rounded-xl" />
              </a>
            )}
            {w.commit_urls.length > 0 && (
              <p className="mt-2 flex flex-wrap gap-2 text-[11px]">
                {w.commit_urls
                  .filter((u) => u.startsWith('https://'))
                  .map((u) => (
                    <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="text-accent-2 underline">
                      commit {u.split('/').pop()?.slice(0, 7)}
                    </a>
                  ))}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-muted">
              {w.tags.map((t) => (
                <span key={t}>#{t}</span>
              ))}
              <label className="ml-auto flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" checked={w.publish} onChange={() => zmien(() => ustawPublikacje(w.id, !w.publish))} className="accent-accent" />
                do publikacji
              </label>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
