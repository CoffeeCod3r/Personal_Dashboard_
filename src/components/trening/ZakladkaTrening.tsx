import { Dumbbell, Pencil } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { naTekst } from '../../lib/date'
import {
  czyRekord,
  najblizszyDzien,
  pobierzTrening,
  wybierzPlan,
  zakonczTrening,
  type DaneTreningu,
  type Plan,
  type Wynik,
} from '../../lib/training'
import Szkielet from '../motion/Szkielet'
import Karta from '../pulpit/Karta'
import EdycjaDnia from './EdycjaDnia'
import KartaCwiczenia from './KartaCwiczenia'

const pigulka = (aktywna: boolean) =>
  `cursor-pointer rounded-full px-4 py-2 text-xs ${
    aktywna ? 'bg-linear-to-r from-accent to-accent-2 text-white' : 'bg-shell text-muted'
  }`

/** `onZmiana`: trening albo plan się zmienił, strona odświeża liczniki. */
export default function ZakladkaTrening({ onZmiana }: { onZmiana: () => void }) {
  const [dane, setDane] = useState<DaneTreningu | null>(null)
  const [dzienId, setDzienId] = useState<string | null>(null)
  const [edycja, setEdycja] = useState(false)
  const [podsumowanie, setPodsumowanie] = useState('')
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)

  const pobierz = useCallback(
    () =>
      pobierzTrening()
        .then(setDane)
        .catch((e: Error) => setBlad(e.message)),
    [],
  )
  useEffect(() => {
    pobierz()
  }, [pobierz])

  if (!dane) {
    return blad ? (
      <p role="alert" className="text-xs text-minus">
        {blad}{' '}
        <button type="button" onClick={() => (setBlad(''), pobierz())} className="cursor-pointer text-ink underline">
          Spróbuj ponownie
        </button>
      </p>
    ) : (
      <Szkielet ile={3} />
    )
  }

  if (dane.plany.length === 0) {
    return (
      <p className="text-xs text-muted">
        Nie ma jeszcze planów na tym koncie. Sprawdź, czy w trening.sql był Twój e-mail i czy konto istniało przed
        uruchomieniem pliku.
      </p>
    )
  }

  const plan = dane.plany.find((p) => p.active)
  const dni = dane.dni.filter((d) => d.plan_id === plan?.id)
  const dzien = dni.find((d) => d.id === dzienId) ?? najblizszyDzien(dni)
  const pozycje = dane.pozycje.filter((p) => p.plan_day_id === dzien?.id).sort((a, b) => a.position - b.position)

  async function zapisz(akcja: () => Promise<void>) {
    setBlad('')
    setPodsumowanie('')
    setTrwa(true)
    try {
      await akcja()
    } catch (e) {
      setBlad((e as Error).message)
    }
    setTrwa(false)
  }

  function wybierz(nowy: Plan) {
    zapisz(async () => {
      await wybierzPlan(nowy)
      setDzienId(null)
      await pobierz()
      onZmiana()
    })
  }

  function zapisano(wynik: Wynik) {
    setDane((d) => d && { ...d, wyniki: [wynik, ...d.wyniki.filter((w) => w.id !== wynik.id)] })
  }

  function zakoncz() {
    zapisz(async () => {
      const { juzByl } = await zakonczTrening(dzien!)
      const dzis = naTekst(new Date())
      const dzisiejsze = dane!.wyniki.filter(
        (w) => w.date === dzis && pozycje.some((p) => p.exercise_id === w.exercise_id),
      )
      const rekordy = dzisiejsze.filter((w) =>
        czyRekord(w, dane!.wyniki, dane!.cwiczenia.find((c) => c.id === w.exercise_id)!.kind),
      ).length
      setPodsumowanie(
        `${juzByl ? 'Ten trening był już dziś zapisany.' : 'Trening zapisany.'} Zapisane ćwiczenia: ${dzisiejsze.length} z ${pozycje.length}. Nowe rekordy: ${rekordy}.`,
      )
      onZmiana()
    })
  }

  return (
    <div className="space-y-4">
      <Karta Ikona={Dumbbell} tytul="Ile dni masz w tym tygodniu na trening?" wyrozniona>
        <div className="flex gap-2">
          {dane.plany.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.active}
              disabled={trwa}
              onClick={() => !p.active && wybierz(p)}
              className={`${pigulka(p.active)} flex-1`}
            >
              {p.days_per_week}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted">{plan ? plan.description : 'Wybierz liczbę dni.'}</p>
      </Karta>

      {blad && (
        <p role="alert" className="text-xs text-minus">
          {blad}
        </p>
      )}

      {dzien && (
        <>
          <div className="flex flex-wrap gap-2">
            {dni.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={d.id === dzien.id}
                onClick={() => (setDzienId(d.id), setPodsumowanie(''))}
                className={pigulka(d.id === dzien.id)}
              >
                {d.name}
                {d.suggested_weekday && <span className="ml-1.5 opacity-70">{d.suggested_weekday}</span>}
              </button>
            ))}
          </div>

          <Karta
            Ikona={Dumbbell}
            tytul={dzien.name}
            akcja={
              <button
                type="button"
                aria-pressed={edycja}
                onClick={() => setEdycja((v) => !v)}
                className="flex cursor-pointer items-center gap-1 rounded-full border border-accent/50 px-3 py-1.5 text-[11px]"
              >
                <Pencil size={12} />
                {edycja ? 'Gotowe' : 'Edytuj plan'}
              </button>
            }
          >
            <p className="text-[11px] text-muted">
              {[dzien.focus, dzien.duration, dzien.place === 'dom' ? 'dom' : 'siłownia'].filter(Boolean).join(' · ')}
            </p>
            <details className="my-3 rounded-2xl bg-shell p-4 text-[11px] text-muted">
              <summary className="cursor-pointer text-[13px] text-ink">Rozgrzewka</summary>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                <li>5–7 min marszu albo rowerka</li>
                <li>krążenia ramion i łopatek</li>
                <li>lekkie przysiady</li>
                <li>
                  przed pierwszym dużym ćwiczeniem 2 serie rozgrzewkowe: bardzo mały ciężar × 12–15, potem większy ×
                  6–8 (nie liczą się do serii roboczych)
                </li>
              </ul>
            </details>

            {edycja ? (
              <EdycjaDnia dzienId={dzien.id} pozycje={pozycje} cwiczenia={dane.cwiczenia} onZmiana={pobierz} />
            ) : (
              <>
                <ul className="space-y-2">
                  {pozycje.map((p) => (
                    <KartaCwiczenia
                      key={p.id}
                      cwiczenie={dane.cwiczenia.find((c) => c.id === p.exercise_id)!}
                      pozycja={p}
                      wyniki={dane.wyniki.filter((w) => w.exercise_id === p.exercise_id)}
                      onZapisano={zapisano}
                    />
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={trwa || pozycje.length === 0}
                  onClick={zakoncz}
                  className="mt-4 w-full cursor-pointer rounded-full bg-linear-to-r from-accent to-accent-2 py-3 text-sm font-semibold disabled:opacity-50"
                >
                  Zakończ trening
                </button>
                {podsumowanie && (
                  <p role="status" className="mt-2 text-xs text-plus">
                    {podsumowanie}
                  </p>
                )}
              </>
            )}
          </Karta>
        </>
      )}
    </div>
  )
}
