import { dniDo } from './date'
import { odblokuj } from './odblokuj'
import { zapiszDateZdobycia } from './ustawienia'
import { naTekst } from './date'
import { supabase } from './supabase'

export type Cel = {
  id: string
  nr: number
  title: string
  area: string
  start_value: number
  current_value: number
  target_value: number
  unit: string
  deadline: string | null
  parent_id: string | null
  exercise_id: string | null
  podcele?: Cel[]
}

export type Kamien = {
  id: string
  goal_id: string
  title: string
  due_date: string | null
  done: boolean
}

const POLA_CELU = 'id, nr, title, area, start_value, current_value, target_value, unit, deadline, parent_id, exercise_id'
const POLA_KAMIENIA = 'id, goal_id, title, due_date, done'

/** Zamienia błąd Supabase na komunikat po polsku. */
function sprawdz<T>(wynik: { data: T; error: unknown }, komunikat: string): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(komunikat, wynik.error)
    throw new Error(`${komunikat} Sprawdź internet i spróbuj ponownie.`)
  }
  return wynik.data
}

export async function pobierzCele(): Promise<Cel[]> {
  const wynik = await supabase.from('goals').select(POLA_CELU).order('nr')
  const wszystkieCele: Cel[] = sprawdz(wynik, 'Nie udało się pobrać celów.')
  // na listach są tylko cele główne; podcele siedzą w środku swojego celu
  return wszystkieCele
    .filter((c) => !c.parent_id)
    .map((c) => ({ ...c, podcele: wszystkieCele.filter((p) => p.parent_id === c.id) }))
}

/** Cele razem z podcelami, np. do szukania po id. */
export const wszystkie = (cele: Cel[]) => cele.flatMap((c) => [c, ...(c.podcele ?? [])])

/** Wstawia zapisany cel albo podcel na listę (baza nie zwraca podcelów, więc je zostawiamy). */
export const podmienCel = (lista: Cel[], nowy: Cel): Cel[] =>
  lista.map((c) =>
    c.id === nowy.id
      ? { ...nowy, podcele: c.podcele }
      : { ...c, podcele: c.podcele?.map((p) => (p.id === nowy.id ? nowy : p)) },
  )

/** goal_id → tytuł najbliższego nieodhaczonego kamienia. */
export async function pobierzNastepne(goalIds: string[]): Promise<Record<string, string>> {
  if (goalIds.length === 0) return {}
  const wynik = await supabase
    .from('milestones')
    .select(POLA_KAMIENIA)
    .in('goal_id', goalIds)
    .eq('done', false)
    .order('due_date', { nullsFirst: false })
  const kamienie: Kamien[] = sprawdz(wynik, 'Nie udało się pobrać kamieni milowych.')
  const pierwsze: Record<string, string> = {}
  for (const k of kamienie) pierwsze[k.goal_id] ??= k.title
  return pierwsze
}

export async function zapiszWartosc(id: string, current_value: number): Promise<Cel> {
  // stan sprzed zapisu, żeby świętować tylko moment dojścia do 100%
  const { data: przed } = await supabase.from('goals').select(POLA_CELU).eq('id', id).single()
  const wynik = await supabase
    .from('goals')
    .update({ current_value })
    .eq('id', id)
    .select(POLA_CELU)
    .single()
  const cel: Cel = sprawdz(wynik, 'Nie udało się zapisać wartości.')
  if (przed && postep(przed) < 1 && postep(cel) >= 1) {
    const dni = cel.deadline ? dniDo(cel.deadline) : 0
    zapiszDateZdobycia(cel.id, naTekst(new Date()))
    odblokuj({
      nr: cel.nr,
      tytul: cel.title,
      opis: dni > 0 ? `Cel osiągnięty. Przed terminem o ${dni} ${dni === 1 ? 'dzień' : 'dni'}.` : 'Cel osiągnięty.',
      duza: true,
    })
  }
  return cel
}

export async function pobierzKamienie(goalId: string): Promise<Kamien[]> {
  const wynik = await supabase
    .from('milestones')
    .select(POLA_KAMIENIA)
    .eq('goal_id', goalId)
    .order('due_date', { nullsFirst: false })
    .order('title')
  return sprawdz(wynik, 'Nie udało się pobrać kamieni milowych.')
}

export async function dodajKamien(
  goal_id: string,
  title: string,
  due_date: string | null,
): Promise<Kamien> {
  const wynik = await supabase
    .from('milestones')
    .insert({ goal_id, title, due_date })
    .select(POLA_KAMIENIA)
    .single()
  return sprawdz(wynik, 'Nie udało się dodać kamienia milowego.')
}

export async function odhaczKamien(id: string, done: boolean): Promise<Kamien> {
  const wynik = await supabase
    .from('milestones')
    .update({ done })
    .eq('id', id)
    .select(POLA_KAMIENIA)
    .single()
  const kamien: Kamien = sprawdz(wynik, 'Nie udało się zapisać kamienia milowego.')
  // data do rewersu medalu
  zapiszDateZdobycia(id, done ? naTekst(new Date()) : '')
  return kamien
}

export async function pobierzWszystkieKamienie(): Promise<Kamien[]> {
  const wynik = await supabase.from('milestones').select(POLA_KAMIENIA).order('due_date', { nullsFirst: false })
  return sprawdz(wynik, 'Nie udało się pobrać odznak.')
}

export async function usunKamien(id: string): Promise<void> {
  const wynik = await supabase.from('milestones').delete().eq('id', id).select('id').single()
  sprawdz(wynik, 'Nie udało się usunąć kamienia milowego.')
}

/** Zmienia current_value celu o `zmiana`, licząc od świeżej wartości z bazy. */
export async function zmienCel(goalId: string, zmiana: number): Promise<Cel> {
  const wynik = await supabase.from('goals').select('current_value').eq('id', goalId).single()
  const { current_value } = sprawdz(wynik, 'Nie udało się pobrać celu.')
  // zaokrąglenie, żeby 0.1 + 0.2 nie zapisało się jako 0.30000000000000004
  return zapiszWartosc(goalId, Math.round((Number(current_value) + zmiana) * 100) / 100)
}

/** Postęp 0–1. Cel z podcelami: średnia z własnego postępu i postępu podcelów. */
export function postep(c: Cel): number {
  const czesci = [postepWlasny(c), ...(c.podcele ?? []).map(postep)]
  return czesci.reduce((s, p) => s + p, 0) / czesci.length
}

/** Ten sam wzór działa dla celów liczonych w górę i w dół (długi). */
export function postepWlasny(c: Cel) {
  const droga = c.start_value - c.target_value
  if (droga === 0) return c.current_value === c.target_value ? 1 : 0
  return Math.min(1, Math.max(0, (c.start_value - c.current_value) / droga))
}

export async function idCelu(nr: number): Promise<string> {
  const wynik = await supabase.from('goals').select('id').eq('nr', nr).single()
  return sprawdz(wynik, `Nie udało się znaleźć celu nr ${nr}.`).id
}
