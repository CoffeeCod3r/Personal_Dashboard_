import { supabase } from './supabase'

export type Status = 'na_pozniej' | 'w_realizacji' | 'zrobione' | 'odrzucone'

export const statusy: { id: Status; nazwa: string }[] = [
  { id: 'na_pozniej', nazwa: 'Na później' },
  { id: 'w_realizacji', nazwa: 'W realizacji' },
  { id: 'zrobione', nazwa: 'Zrobione' },
  { id: 'odrzucone', nazwa: 'Odrzucone' },
]

export const kategorie = ['Projekt', 'Biznes', 'Film na TikToka', 'Randka', 'Inne']

/** Ile pomysłów może być w realizacji, zanim pokażemy ostrzeżenie. */
export const LIMIT_W_REALIZACJI = 2

export type Pomysl = {
  id: string
  text: string
  category: string | null
  status: Status
  goal_id: string | null
  created_at: string
}

const POLA = 'id, text, category, status, goal_id, created_at'

/** Zdarzenie wysyłane po zapisaniu pomysłu z okna, żeby lista się odświeżyła. */
export const ZAPISANO_POMYSL = 'zapisano-pomysl'

function sprawdz<T>(wynik: { data: T; error: unknown }, komunikat: string): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(komunikat, wynik.error)
    throw new Error(`${komunikat} Sprawdź internet i spróbuj ponownie.`)
  }
  return wynik.data
}

export async function pobierzPomysly(): Promise<Pomysl[]> {
  const wynik = await supabase.from('ideas').select(POLA).order('created_at', { ascending: false })
  return sprawdz(wynik, 'Nie udało się pobrać pomysłów.')
}

export async function dodajPomysl(dane: {
  text: string
  category: string | null
  goal_id: string | null
}): Promise<Pomysl> {
  const wynik = await supabase
    .from('ideas')
    .insert({ ...dane, status: 'na_pozniej' })
    .select(POLA)
    .single()
  return sprawdz(wynik, 'Nie udało się zapisać pomysłu.')
}

export async function zmienStatus(id: string, status: Status): Promise<Pomysl> {
  const wynik = await supabase.from('ideas').update({ status }).eq('id', id).select(POLA).single()
  return sprawdz(wynik, 'Nie udało się zmienić statusu.')
}

export async function usunPomysl(id: string): Promise<void> {
  const wynik = await supabase.from('ideas').delete().eq('id', id).select('id').single()
  sprawdz(wynik, 'Nie udało się usunąć pomysłu.')
}
