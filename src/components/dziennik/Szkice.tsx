import { useState } from 'react'
import { krotkaData, naTekst } from '../../lib/date'
import { MAX_POSTA, opublikuj, zmienSzkic, type StatusSzkicu, type Szkic, type WpisDziennika } from '../../lib/journal'
import { poprawnyLink } from '../../lib/matura'
import { poleCelu, przyciskCelu } from '../cel/Kamienie'

const nazwy: Record<StatusSzkicu, string> = {
  szkic: 'szkic',
  zatwierdzony: 'zatwierdzony',
  opublikowany: 'opublikowany',
  odrzucony: 'odrzucony',
}
const maly = 'cursor-pointer rounded-full border border-line bg-shell px-3 py-1.5 text-[11px] hover:border-accent'

type Props = {
  szkice: Szkic[]
  wpisy: WpisDziennika[]
  odswiez: () => void
  onBlad: (b: string) => void
  pokazWpis: (id: string) => void
}

export default function Szkice({ szkice, wpisy, odswiez, onBlad, pokazWpis }: Props) {
  const [edytowany, setEdytowany] = useState<{ id: string; tekst: string } | null>(null)
  const [skopiowany, setSkopiowany] = useState('')
  const [trwa, setTrwa] = useState(false)

  async function zmien(akcja: () => Promise<void>) {
    onBlad('')
    setTrwa(true)
    try {
      await akcja()
    } catch (e) {
      onBlad((e as Error).message)
    }
    // także po błędzie: część zmian mogła się zapisać
    odswiez()
    setTrwa(false)
  }

  function opublikowano(s: Szkic) {
    const wpisany = window.prompt('Wklej link do opublikowanego posta:')
    if (wpisany === null) return
    const link = poprawnyLink(wpisany)
    if (!link) return onBlad('To nie wygląda na poprawny link.')
    zmien(() => opublikuj(s, link))
  }

  if (szkice.length === 0) return <p className="text-xs text-muted">Nie ma jeszcze szkiców. Muse doda je z wpisów „Do publikacji”.</p>

  return (
    <ul className="space-y-3">
      {szkice.map((s) => (
        <li key={s.id} className={`rounded-2xl border bg-card p-4 ${s.status === 'szkic' ? 'border-accent/50' : 'border-line'}`}>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
            {s.series && <span className="text-sm font-medium text-ink">{s.series}</span>}
            <span className="rounded-full bg-white/5 px-2 py-0.5">{nazwy[s.status]}</span>
            <span>
              {s.platform} · {s.author} · {krotkaData(naTekst(new Date(s.created_at)))}
            </span>
          </div>

          {edytowany?.id === s.id ? (
            <div className="mt-2 space-y-2">
              <textarea
                value={edytowany.tekst}
                maxLength={MAX_POSTA}
                rows={10}
                onChange={(e) => setEdytowany({ id: s.id, tekst: e.target.value })}
                aria-label="Treść posta"
                className={`${poleCelu} w-full`}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={trwa || !edytowany.tekst.trim()}
                  onClick={() => zmien(() => zmienSzkic(s.id, { content: edytowany.tekst })).then(() => setEdytowany(null))}
                  className={przyciskCelu}
                >
                  Zapisz
                </button>
                <button type="button" onClick={() => setEdytowany(null)} className="cursor-pointer px-3 text-xs text-muted">
                  Anuluj
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-[13px] break-words whitespace-pre-wrap">{s.content}</p>
          )}

          {s.journal_ids.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-2 text-[11px] text-muted">
              Z wpisów:
              {s.journal_ids.map((id) => {
                const w = wpisy.find((x) => x.id === id)
                return w ? (
                  <button key={id} type="button" onClick={() => pokazWpis(id)} className="cursor-pointer text-accent-2 underline">
                    {krotkaData(w.date)} · {w.project}
                  </button>
                ) : (
                  <span key={id}>usunięty wpis</span>
                )
              })}
            </p>
          )}
          {s.post_url?.startsWith('http') && (
            <a href={s.post_url} target="_blank" rel="noopener noreferrer" className="mt-2 block text-[11px] text-accent-2 underline">
              Zobacz post
            </a>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {s.status !== 'opublikowany' && (
              <button type="button" onClick={() => setEdytowany({ id: s.id, tekst: s.content })} className={maly}>
                Edytuj
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                navigator.clipboard
                  .writeText(s.content)
                  .then(() => setSkopiowany(s.id))
                  .catch(() => onBlad('Nie udało się skopiować tekstu.'))
              }
              className={maly}
            >
              {skopiowany === s.id ? 'Skopiowano' : 'Kopiuj tekst'}
            </button>
            {s.status === 'szkic' && (
              <button type="button" disabled={trwa} onClick={() => zmien(() => zmienSzkic(s.id, { status: 'zatwierdzony' }))} className={maly}>
                Zatwierdź
              </button>
            )}
            {(s.status === 'szkic' || s.status === 'zatwierdzony') && (
              <>
                <button type="button" disabled={trwa} onClick={() => zmien(() => zmienSzkic(s.id, { status: 'odrzucony' }))} className={maly}>
                  Odrzuć
                </button>
                <button type="button" disabled={trwa} onClick={() => opublikowano(s)} className={maly}>
                  Oznacz jako opublikowany
                </button>
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
