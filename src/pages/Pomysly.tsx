import Szkielet from '../components/motion/Szkielet'
import { Lightbulb, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import Karteczka from '../components/three-d/Karteczka'
import { krotkaData, naTekst } from '../lib/date'
import { pobierzCele, wszystkie, type Cel } from '../lib/goals'
import {
  LIMIT_W_REALIZACJI,
  pobierzPomysly,
  statusy,
  usunPomysl,
  ZAPISANO_POMYSL,
  zmienStatus,
  type Pomysl,
  type Status,
} from '../lib/ideas'
import { etykietaCelu } from '../lib/tasks'

export default function Pomysly() {
  const [pomysly, setPomysly] = useState<Pomysl[] | null>(null)
  const [cele, setCele] = useState<Cel[]>([])
  const [filtr, setFiltr] = useState<Status | 'wszystkie'>('wszystkie')
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)

  const pobierz = useCallback(() => {
    setBlad('')
    pobierzPomysly()
      .then(setPomysly)
      .catch((e: Error) => setBlad(e.message))
  }, [])

  useEffect(() => {
    pobierz()
    pobierzCele()
      .then((c) => setCele(wszystkie(c)))
      .catch(() => {})
    window.addEventListener(ZAPISANO_POMYSL, pobierz)
    return () => window.removeEventListener(ZAPISANO_POMYSL, pobierz)
  }, [pobierz])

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

  function ustaw(p: Pomysl, status: Status, obroc: (zmiana: () => Promise<unknown>) => Promise<void>) {
    if (p.status === status) return
    const wRealizacji = pomysly!.filter((x) => x.status === 'w_realizacji').length
    if (
      status === 'w_realizacji' &&
      wRealizacji >= LIMIT_W_REALIZACJI &&
      !window.confirm(
        `Masz już ${wRealizacji} pomysły w realizacji. Lepiej najpierw skończyć jeden z nich. Ustawić mimo to?`,
      )
    ) {
      return
    }
    zapisz(async () => {
      const nowy = await zmienStatus(p.id, status)
      await obroc(async () => setPomysly((l) => l!.map((x) => (x.id === nowy.id ? nowy : x))))
    })
  }

  function usun(p: Pomysl) {
    if (!window.confirm(`Usunąć pomysł „${p.text}”?`)) return
    zapisz(async () => {
      await usunPomysl(p.id)
      setPomysly((l) => l!.filter((x) => x.id !== p.id))
    })
  }

  const lista = pomysly?.filter((p) => filtr === 'wszystkie' || p.status === filtr)

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 text-2xl font-semibold">Pomysły</h1>

      <p className="mb-4 flex items-start gap-3 rounded-2xl border border-line bg-card p-4 text-xs text-muted">
        <Lightbulb size={16} className="shrink-0 text-accent-2" />
        Nowy pomysł czeka, dopóki nie skończę jednego z 2 obecnych projektów.
      </p>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {[{ id: 'wszystkie' as const, nazwa: 'Wszystkie' }, ...statusy].map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={filtr === s.id}
            onClick={() => setFiltr(s.id)}
            className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] ${
              filtr === s.id ? 'bg-linear-to-r from-accent to-accent-2' : 'bg-card text-muted'
            }`}
          >
            {s.nazwa}
            {pomysly &&
              ` · ${s.id === 'wszystkie' ? pomysly.length : pomysly.filter((p) => p.status === s.id).length}`}
          </button>
        ))}
      </div>

      {blad && (
        <p role="alert" className="mb-3 text-xs text-minus">
          {blad}{' '}
          <button type="button" onClick={pobierz} className="cursor-pointer text-ink underline">
            Odśwież
          </button>
        </p>
      )}
      {pomysly === null && !blad && <Szkielet ile={3} />}
      {lista?.length === 0 && (
        <p className="text-xs text-muted">
          {filtr === 'wszystkie'
            ? 'Nie ma jeszcze pomysłów. Zapisz pierwszy przyciskiem „+ Pomysł”.'
            : 'Nic w tej grupie.'}
        </p>
      )}

      <ul className="space-y-2">
        {lista?.map((p, nr) => {
          const cel = cele.find((c) => c.id === p.goal_id)
          return (
            <Karteczka key={p.id} status={p.status} nr={nr}>
              {(obroc) => (
              <>
              <div className="flex items-start gap-3">
                <p
                  className={`min-w-0 flex-1 text-sm break-words whitespace-pre-wrap ${
                    p.status === 'odrzucone' ? 'text-muted line-through' : ''
                  }`}
                >
                  {p.text}
                </p>
                <button
                  type="button"
                  disabled={trwa}
                  onClick={() => usun(p)}
                  aria-label={`Usuń: ${p.text}`}
                  className="cursor-pointer p-1 text-muted hover:text-ink"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <p className="mt-1 text-[11px] text-muted">
                {[p.category, cel && etykietaCelu(cel), krotkaData(naTekst(new Date(p.created_at)))]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {statusy.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={p.status === s.id}
                    disabled={trwa}
                    onClick={() => ustaw(p, s.id, obroc)}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-[10px] ${
                      p.status === s.id
                        ? 'border-accent bg-accent/25 text-ink'
                        : 'border-line bg-shell text-muted hover:text-ink'
                    }`}
                  >
                    {s.nazwa}
                  </button>
                ))}
              </div>
              </>
              )}
            </Karteczka>
          )
        })}
      </ul>
    </div>
  )
}
