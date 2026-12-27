import { ArrowRight, BatteryCharging, Pause, Repeat, Undo2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { krotkaData, naTekst } from '../../lib/date'
import { opisPoziomu, zaproponuj, type Zmiana } from '../../lib/energy'
import {
  cofnijDzisiejsze,
  dopasujPojemnosc,
  pobierzEnergie,
  pobierzRuchy,
  pobierzUstawienia,
  przedZmianami,
  zapiszEnergie,
  zastosuj,
  type Ruch,
  type UstawieniaEnergii,
} from '../../lib/energyDane'
import { pobierzOdhaczenia, pobierzZadania, type Zadanie } from '../../lib/tasks'
import { czytaj, zapisz } from '../../lib/ustawienia'
import { poleCelu, przyciskCelu } from '../cel/Kamienie'
import Karta from '../pulpit/Karta'
import Battery3D from '../three-d/Battery3D'
import { KLUCZ_BATERIA, useEfekty } from '../three-d/efekty'
import Battery2D from './Battery2D'

const KLUCZ_POMINIECIA = 'energia:pominieto'
type Propozycja = { zmiany: Zmiana[]; zadania: Zadanie[]; wybrane: boolean[] }

export default function KartaEnergii() {
  const [poziom, setPoziom] = useState<number | null>(null)
  const [notatka, setNotatka] = useState('')
  const [ustawienia, setUstawienia] = useState<UstawieniaEnergii | null>(null)
  const [ruchy, setRuchy] = useState<Ruch[]>([])
  const [propozycja, setPropozycja] = useState<Propozycja | null>(null)
  const [pytanie, setPytanie] = useState(false)
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)
  const dzis = naTekst(new Date())
  const { trzyD } = useEfekty()
  const Bateria = trzyD && czytaj(KLUCZ_BATERIA) !== '0' ? Battery3D : Battery2D

  useEffect(() => {
    Promise.all([pobierzUstawienia(), pobierzEnergie(dzis), pobierzRuchy(dzis)])
      .then(([u, e, r]) => {
        setUstawienia(u)
        setRuchy(r)
        const wpis = e.find((w) => w.date === dzis)
        if (wpis) {
          setPoziom(wpis.level)
          setNotatka(wpis.note ?? '')
        } else if (u.ask_every_morning && czytaj(KLUCZ_POMINIECIA) !== dzis) {
          setPytanie(true)
        }
        return dopasujPojemnosc().catch(console.error)
      })
      .catch((e: Error) => setBlad(e.message))
  }, [dzis])

  const policz = useCallback(
    async (l: number) => {
      const u = ustawienia ?? (await pobierzUstawienia())
      const [lista, dzisiejsze] = await Promise.all([pobierzZadania(), pobierzRuchy(dzis)])
      // liczymy od stanu sprzed dzisiejszych zmian
      const zadania = przedZmianami(lista, dzisiejsze)
      const od = new Date()
      od.setDate(od.getDate() - 7)
      const wczesniejsze = (await pobierzRuchy(naTekst(od))).filter((r) => r.date < dzis && r.to_date)
      const dolozone: Record<string, number> = {}
      for (const r of wczesniejsze) {
        dolozone[r.to_date!] = (dolozone[r.to_date!] ?? 0) + (lista.find((z) => z.id === r.task_id)?.effort ?? 2)
      }
      const zmiany = zaproponuj({
        poziom: l,
        pojemnosc: u.full_capacity,
        zadania,
        odhaczenia: await pobierzOdhaczenia(zadania),
        dolozone,
      })
      setRuchy(dzisiejsze)
      setPropozycja({ zmiany, zadania, wybrane: zmiany.map(() => true) })
    },
    [ustawienia, dzis],
  )

  async function wykonaj(akcja: () => Promise<void>) {
    setBlad('')
    setTrwa(true)
    try {
      await akcja()
    } catch (e) {
      setBlad((e as Error).message)
    }
    setTrwa(false)
  }

  const ustaw = (l: number) =>
    wykonaj(async () => {
      await zapiszEnergie({ date: dzis, level: l, note: notatka.trim() || null })
      setPytanie(false)
      await policz(l)
    })

  const bateria = (
    <>
      <div className="flex items-center gap-4">
        <Bateria poziom={poziom} onZmiana={setPoziom} onKoniec={ustaw} />
        <p className="w-20 shrink-0 text-right text-3xl font-semibold">{poziom === null ? '–' : `${poziom}%`}</p>
      </div>
      <p className="mt-2 text-xs text-muted">
        {poziom === null ? 'Dotknij baterii, żeby ustawić, ile masz dziś siły.' : opisPoziomu(poziom)}
      </p>
    </>
  )

  const nazwa = (id: string) => propozycja?.zadania.find((z) => z.id === id)
  const opis = (m: Zmiana) => {
    const z = nazwa(m.task_id)
    if (m.action === 'zamienione') return { Ikona: Repeat, tytul: z?.title, co: `lżej: ${z?.light_title}` }
    if (m.action === 'pominiete') return { Ikona: Pause, tytul: z?.title, co: 'odpuść dziś' }
    return {
      Ikona: ArrowRight,
      tytul: z?.title,
      co: m.to_date
        ? `przenieś na ${krotkaData(m.to_date)}`
        : `na później w tym ${z?.frequency === 'monthly' ? 'miesiącu' : 'tygodniu'}`,
    }
  }

  return (
    <Karta Ikona={BatteryCharging} tytul="Energia na dziś">
      {bateria}
      {poziom !== null && (
        <>
          <input
            value={notatka}
            onChange={(e) => setNotatka(e.target.value)}
            onBlur={() => wykonaj(() => zapiszEnergie({ date: dzis, level: poziom, note: notatka.trim() || null }))}
            placeholder="Notatka: mało snu, ciężka zmiana…"
            aria-label="Notatka o energii"
            className={`${poleCelu} mt-3 w-full text-xs`}
          />
          {poziom <= 20 && (
            <p className="mt-2 text-xs text-accent-2">Dzień regeneracji: krótki spacer i wcześniej spać.</p>
          )}
        </>
      )}

      {propozycja && (
        <div className="mt-4 rounded-2xl border border-accent/40 bg-shell p-3">
          <p className="mb-2 text-sm font-medium">Propozycja na dziś</p>
          {propozycja.zmiany.length === 0 ? (
            <p className="text-xs text-muted">Wszystko się mieści, nic nie trzeba zmieniać.</p>
          ) : (
            <ul className="max-h-80 space-y-1.5 overflow-y-auto">
              {propozycja.zmiany.map((m, i) => {
                const { Ikona, tytul, co } = opis(m)
                return (
                  <li key={m.task_id}>
                    <label className="flex cursor-pointer items-start gap-2 rounded-xl bg-card px-2.5 py-2 text-xs">
                      <input
                        type="checkbox"
                        checked={propozycja.wybrane[i]}
                        onChange={() =>
                          setPropozycja({ ...propozycja, wybrane: propozycja.wybrane.map((w, j) => (j === i ? !w : w)) })
                        }
                        className="mt-0.5 accent-accent"
                      />
                      <Ikona size={14} className="mt-0.5 shrink-0 text-accent-2" />
                      <span className="min-w-0 break-words">
                        {tytul}
                        <span className="block text-[11px] text-muted">{co}</span>
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {(propozycja.zmiany.length > 0 || ruchy.length > 0) && (
              <button
                type="button"
                disabled={trwa}
                onClick={() =>
                  wykonaj(async () => {
                    const wybrane = propozycja.zmiany.filter((_, i) => propozycja.wybrane[i])
                    await zastosuj(wybrane, propozycja.zadania, poziom!)
                    setRuchy(await pobierzRuchy(dzis))
                    setPropozycja(null)
                  })
                }
                className={przyciskCelu}
              >
                Zastosuj
              </button>
            )}
            <button type="button" onClick={() => setPropozycja(null)} className="cursor-pointer px-3 text-xs text-muted">
              Zamknij
            </button>
          </div>
        </div>
      )}

      {poziom !== null && !propozycja && (
        <button type="button" disabled={trwa} onClick={() => wykonaj(() => policz(poziom))} className="mt-3 cursor-pointer text-[11px] text-accent-2">
          Pokaż propozycję
        </button>
      )}
      {ruchy.length > 0 && (
        <button
          type="button"
          disabled={trwa}
          onClick={() =>
            wykonaj(async () => {
              await cofnijDzisiejsze()
              setRuchy([])
              setPropozycja(null)
            })
          }
          className="mt-2 flex cursor-pointer items-center gap-1 text-[11px] text-muted hover:text-ink"
        >
          <Undo2 size={12} />
          Cofnij dzisiejsze zmiany ({ruchy.length})
        </button>
      )}
      {blad && (
        <p role="alert" className="mt-2 text-xs text-minus">
          {blad}
        </p>
      )}

      {pytanie &&
        createPortal(
          <div className="fixed inset-0 z-40 flex items-end justify-center p-4 sm:items-center">
            <div className="absolute inset-0 bg-black/60" />
            <div role="dialog" aria-modal="true" aria-label="Ile masz dziś siły?" className="wysuwa relative w-full max-w-md rounded-3xl border border-accent/50 bg-card p-6">
              <h2 className="mb-4 text-lg font-semibold">Ile masz dziś siły?</h2>
              {bateria}
              <button
                type="button"
                onClick={() => {
                  zapisz(KLUCZ_POMINIECIA, dzis)
                  setPytanie(false)
                }}
                className="mt-4 cursor-pointer text-xs text-muted underline"
              >
                Pomiń dzisiaj
              </button>
            </div>
          </div>,
          document.body,
        )}
    </Karta>
  )
}
