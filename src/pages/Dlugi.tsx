import { motion } from 'framer-motion'
import { CalendarDays, Check, Landmark, TrendingDown, Trophy } from 'lucide-react'
import Szkielet from '../components/motion/Szkielet'
import { EASE } from '../components/motion/ustawienia'
import { useCallback, useEffect, useState } from 'react'
import PasekPostepu from '../components/PasekPostepu'
import Karta from '../components/pulpit/Karta'
import { Liczba } from '../components/Wartosc'
import CountUp from '../components/motion/CountUp'
import DeszczMonet, { KLUCZ_ZERO } from '../components/three-d/DeszczMonet'
import SlupkiMonet from '../components/three-d/SlupkiMonet'
import { czytaj, zapisz } from '../lib/ustawienia'
import WykresDlugu from '../components/WykresDlugu'
import { krotkaData, naTekst, opisDni } from '../lib/date'
import { cofnijRate, oplacRate, pobierzDlugi, type Rata } from '../lib/debts'
import { odblokuj } from '../lib/odblokuj'

type Dane = Awaited<ReturnType<typeof pobierzDlugi>>

export default function Dlugi() {
  const [dane, setDane] = useState<Dane | null>(null)
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)
  const [deszcz, setDeszcz] = useState('')
  const zamknijDeszcz = useCallback(() => setDeszcz(''), [])

  // zero długów: deszcz monet tylko raz, potem z Odznak
  useEffect(() => {
    if (!dane?.raty.length || dane.raty.some((r) => !r.paid) || czytaj(KLUCZ_ZERO)) return
    const dzien = naTekst(new Date())
    zapisz(KLUCZ_ZERO, dzien)
    setDeszcz(dzien)
  }, [dane])

  const pobierz = useCallback(() => {
    setBlad('')
    pobierzDlugi()
      .then(setDane)
      .catch((e: Error) => setBlad(e.message))
  }, [])

  useEffect(pobierz, [pobierz])

  const wierzyciel = (id: string) => dane?.dlugi.find((d) => d.id === id)?.creditor ?? 'Dług'

  async function przelacz(r: Rata) {
    const opis = `${wierzyciel(r.debt_id)}, ${r.amount} zł`
    if (r.paid && !window.confirm(`Cofnąć spłatę (${opis})? Dług wzrośnie, a wpis zniknie.`)) return
    setBlad('')
    setTrwa(true)
    try {
      let nowa: Rata
      const dni = { ...dane!.dniWplat }
      if (r.paid) {
        nowa = await cofnijRate(r)
        delete dni[r.id]
      } else {
        const wynik = await oplacRate(r, wierzyciel(r.debt_id))
        nowa = wynik.rata
        dni[r.id] = wynik.dzien
        if (dane!.raty.every((x) => x.debt_id !== r.debt_id || x.id === r.id || x.paid)) {
          odblokuj({ tytul: wierzyciel(r.debt_id), opis: 'Dług spłacony w całości.' })
        }
      }
      setDane((d) => ({ ...d!, dniWplat: dni, raty: d!.raty.map((x) => (x.id === nowa.id ? nowa : x)) }))
    } catch (e) {
      setBlad((e as Error).message)
    }
    setTrwa(false)
  }

  const dzis = naTekst(new Date())

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Długi</h1>

      {blad && (
        <p role="alert" className="mb-3 text-xs text-minus">
          {blad}{' '}
          <button type="button" onClick={pobierz} className="cursor-pointer text-ink underline">
            Odśwież
          </button>
        </p>
      )}
      {dane === null && !blad && <Szkielet />}
      {dane && dane.dlugi.length === 0 && (
        <p className="text-xs text-muted">
          Tabele z długami są jeszcze puste. Dodaj wierzycieli i raty w Supabase (debts i
          debt_payments), a pojawią się tutaj.
        </p>
      )}

      {dane && dane.dlugi.length > 0 && (
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="min-w-0 space-y-4 lg:col-span-2">
            <Karta Ikona={TrendingDown} tytul="Saldo długu" wyrozniona>
              <WykresDlugu {...dane} />
            </Karta>

            <Karta Ikona={CalendarDays} tytul="Harmonogram">
              {dane.raty.length === 0 && <p className="text-xs text-muted">Nie ma jeszcze rat.</p>}
              <ul className="space-y-1.5">
                {dane.raty.map((r) => {
                  const zalegla = !r.paid && r.due_date < dzis
                  return (
                    <li
                      key={r.id}
                      className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                        zalegla ? 'border-minus/40 bg-minus/10' : 'border-transparent bg-shell'
                      } ${r.paid ? 'opacity-50' : ''}`}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={r.paid}
                        aria-label={`Rata ${wierzyciel(r.debt_id)} ${krotkaData(r.due_date)}`}
                        disabled={trwa}
                        onClick={() => przelacz(r)}
                        className={`flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md border ${
                          r.paid ? 'border-accent bg-accent' : 'border-white/25'
                        }`}
                      >
                        {r.paid && <Check size={13} />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className={`truncate text-[13px] ${r.paid ? 'line-through' : ''}`}>
                          {wierzyciel(r.debt_id)}
                        </p>
                        {r.note && <p className="text-[11px] break-words">{r.note}</p>}
                        <p className={`text-[11px] ${zalegla ? 'text-minus' : 'text-muted'}`}>
                          {krotkaData(r.due_date)}
                          {!r.paid && ` · ${opisDni(r.due_date)}`}
                        </p>
                      </div>
                      <p className={`text-[13px] whitespace-nowrap ${zalegla ? 'text-minus' : ''}`}>
                        <Liczba n={Number(r.amount)} zl /> zł
                      </p>
                    </li>
                  )
                })}
              </ul>
            </Karta>
          </div>

          <Karta Ikona={Landmark} tytul="Wierzyciele" className="lg:order-last">
            <SlupkiMonet
              najwiekszy={Math.max(...dane.dlugi.map((d) => Number(d.total)), 1)}
              slupki={dane.dlugi.map((d) => ({
                id: d.id,
                nazwa: d.creditor,
                zostalo: dane.raty.filter((r) => r.debt_id === d.id && !r.paid).reduce((s, r) => s + Number(r.amount), 0),
              }))}
            />
            <p className="mb-4 text-[11px] text-muted">
              zostało{' '}
              <span className="text-xl font-semibold text-ink">
                <CountUp n={dane.raty.filter((r) => !r.paid).reduce((s, r) => s + Number(r.amount), 0)} zl dlug />
              </span>{' '}
              zł
            </p>
            <ul className="space-y-4">
              {dane.dlugi.map((d) => {
                const zaplacone = dane.raty
                  .filter((r) => r.debt_id === d.id && r.paid)
                  .reduce((s, r) => s + Number(r.amount), 0)
                const raty = dane.raty.filter((r) => r.debt_id === d.id)
                const splacony = raty.length > 0 && raty.every((r) => r.paid)
                return (
                  <li key={d.id}>
                    <p className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="relative min-w-0 truncate">
                        {d.creditor}
                        {splacony && (
                          <motion.span
                            aria-hidden="true"
                            className="absolute inset-x-0 top-1/2 h-px origin-left bg-ink"
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 0.45, ease: EASE }}
                          />
                        )}
                      </span>
                      {splacony && (
                        <span className="flex items-center gap-1 rounded-full bg-plus/15 px-2 py-0.5 text-[10px] text-plus">
                          <Trophy size={11} />
                          Spłacone
                        </span>
                      )}
                    </p>
                    <p className="mb-1 text-[11px] text-muted">
                      spłacone <Liczba n={zaplacone} zl /> z <Liczba n={Number(d.total)} zl /> zł
                    </p>
                    <PasekPostepu wartosc={Number(d.total) > 0 ? Math.min(1, zaplacone / Number(d.total)) : 0} />
                  </li>
                )
              })}
            </ul>
          </Karta>
        </div>
      )}
      {deszcz && <DeszczMonet data={deszcz} onZamknij={zamknijDeszcz} />}
    </>
  )
}
