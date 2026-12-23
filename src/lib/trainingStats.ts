import { naTekst, poniedzialek } from './date'
import { supabase } from './supabase'
import { czyRekord, moc, pobierzTrening, type DaneTreningu, type Wynik } from './training'

/** Ćwiczenia, z których składa się Indeks siły. */
export const CWICZENIA_INDEKSU = [
  'Przysiad goblet albo hack przysiad',
  'Martwy ciąg rumuński z hantlami',
  'Wyciskanie hantli na ławce płaskiej',
  'Ściąganie drążka do klatki neutralnym chwytem',
]

export async function pobierzStatystyki() {
  const [trening, treningi] = await Promise.all([
    pobierzTrening(),
    supabase.from('workouts').select('date').order('date', { ascending: false }).limit(1000),
  ])
  if (treningi.error || !treningi.data) {
    console.error(treningi.error)
    throw new Error('Nie udało się pobrać treningów. Sprawdź internet i spróbuj ponownie.')
  }
  return { ...trening, treningi: treningi.data.map((t) => t.date as string) }
}

export type DaneStatystyk = Awaited<ReturnType<typeof pobierzStatystyki>>

export const zaDni = (d: Date, dni: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + dni)
const tydzienOd = (data: string) => naTekst(poniedzialek(new Date(`${data}T12:00:00`)))

/** Poniedziałki ostatnich `ile` tygodni, od najstarszego. */
export function tygodnie(ile: number, dzis = new Date()) {
  const pon = poniedzialek(dzis)
  return Array.from({ length: ile }, (_, i) => zaDni(pon, -7 * (ile - 1 - i)))
}

/** Suma najlepszych e1RM (do danego dnia włącznie); null, gdy nie ma żadnego wpisu. */
export function indeksSily(d: DaneTreningu, doDnia: string) {
  let suma = 0
  let jest = false
  for (const c of d.cwiczenia.filter((c) => CWICZENIA_INDEKSU.includes(c.name))) {
    const wyniki = d.wyniki.filter((w) => w.exercise_id === c.id && w.date <= doDnia)
    if (wyniki.length === 0) continue
    jest = true
    suma += Math.max(...wyniki.map((w) => moc(w, c.kind)))
  }
  return jest ? Math.round(suma * 10) / 10 : null
}

const typCwiczenia = (d: DaneTreningu, w: Wynik) => d.cwiczenia.find((c) => c.id === w.exercise_id)?.kind ?? 'weight'

export function rekordyWMiesiacu(d: DaneTreningu, doDnia: string) {
  const miesiac = doDnia.slice(0, 7)
  return d.wyniki.filter(
    (w) => w.date.startsWith(miesiac) && w.date <= doDnia && czyRekord(w, d.wyniki, typCwiczenia(d, w)),
  ).length
}

export const treningiWMiesiacu = (daty: string[], doDnia: string) =>
  daty.filter((t) => t.startsWith(doDnia.slice(0, 7)) && t <= doDnia).length

/** Ile tygodni z rzędu zrobiony plan. Trwający, jeszcze niepełny tydzień serii nie przerywa. */
export function seriaTygodni(daty: string[], naTydzien: number, doDnia: string) {
  const liczby = new Map<string, number>()
  for (const t of daty.filter((t) => t <= doDnia)) liczby.set(tydzienOd(t), (liczby.get(tydzienOd(t)) ?? 0) + 1)
  const zrobiony = (pon: Date) => (liczby.get(naTekst(pon)) ?? 0) >= naTydzien
  let pon = poniedzialek(new Date(`${doDnia}T12:00:00`))
  if (!zrobiony(pon)) pon = zaDni(pon, -7)
  let ile = 0
  while (zrobiony(pon)) {
    ile++
    pon = zaDni(pon, -7)
  }
  return ile
}

/** Kilogramy przerzucone w tygodniu: serie z planu × powtórzenia × ciężar. */
export function objetosc(d: DaneTreningu, ile = 12) {
  return tygodnie(ile).map((pon) => {
    const od = naTekst(pon)
    const tydzien = { tydzien: od, silownia: 0, dom: 0 }
    for (const w of d.wyniki) {
      if (tydzienOd(w.date) !== od || w.weight_kg === null || w.weakest_set_reps === null) continue
      const pozycja =
        d.pozycje.find((p) => p.exercise_id === w.exercise_id && p.plan_day_id === w.plan_day_id) ??
        d.pozycje.find((p) => p.exercise_id === w.exercise_id)
      const miejsce = d.dni.find((x) => x.id === w.plan_day_id)?.place ?? 'silownia'
      tydzien[miejsce] += (pozycja?.sets ?? 3) * w.weakest_set_reps * Number(w.weight_kg)
    }
    return tydzien
  })
}

/** Najlepszy wynik każdego ćwiczenia (przy remisie – pierwszy raz, gdy padł). */
export function rekordy(d: DaneTreningu) {
  return d.cwiczenia
    .flatMap((cwiczenie) => {
      const wyniki = d.wyniki.filter((w) => w.exercise_id === cwiczenie.id)
      if (wyniki.length === 0) return []
      const najlepszy = wyniki.reduce((a, w) => {
        const roznica = moc(w, cwiczenie.kind) - moc(a, cwiczenie.kind)
        return roznica > 0 || (roznica === 0 && w.date < a.date) ? w : a
      })
      return [{ cwiczenie, wynik: najlepszy, moc: moc(najlepszy, cwiczenie.kind) }]
    })
    .sort((a, b) => b.wynik.date.localeCompare(a.wynik.date))
}
