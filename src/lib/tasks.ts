import { naTekst, pierwszyDzienMiesiaca, poniedzialek } from './date'
import { zmienCel, type Cel } from './goals'
import { supabase } from './supabase'
import { oznaczTemat } from './tematy'

export type Czestotliwosc = 'daily' | 'weekly' | 'monthly' | 'once'
export type Zakladka = 'dzis' | 'tydzien' | 'miesiac'

export type Zadanie = {
  id: string
  goal_id: string | null
  title: string
  frequency: Czestotliwosc
  times_per_period: number
  weekdays_only: boolean
  goal_increment: number
  active_from: string
  active_to: string | null
  due_date: string | null
  active: boolean
  study_plan_id?: string | null // temat z planu nauki
  // bateria energii
  effort?: number
  importance?: 'must' | 'normal' | 'optional'
  movable?: boolean
  light_title?: string | null
  light_effort?: number | null
  original_due_date?: string | null
  latest_date?: string | null
}

export type NoweZadanie = Omit<Zadanie, 'id' | 'active'>

/** Jednorazowe z terminem w przeszłości, jeszcze niezrobione. */
export function czyZalegle(z: Zadanie, odhaczenia: Odhaczenie[], dzis = new Date()) {
  return (
    z.frequency === 'once' &&
    !!z.due_date &&
    z.due_date < naTekst(dzis) &&
    czyAktywne(z, dzis) &&
    postepZadania(z, odhaczenia) < 1
  )
}

export type Odhaczenie = { id: string; task_id: string; period_start: string; done_at: string }

export const nazwyCzestotliwosci: Record<Czestotliwosc, string> = {
  daily: 'codziennie',
  weekly: 'co tydzień',
  monthly: 'co miesiąc',
  once: 'jednorazowo',
}

const POLA =
  'id, goal_id, title, frequency, times_per_period, weekdays_only, goal_increment, active_from, active_to, due_date, active, study_plan_id, effort, importance, movable, light_title, light_effort, original_due_date, latest_date'
const POLA_ODHACZENIA = 'id, task_id, period_start, done_at'

function sprawdz<T>(wynik: { data: T; error: unknown }, komunikat: string): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(komunikat, wynik.error)
    throw new Error(`${komunikat} Sprawdź internet i spróbuj ponownie.`)
  }
  return wynik.data
}

/* ---------- zasady ---------- */

export function poczatekOkresu(z: Zadanie, dzis = new Date()) {
  if (z.frequency === 'daily') return naTekst(dzis)
  if (z.frequency === 'weekly') return naTekst(poniedzialek(dzis))
  if (z.frequency === 'monthly') return naTekst(pierwszyDzienMiesiaca(dzis))
  return z.due_date ?? z.active_from
}

export function czyAktywne(z: Zadanie, dzis = new Date()) {
  const d = naTekst(dzis)
  const weekend = dzis.getDay() === 0 || dzis.getDay() === 6
  return (
    z.active &&
    z.active_from <= d &&
    (!z.active_to || z.active_to >= d) &&
    !(z.weekdays_only && weekend)
  )
}

export function ileZrobione(z: Zadanie, odhaczenia: Odhaczenie[], dzis = new Date()) {
  const okres = poczatekOkresu(z, dzis)
  return odhaczenia.filter((o) => o.task_id === z.id && o.period_start === okres).length
}

export function postepZadania(z: Zadanie, odhaczenia: Odhaczenie[]) {
  return Math.min(1, ileZrobione(z, odhaczenia) / z.times_per_period)
}

/** Czy zadanie należy do zakładki. Jednorazowe trafiają tam według terminu. */
export function wZakladce(
  z: Zadanie,
  zakladka: Zakladka,
  odhaczenia: Odhaczenie[],
  dzis = new Date(),
) {
  if (!czyAktywne(z, dzis)) return false
  if (z.frequency !== 'once') {
    return z.frequency === { dzis: 'daily', tydzien: 'weekly', miesiac: 'monthly' }[zakladka]
  }
  const termin = poczatekOkresu(z, dzis)
  const d = naTekst(dzis)
  if (zakladka === 'dzis') {
    // także zaległe, dopóki nie zostaną zrobione
    return termin === d || (termin < d && postepZadania(z, odhaczenia) < 1)
  }
  if (zakladka === 'tydzien') {
    const od = poniedzialek(dzis)
    const doKiedy = new Date(od.getFullYear(), od.getMonth(), od.getDate() + 6)
    return termin >= naTekst(od) && termin <= naTekst(doKiedy)
  }
  return termin.slice(0, 7) === d.slice(0, 7)
}

