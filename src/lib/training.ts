import { naTekst } from './date'
import { odhaczKamien, pobierzKamienie, zapiszWartosc } from './goals'
import { odblokuj } from './odblokuj'
import { supabase } from './supabase'
import { ileZrobione, odhacz, pobierzOdhaczenia, pobierzZadania } from './tasks'

export type TypCwiczenia = 'weight' | 'reps' | 'time'
export type Cwiczenie = {
  id: string
  name: string
  muscles: string | null
  equipment: string | null
  kind: TypCwiczenia
  tips: string | null
}
export type Plan = { id: string; name: string; days_per_week: number; description: string | null; active: boolean }
export type DzienPlanu = {
  id: string
  plan_id: string
  day_order: number
  name: string
  suggested_weekday: string | null
  focus: string | null
  duration: string | null
  place: 'silownia' | 'dom'
}
export type Pozycja = {
  id: string
  plan_day_id: string
  exercise_id: string
  position: number
  sets: number
  rep_min: number
  rep_max: number
  rest: string | null
  optional: boolean
}
export type Wynik = {
  id: string
  exercise_id: string
  plan_day_id: string | null
  date: string
  weight_kg: number | null
  weakest_set_reps: number | null
  sets_done: number | null
  total: number | null
  best_hold_sec: number | null
}

export const ZADANIE_TRENING = 'Trening (siłownia albo kalistenika)'

const POLA_CWICZENIA = 'id, name, muscles, equipment, kind, tips'
const POLA_POZYCJI = 'id, plan_day_id, exercise_id, position, sets, rep_min, rep_max, rest, optional'
const POLA_WYNIKU = 'id, exercise_id, plan_day_id, date, weight_kg, weakest_set_reps, sets_done, total, best_hold_sec'

/* ---------- zasady ---------- */

const kg = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 })
export const ileKg = (n: number) => `${kg.format(n)} kg`

const DNI = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota']

/** Dzień planu z sugerowanym dniem tygodnia najbliższym dzisiejszemu (przy remisie – nadchodzący). */
export function najblizszyDzien(dni: DzienPlanu[], dzis = new Date()) {
  const odleglosc = (d: DzienPlanu) => {
    const nr = DNI.indexOf((d.suggested_weekday ?? '').toLowerCase())
    if (nr < 0) return 99
    const naprzod = (nr - dzis.getDay() + 7) % 7
    return naprzod <= 3 ? naprzod : 7 - naprzod + 0.5
  }
  return [...dni].sort((a, b) => odleglosc(a) - odleglosc(b) || a.day_order - b.day_order)[0]
}

export const zakres = (p: Pozycja, typ: TypCwiczenia) =>
  `${p.sets} ${p.sets === 1 ? 'seria' : p.sets < 5 ? 'serie' : 'serii'} × ${p.rep_min}–${p.rep_max} ${typ === 'time' ? 's' : 'powt.'}`

export const jednostka = (typ: TypCwiczenia) => (typ === 'time' ? 'sek' : 'powt.')

/** Norma dla masy ciała i czasu: serie × dolna granica, liczona łącznie. */
export const norma = (p: Pozycja) => p.sets * p.rep_min

export function opisWyniku(w: Wynik, typ: TypCwiczenia) {
  if (typ === 'weight') {
    const ciezar = w.weight_kg === null ? '?' : ileKg(Number(w.weight_kg))
    return w.weakest_set_reps === null ? ciezar : `${ciezar}, najsłabsza seria ${w.weakest_set_reps} powt.`
  }
  const najdluzej = w.best_hold_sec == null ? '' : `, najdłużej ${w.best_hold_sec} s`
  return `${w.sets_done ?? '?'} ser., razem ${w.total ?? '?'} ${jednostka(typ)}${najdluzej}`
}

/** Kiedy ciężar rośnie, to o ile: o 1 kg przy lekkich, inaczej o 2,5 kg. */
const ciezszy = (ciezar: number) => ciezar + (ciezar < 15 ? 1 : 2.5)

