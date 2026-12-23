import Szkielet from '../components/motion/Szkielet'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import FormularzZadania from '../components/FormularzZadania'
import { krotkaData } from '../lib/date'
import { pobierzCele, wszystkie, type Cel } from '../lib/goals'
import { etykietaCelu, nazwyCzestotliwosci, type Czestotliwosc, type Zadanie } from '../lib/tasks'
import { useZadania } from '../lib/useZadania'

const grupy: { id: Czestotliwosc; nazwa: string }[] = [
  { id: 'daily', nazwa: 'Dzienne' },
  { id: 'weekly', nazwa: 'Tygodniowe' },
  { id: 'monthly', nazwa: 'Miesięczne' },
  { id: 'once', nazwa: 'Jednorazowe' },
]

export default function Tydzien() {
  const stan = useZadania()
  const [cele, setCele] = useState<Cel[]>([])
  const [bladCelow, setBladCelow] = useState('')
  // null = zamknięty, 'nowe' = dodawanie, zadanie = edycja
  const [edytowane, setEdytowane] = useState<Zadanie | 'nowe' | null>(null)
  const zamknij = useCallback(() => setEdytowane(null), [])

  useEffect(() => {
    pobierzCele()
      .then((c) => setCele(wszystkie(c)))
      .catch((e: Error) => setBladCelow(e.message))
  }, [])

  function usun(z: Zadanie) {
    if (window.confirm(`Usunąć zadanie „${z.title}” razem z historią odhaczeń?`)) stan.usun(z.id)
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Tydzień</h1>
        <button
          type="button"
          onClick={() => setEdytowane('nowe')}
          className="flex cursor-pointer items-center gap-1 rounded-full bg-linear-to-r from-accent to-accent-2 px-4 py-2 text-xs font-medium"
        >
          <Plus size={14} />
          Zadanie
        </button>
      </div>

      {(stan.blad || bladCelow) && !edytowane && (
        <p role="alert" className="mb-3 text-xs text-minus">
          {stan.blad || bladCelow}
        </p>
      )}
      {stan.zadania === null && !stan.blad && <Szkielet ile={3} />}
      {stan.zadania?.length === 0 && (
        <p className="text-xs text-muted">Nie masz jeszcze żadnych zadań.</p>
      )}

      <div className="space-y-4">
        {grupy.map((g) => {
          const lista = stan.zadania?.filter((z) => z.frequency === g.id) ?? []
          if (!lista.length) return null
          return (
            <section key={g.id} className="rounded-2xl border border-line bg-card p-4">
              <h2 className="mb-2 text-sm font-medium">{g.nazwa}</h2>
              <ul className="divide-y divide-white/5">
                {lista.map((z) => {
                  const cel = cele.find((c) => c.id === z.goal_id)
                  return (
                    <li key={z.id} className="flex items-center gap-3 py-2.5">
                      <div className={`min-w-0 flex-1 ${z.active ? '' : 'opacity-50'}`}>
                        <p className="text-[13px]">{z.title}</p>
                        <p className="text-[11px] text-muted">
                          {[
                            cel && etykietaCelu(cel),
                            nazwyCzestotliwosci[z.frequency],
                            z.times_per_period > 1 && `${z.times_per_period}×`,
                            z.weekdays_only && 'dni robocze',
                            z.due_date ? `termin ${krotkaData(z.due_date)}` : `od ${krotkaData(z.active_from)}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={z.active}
                        aria-label={`Aktywne: ${z.title}`}
                        disabled={stan.trwa}
                        onClick={() => stan.zmien(z.id, { active: !z.active })}
                        className={`h-5 w-9 shrink-0 cursor-pointer rounded-full p-0.5 ${z.active ? 'bg-accent' : 'bg-white/15'}`}
                      >
                        <span
                          className={`block size-4 rounded-full bg-white transition-transform ${z.active ? 'translate-x-4' : ''}`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEdytowane(z)}
                        aria-label={`Edytuj: ${z.title}`}
                        className="cursor-pointer p-1 text-muted hover:text-ink"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={stan.trwa}
                        onClick={() => usun(z)}
                        aria-label={`Usuń: ${z.title}`}
                        className="cursor-pointer p-1 text-muted hover:text-ink"
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>

      {edytowane && (
        <FormularzZadania
          zadanie={edytowane === 'nowe' ? undefined : edytowane}
          cele={cele}
          blad={stan.blad}
          trwa={stan.trwa}
          onZapisz={(dane) =>
            edytowane === 'nowe' ? stan.dodaj(dane) : stan.zmien(edytowane.id, dane)
          }
          onZamknij={zamknij}
        />
      )}
    </>
  )
}
