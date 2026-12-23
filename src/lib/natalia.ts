import { naTekst } from './date'
import { idCelu, zmienCel } from './goals'
import { supabase } from './supabase'

export type Randka = {
  id: string
  date: string
  idea: string
  cost: number | null
  is_trip: boolean
  done: boolean
}

const POLA = 'id, date, idea, cost, is_trip, done'

function sprawdz<T>(wynik: { data: T; error: unknown }, komunikat: string): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(komunikat, wynik.error)
    throw new Error(`${komunikat} Sprawdź internet i spróbuj ponownie.`)
  }
  return wynik.data
}

export async function pobierzRandki(): Promise<Randka[]> {
  const wynik = await supabase.from('dates').select(POLA).order('date')
  return sprawdz(wynik, 'Nie udało się pobrać randek.')
}

export async function dodajRandke(dane: Omit<Randka, 'id' | 'done'>): Promise<Randka> {
  const wynik = await supabase.from('dates').insert(dane).select(POLA).single()
  return sprawdz(wynik, 'Nie udało się zapisać pomysłu.')
}

/** Odhaczenie randki daje +1 w celu nr 8, cofnięcie −1. Wyjazdy się nie liczą. */
export async function przelaczRandke(r: Randka): Promise<Randka> {
  const done = !r.done
  const dzis = naTekst(new Date())
  // odhaczona przed terminem = odbyła się dzisiaj
  const date = done && r.date > dzis ? dzis : r.date
  const goalId = r.is_trip ? null : await idCelu(8)
  const wynik = await supabase
    .from('dates')
    .update({ done, date })
    .eq('id', r.id)
    .eq('done', r.done) // chroni przed podwójnym policzeniem
    .select(POLA)
    .single()
  const nowa: Randka = sprawdz(wynik, 'Nie udało się zapisać. Odśwież stronę.')
  if (goalId) {
    try {
      await zmienCel(goalId, done ? 1 : -1)
    } catch (e) {
      await supabase.from('dates').update({ done: r.done, date: r.date }).eq('id', r.id)
      throw e
    }
  }
  return nowa
}

export async function usunRandke(r: Randka): Promise<void> {
  const goalId = r.done && !r.is_trip ? await idCelu(8) : null
  const wynik = await supabase.from('dates').delete().eq('id', r.id).select('id').single()
  sprawdz(wynik, 'Nie udało się usunąć.')
  if (goalId) await zmienCel(goalId, -1)
}