/* ---------- baza ---------- */

export async function pobierzZadania(): Promise<Zadanie[]> {
  const wynik = await supabase.from('tasks').select(POLA).order('created_at').order('title')
  return sprawdz(wynik, 'Nie udało się pobrać zadań.')
}

/** Tylko odhaczenia z okresów, które mogą być teraz potrzebne. */
export async function pobierzOdhaczenia(zadania: Zadanie[]): Promise<Odhaczenie[]> {
  const dzis = new Date()
  const od = [
    naTekst(poniedzialek(dzis)),
    naTekst(pierwszyDzienMiesiaca(dzis)),
    ...zadania.filter((z) => z.frequency === 'once').map((z) => poczatekOkresu(z)),
  ].sort()[0]
  // Supabase oddaje najwyżej 1000 wierszy naraz, a odhaczeń przybywa
  const wszystkie: Odhaczenie[] = []
  for (let start = 0; ; start += 1000) {
    const wynik = await supabase
      .from('task_completions')
      .select(POLA_ODHACZENIA)
      .gte('period_start', od)
      .order('done_at')
      .order('id')
      .range(start, start + 999)
    const strona: Odhaczenie[] = sprawdz(wynik, 'Nie udało się pobrać postępu zadań.')
    wszystkie.push(...strona)
    if (strona.length < 1000) return wszystkie
  }
}

export async function odhacz(z: Zadanie): Promise<{ odhaczenie: Odhaczenie; cel?: Cel }> {
  const wynik = await supabase
    .from('task_completions')
    .insert({ task_id: z.id, period_start: poczatekOkresu(z) })
    .select(POLA_ODHACZENIA)
    .single()
  const odhaczenie: Odhaczenie = sprawdz(wynik, 'Nie udało się odhaczyć zadania.')
  if (z.study_plan_id) {
    try {
      await oznaczTemat(z.study_plan_id, true)
    } catch (e) {
      await supabase.from('task_completions').delete().eq('id', odhaczenie.id)
      throw e
    }
  }
  if (!z.goal_id || z.goal_increment <= 0) return { odhaczenie }
  try {
    return { odhaczenie, cel: await zmienCel(z.goal_id, z.goal_increment) }
  } catch (e) {
    // cel się nie zapisał, więc wycofujemy też odhaczenie
    await supabase.from('task_completions').delete().eq('id', odhaczenie.id)
    throw e
  }
}

export async function cofnij(z: Zadanie): Promise<{ usunieteId: string; cel?: Cel }> {
  const ostatnie = await supabase
    .from('task_completions')
    .select(POLA_ODHACZENIA)
    .eq('task_id', z.id)
    .eq('period_start', poczatekOkresu(z))
    .order('done_at', { ascending: false })
    .limit(1)
    .single()
  const o: Odhaczenie = sprawdz(ostatnie, 'Nie udało się znaleźć odhaczenia.')
  const usuniete = await supabase.from('task_completions').delete().eq('id', o.id).select('id').single()
  sprawdz(usuniete, 'Nie udało się cofnąć odhaczenia.')
  if (z.study_plan_id) {
    try {
      await oznaczTemat(z.study_plan_id, false)
    } catch (e) {
      await supabase.from('task_completions').insert(o)
      throw e
    }
  }
  if (!z.goal_id || z.goal_increment <= 0) return { usunieteId: o.id }
  try {
    return { usunieteId: o.id, cel: await zmienCel(z.goal_id, -z.goal_increment) }
  } catch (e) {
    await supabase.from('task_completions').insert(o)
    throw e
  }
}

export async function dodajZadanie(dane: NoweZadanie): Promise<Zadanie> {
  const wynik = await supabase.from('tasks').insert(dane).select(POLA).single()
  return sprawdz(wynik, 'Nie udało się dodać zadania.')
}

export async function zmienZadanie(id: string, zmiany: Partial<Zadanie>): Promise<Zadanie> {
  const wynik = await supabase.from('tasks').update(zmiany).eq('id', id).select(POLA).single()
  return sprawdz(wynik, 'Nie udało się zapisać zadania.')
}

export async function usunZadanie(id: string): Promise<void> {
  const wynik = await supabase.from('tasks').delete().eq('id', id).select('id').single()
  sprawdz(wynik, 'Nie udało się usunąć zadania.')
}

/** Krótka etykieta celu na zadaniu. */
export function etykietaCelu(cel: Cel) {
  const nazwy = ['Długi', 'Matura', 'TikTok', 'Bugaccino', 'Joinly', 'Praca IT', 'Zdrowie', 'Natalia']
  return nazwy[cel.nr - 1] ?? cel.area
}