/** Krótka odpowiedź na dziś: co dołożyć i w co celować (kg i powtórzenia albo suma). */
export function naDzis(typ: TypCwiczenia, p: Pozycja, ostatni: Wynik | undefined) {
  if (typ !== 'weight') {
    const suma = ostatni?.total
    if (suma == null) return { haslo: 'Pierwszy raz', kg: null, ile: norma(p) }
    if (suma >= p.sets * p.rep_max) return { haslo: 'Trudniejsza wersja albo więcej serii', kg: null, ile: null }
    return typ === 'time'
      ? { haslo: 'Dołóż sekundy', kg: null, ile: suma + 5 }
      : { haslo: 'Dołóż powtórzenia', kg: null, ile: suma + 1 }
  }
  if (ostatni?.weight_kg == null) return { haslo: 'Dobierz ciężar', kg: null, ile: p.rep_min }
  const ciezar = Number(ostatni.weight_kg)
  const reps = ostatni.weakest_set_reps
  if (reps === null) return { haslo: 'Ten sam ciężar', kg: ciezar, ile: p.rep_min }
  if (reps >= p.rep_max) return { haslo: 'Dołóż ciężar', kg: ciezszy(ciezar), ile: p.rep_min }
  if (reps >= p.rep_min) return { haslo: 'Dołóż powtórzenia', kg: ciezar, ile: Math.min(reps + 1, p.rep_max) }
  return { haslo: 'Ten sam ciężar', kg: ciezar, ile: p.rep_min }
}

/** Podwójna progresja: co zrobić dziś na podstawie ostatniego wpisu. */
export function podpowiedz(typ: TypCwiczenia, p: Pozycja, ostatni: Wynik | undefined): string {
  if (!ostatni) {
    return typ === 'weight'
      ? `Pierwszy raz: dobierz ciężar tak, żeby skończyć każdą serię 1–3 powtórzenia przed upadkiem w zakresie ${p.rep_min}–${p.rep_max}.`
      : `Pierwszy raz: celuj w ${norma(p)} ${jednostka(typ)} łącznie i zostaw 1–3 powtórzenia zapasu.`
  }
  if (typ !== 'weight') {
    return (ostatni.total ?? 0) >= p.sets * p.rep_max
      ? 'Czas na trudniejszą wersję albo więcej serii.'
      : 'Dołóż 1–2 powtórzenia (albo 5 s) do łącznej sumy.'
  }
  const reps = ostatni.weakest_set_reps
  if (reps === null || ostatni.weight_kg === null) {
    return 'Wpisz też powtórzenia z najsłabszej serii, a podpowiem kolejny ciężar.'
  }
  const ciezar = Number(ostatni.weight_kg)
  if (reps >= p.rep_max) {
    const nowy = ciezszy(ciezar)
    return `Górna granica zrobiona → dziś ${ileKg(nowy)} i wracasz do ${p.rep_min}.`
  }
  if (reps >= p.rep_min) {
    return `Zostań przy ${ileKg(ciezar)} i dołóż 1–2 powtórzenia, aż dojdziesz do ${p.rep_max} w każdej serii.`
  }
  return `Poniżej zakresu → zostań przy ${ileKg(ciezar)} albo zejdź o 2,5 kg, jeśli technika się sypie.`
}

/** Siła wpisu: e1RM (Epley) dla ciężaru, suma dla masy ciała i czasu. */
export function moc(w: Wynik, typ: TypCwiczenia) {
  if (typ !== 'weight') return w.total ?? 0
  return Number(w.weight_kg ?? 0) * (w.weakest_set_reps === null ? 1 : 1 + w.weakest_set_reps / 30)
}

/** Nowy rekord = lepiej niż cokolwiek wcześniej (pierwszy wpis się nie liczy). */
export function czyRekord(wynik: Wynik, wyniki: Wynik[], typ: TypCwiczenia) {
  const wczesniej = wyniki.filter((w) => w.exercise_id === wynik.exercise_id && w.date < wynik.date)
  return wczesniej.length > 0 && moc(wynik, typ) > Math.max(...wczesniej.map((w) => moc(w, typ)))
}

/* ---------- cele z treningów ---------- */

