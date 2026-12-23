import { naTekst } from './date'
import type { TypWpisu } from './pulpit'
import { supabase } from './supabase'

export type WpisKasy = {
  id: string
  date: string
  type: TypWpisu
  source: string | null
  amount: number
  note: string | null
}

export type NowyWpis = Omit<WpisKasy, 'id'>

export const nazwyTypow: Record<TypWpisu, string> = {
  wyplata: 'Wypłata',
  dorobek: 'Dorobek',
  wydatek: 'Wydatek',
  splata: 'Spłata',
}

export const jestPrzychodem = (t: TypWpisu) => t === 'wyplata' || t === 'dorobek'

const POLA = 'id, date, type, source, amount, note'

function sprawdz<T>(wynik: { data: T; error: unknown }, komunikat: string): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(komunikat, wynik.error)
    throw new Error(`${komunikat} Sprawdź internet i spróbuj ponownie.`)
  }
  return wynik.data
}

/** Wpisy z miesiąca, w którym leży `pierwszy` (od najnowszych). */
export async function pobierzMiesiac(pierwszy: Date): Promise<WpisKasy[]> {
  const nastepny = new Date(pierwszy.getFullYear(), pierwszy.getMonth() + 1, 1)
  const wynik = await supabase
    .from('money_entries')
    .select(POLA)
    .gte('date', naTekst(pierwszy))
    .lt('date', naTekst(nastepny))
    .order('date', { ascending: false })
  return sprawdz(wynik, 'Nie udało się pobrać wpisów.')
}

export async function dodajWpis(dane: NowyWpis): Promise<WpisKasy> {
  const wynik = await supabase.from('money_entries').insert(dane).select(POLA).single()
  return sprawdz(wynik, 'Nie udało się zapisać wpisu.')
}

export async function usunWpis(id: string): Promise<void> {
  const wynik = await supabase.from('money_entries').delete().eq('id', id).select('id').single()
  sprawdz(wynik, 'Nie udało się usunąć wpisu.')
}
