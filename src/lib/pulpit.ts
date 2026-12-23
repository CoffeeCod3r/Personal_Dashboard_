import { naTekst } from './date'
import type { Kamien } from './goals'
import { supabase } from './supabase'

export type TypWpisu = 'wyplata' | 'dorobek' | 'wydatek' | 'splata'

export type Wpis = {
  id: string
  date: string
  type: TypWpisu
  source: string | null
  amount: number
}

export type Notatka = {
  id: string
  agent: string
  content: string
  link: string | null
  created_at: string
}

export type DanePulpitu = {
  notatki: Notatka[]
  naTydzien: number
  wpisy: Wpis[] // od początku miesiąca sprzed dwóch
  ostatnie: Wpis[]
  kamienie: Kamien[] // niezrobione, od najbliższego
  treningi: string[] // daty
  randki: string[] // daty odbytych
}

const POLA_WPISU = 'id, date, type, source, amount'

function sprawdz<T>(wynik: { data: T; error: unknown }): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(wynik.error)
    throw new Error('Nie udało się pobrać danych pulpitu. Sprawdź internet i spróbuj ponownie.')
  }
  return wynik.data
}

/** Pierwszy dzień miesiąca przesuniętego o `ile` względem bieżącego. */
export function miesiac(ile: number) {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth() + ile, 1)
}

export async function pobierzPulpit(): Promise<DanePulpitu> {
  // trzy miesiące: poprzedni też potrzebuje porównania z wcześniejszym
  const od = naTekst(miesiac(-2))
  const [wpisy, ostatnie, kamienie, treningi, randki, notatki, plan] = await Promise.all([
    supabase.from('money_entries').select(POLA_WPISU).gte('date', od),
    supabase.from('money_entries').select(POLA_WPISU).order('date', { ascending: false }).limit(5),
    supabase
      .from('milestones')
      .select('id, goal_id, title, due_date, done')
      .eq('done', false)
      .order('due_date', { nullsFirst: false })
      .order('title'),
    supabase.from('workouts').select('date').gte('date', od),
    supabase.from('dates').select('date').eq('done', true).gte('date', od),
    supabase
      .from('agent_notes')
      .select('id, agent, content, link, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase.from('workout_plans').select('days_per_week').eq('active', true).limit(1),
  ])
  return {
    wpisy: sprawdz(wpisy),
    notatki: sprawdz(notatki),
    naTydzien: (plan.data?.[0]?.days_per_week as number | undefined) ?? 2,
    ostatnie: sprawdz(ostatnie),
    kamienie: sprawdz(kamienie),
    treningi: sprawdz(treningi).map((t) => t.date),
    randki: sprawdz(randki).map((r) => r.date),
  }
}

/** Dni (lokalne), w których odhaczono zadania – po jednym wpisie na odhaczenie. */
export async function pobierzDniZadan(): Promise<string[]> {
  const wynik = await supabase
    .from('task_completions')
    .select('done_at')
    .gte('done_at', miesiac(-1).toISOString())
  return sprawdz(wynik).map((o) => naTekst(new Date(o.done_at)))
}

/** Sumy kwot wybranych typów dla kolejnych dni miesiąca. */
export function sumyDzienne(wpisy: Wpis[], pierwszy: Date, typy: TypWpisu[]) {
  const dni = new Date(pierwszy.getFullYear(), pierwszy.getMonth() + 1, 0).getDate()
  const sumy = Array<number>(dni).fill(0)
  const prefiks = naTekst(pierwszy).slice(0, 7)
  for (const w of wpisy) {
    if (w.date.startsWith(prefiks) && typy.includes(w.type)) {
      sumy[Number(w.date.slice(8)) - 1] += Number(w.amount)
    }
  }
  return sumy
}

export const suma = (liczby: number[]) => liczby.reduce((a, b) => a + b, 0)

/** Zmiana w procentach; null, gdy nie ma z czym porównać. */
export function zmianaProcent(teraz: number, wczesniej: number) {
  if (wczesniej === 0) return null
  return Math.round(((teraz - wczesniej) / wczesniej) * 100)
}