/** Wartość celu z jednego wpisu: szacowany maks (co 0,5 kg) albo najdłuższe utrzymanie. */
export function wartoscCelu(w: Wynik, typ: TypCwiczenia): number | null {
  if (typ === 'time') return w.best_hold_sec
  if (typ !== 'weight' || w.weight_kg === null || w.weakest_set_reps === null) return null
  return Math.round(moc(w, typ) * 2) / 2
}

/** Próg z nazwy kamienia. Tylko te dwa wzory – np. „Kruk 10 s” dotyczy innego ćwiczenia. */
export function progKamienia(tytul: string, typ: TypCwiczenia): number | null {
  const wzor = typ === 'weight' ? /^Szacowany maks (\d+(?:[.,]\d+)?) kg/ : /(\d+) s bez ściany$/
  const trafienie = tytul.match(wzor)
  return trafienie ? Number(trafienie[1].replace(',', '.')) : null
}

/** Po zapisie wyniku: liczy cele powiązane z ćwiczeniem i odhacza zdobyte kamienie. */
export async function przeliczCele(cwiczenie: Cwiczenie): Promise<void> {
  const blad = 'Wynik zapisany, ale nie udało się przeliczyć celu.'
  const cele = sprawdz(
    await supabase.from('goals').select('id, nr, title, current_value').eq('exercise_id', cwiczenie.id),
    blad,
  )
  if (cele.length === 0) return
  const wyniki = sprawdz(
    await supabase.from('exercise_logs').select(POLA_WYNIKU).eq('exercise_id', cwiczenie.id),
    blad,
  ) as Wynik[]
  const wartosci = wyniki.flatMap((w) => wartoscCelu(w, cwiczenie.kind) ?? [])
  if (wartosci.length === 0) return
  const najlepsza = Math.max(...wartosci)

  for (const cel of cele) {
    if (Number(cel.current_value) !== najlepsza) await zapiszWartosc(cel.id, najlepsza)
    for (const k of await pobierzKamienie(cel.id)) {
      const prog = progKamienia(k.title, cwiczenie.kind)
      if (k.done || prog === null || najlepsza < prog) continue
      await odhaczKamien(k.id, true)
      odblokuj({ nr: cel.nr, tytul: k.title, opis: cel.title })
    }
  }
}

/** Wartości celu w kolejnych dniach, od najstarszej. */
export async function pobierzHistorieCelu(exerciseId: string) {
  const blad = 'Nie udało się pobrać wyników.'
  const { kind } = sprawdz(await supabase.from('exercises').select('kind').eq('id', exerciseId).single(), blad) as {
    kind: TypCwiczenia
  }
  const wyniki = sprawdz(
    await supabase.from('exercise_logs').select(POLA_WYNIKU).eq('exercise_id', exerciseId).order('date'),
    blad,
  ) as Wynik[]
  return {
    jedn: kind === 'time' ? 's' : 'kg',
    punkty: wyniki.flatMap((w) => {
      const v = wartoscCelu(w, kind)
      return v === null ? [] : [{ data: w.date, v }]
    }),
  }
}

/* ---------- baza ---------- */

function sprawdz<T>(wynik: { data: T; error: unknown }, komunikat: string): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(komunikat, wynik.error)
    throw new Error(`${komunikat} Sprawdź internet i spróbuj ponownie.`)
  }
  return wynik.data
}

export async function pobierzTrening() {
  const [cwiczenia, plany, dni, pozycje, wyniki] = await Promise.all([
    supabase.from('exercises').select(POLA_CWICZENIA).order('name'),
    supabase.from('workout_plans').select('id, name, days_per_week, description, active').order('days_per_week'),
    supabase
      .from('plan_days')
      .select('id, plan_id, day_order, name, suggested_weekday, focus, duration, place')
      .order('day_order'),
    supabase.from('plan_exercises').select(POLA_POZYCJI).order('position'),
    // najnowsze najpierw
    supabase
      .from('exercise_logs')
      .select(POLA_WYNIKU)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1000),
  ])
  const blad = 'Nie udało się pobrać planu treningowego.'
  return {
    cwiczenia: sprawdz(cwiczenia, blad) as Cwiczenie[],
    plany: sprawdz(plany, blad) as Plan[],
    dni: sprawdz(dni, blad) as DzienPlanu[],
    pozycje: sprawdz(pozycje, blad) as Pozycja[],
    wyniki: sprawdz(wyniki, blad) as Wynik[],
  }
}

