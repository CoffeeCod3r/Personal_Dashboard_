import { naTekst } from './date'
import { idCelu, zapiszWartosc } from './goals'
import { supabase } from './supabase'

export type Rodzaj = 'silownia' | 'kalistenika'
export type Trening = { id: string; date: string; kind: Rodzaj }
export type Waga = { id: string; date: string; kg: number }

export const nazwyTreningow: Record<Rodzaj, string> = {
  silownia: 'Siłownia',
  kalistenika: 'Kalistenika',
}

function sprawdz<T>(wynik: { data: T; error: unknown }, komunikat: string): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(komunikat, wynik.error)
    throw new Error(`${komunikat} Sprawdź internet i spróbuj ponownie.`)
  }
  return wynik.data
}

export async function pobierzZdrowie() {
  const [treningi, wagi, plan] = await Promise.all([
    supabase.from('workouts').select('id, date, kind').order('date', { ascending: false }).limit(20),
    supabase.from('body_weight').select('id, date, kg').order('date'),
    supabase.from('workout_plans').select('days_per_week').eq('active', true).limit(1),
  ])
  return {
    // bez planu (albo przy błędzie) zostaje dawne 2 razy w tygodniu
    naTydzien: (plan.data?.[0]?.days_per_week as number | undefined) ?? 2,
    treningi: sprawdz(treningi, 'Nie udało się pobrać treningów.') as Trening[],
    wagi: sprawdz(wagi, 'Nie udało się pobrać wagi.') as Waga[],
  }
}

export async function dodajTrening(kind: Rodzaj): Promise<Trening> {
  const wynik = await supabase
    .from('workouts')
    .insert({ date: naTekst(new Date()), kind })
    .select('id, date, kind')
    .single()
  return sprawdz(wynik, 'Nie udało się zapisać treningu.')
}

export async function usunTrening(id: string): Promise<void> {
  const wynik = await supabase.from('workouts').delete().eq('id', id).select('id').single()
  sprawdz(wynik, 'Nie udało się usunąć treningu.')
}

/** Cel nr 7 dostaje wagę z najpóźniejszej daty (albo startową, gdy nie ma wpisów). */
async function przepiszWageDoCelu() {
  const id = await idCelu(7)
  const ostatnia = await supabase
    .from('body_weight')
    .select('kg')
    .order('date', { ascending: false })
    .limit(1)
  const [wpis] = sprawdz(ostatnia, 'Nie udało się pobrać wagi.')
  if (wpis) return zapiszWartosc(id, Number(wpis.kg))
  const cel = await supabase.from('goals').select('start_value').eq('id', id).single()
  return zapiszWartosc(id, Number(sprawdz(cel, 'Nie udało się pobrać celu.').start_value))
}

/** Jeden wpis na dzień: ponowny zapis z tą samą datą poprawia wagę. */
export async function zapiszWage(date: string, kg: number, istniejacy?: Waga): Promise<Waga> {
  const zapytanie = istniejacy
    ? supabase.from('body_weight').update({ kg }).eq('id', istniejacy.id)
    : supabase.from('body_weight').insert({ date, kg })
  const wpis: Waga = sprawdz(
    await zapytanie.select('id, date, kg').single(),
    'Nie udało się zapisać wagi.',
  )
  await przepiszWageDoCelu()
  return wpis
}

export async function usunWage(id: string): Promise<void> {
  const wynik = await supabase.from('body_weight').delete().eq('id', id).select('id').single()
  sprawdz(wynik, 'Nie udało się usunąć wpisu wagi.')
  await przepiszWageDoCelu()
}