export type DaneTreningu = Awaited<ReturnType<typeof pobierzTrening>>

/** Włącza wybrany plan i ustawia tyle samo treningów w zadaniu tygodniowym. */
export async function wybierzPlan(plan: Plan): Promise<void> {
  const blad = 'Nie udało się zmienić planu.'
  sprawdz(await supabase.from('workout_plans').update({ active: true }).eq('id', plan.id).select('id'), blad)
  sprawdz(await supabase.from('workout_plans').update({ active: false }).neq('id', plan.id).select('id'), blad)
  sprawdz(
    await supabase
      .from('tasks')
      .update({ times_per_period: plan.days_per_week })
      .eq('title', ZADANIE_TRENING)
      .select('id'),
    'Plan zmieniony, ale nie udało się poprawić zadania tygodniowego.',
  )
}

export type NowyWynik = Omit<Wynik, 'id'>

/** Jeden wpis na ćwiczenie dziennie: ponowny zapis poprawia dzisiejszy. */
export async function zapiszWynik(dane: NowyWynik, dzisiejszy?: Wynik): Promise<Wynik> {
  const zapytanie = dzisiejszy
    ? supabase.from('exercise_logs').update(dane).eq('id', dzisiejszy.id)
    : supabase.from('exercise_logs').insert(dane)
  return sprawdz(await zapytanie.select(POLA_WYNIKU).single(), 'Nie udało się zapisać wyniku.')
}

/** Dodaje trening dnia i odhacza raz zadanie tygodniowe. Drugi raz tego samego dnia nic nie robi. */
export async function zakonczTrening(dzien: DzienPlanu): Promise<{ juzByl: boolean }> {
  const date = naTekst(new Date())
  const byl = sprawdz(
    await supabase.from('workouts').select('id').eq('date', date).eq('plan_day_id', dzien.id),
    'Nie udało się sprawdzić treningów.',
  )
  if (byl.length > 0) return { juzByl: true }
  sprawdz(
    await supabase
      .from('workouts')
      .insert({ date, plan_day_id: dzien.id, kind: dzien.place === 'dom' ? 'kalistenika' : 'silownia' })
      .select('id')
      .single(),
    'Nie udało się zapisać treningu.',
  )
  const zadania = await pobierzZadania()
  const zadanie = zadania.find((z) => z.title === ZADANIE_TRENING && z.active)
  if (zadanie) {
    const odhaczenia = await pobierzOdhaczenia(zadania)
    if (ileZrobione(zadanie, odhaczenia) < zadanie.times_per_period) await odhacz(zadanie)
  }
  return { juzByl: false }
}

/* ---------- edycja planu ---------- */

const BLAD_PLANU = 'Nie udało się zapisać planu.'

export async function dodajCwiczenie(dane: Omit<Cwiczenie, 'id' | 'tips'>): Promise<Cwiczenie> {
  const wynik = await supabase.from('exercises').insert(dane).select(POLA_CWICZENIA).single()
  return sprawdz(wynik, 'Nie udało się dodać ćwiczenia (może taka nazwa już jest).')
}

export async function dodajPozycje(dane: Omit<Pozycja, 'id'>): Promise<Pozycja> {
  const wynik = await supabase.from('plan_exercises').insert(dane).select(POLA_POZYCJI).single()
  return sprawdz(wynik, BLAD_PLANU)
}

export async function zmienPozycje(id: string, zmiany: Partial<Pozycja>): Promise<Pozycja> {
  const wynik = await supabase.from('plan_exercises').update(zmiany).eq('id', id).select(POLA_POZYCJI).single()
  return sprawdz(wynik, BLAD_PLANU)
}

export async function usunPozycje(id: string): Promise<void> {
  const wynik = await supabase.from('plan_exercises').delete().eq('id', id).select('id').single()
  sprawdz(wynik, BLAD_PLANU)
}
