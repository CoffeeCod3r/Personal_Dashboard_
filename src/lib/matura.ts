import { odhaczKamien, pobierzKamienie } from './goals'
import { odblokuj } from './odblokuj'
import { supabase } from './supabase'

/* Materiały (każdy cel) oraz plan nauki i próbne arkusze (matura). */

export const rodzaje = {
  film: 'Filmy',
  podcast: 'Podcasty',
  artykul: 'Artykuły',
  arkusze: 'Arkusze',
  kurs: 'Kursy',
  strona: 'Strony',
} as const
export type Rodzaj = keyof typeof rodzaje

export type Material = {
  id: string
  goal_id: string
  subject: string | null
  kind: Rodzaj
  title: string
  url: string
  note: string | null
  favorite: boolean
  done: boolean
}

export type Poziom = 'podstawa' | 'rozszerzenie'
export type Temat = {
  id: string
  goal_id: string
  subject: string
  level: Poziom
  month: string
  topic: string
  position: number
  done: boolean
}

export type Arkusz = {
  id: string
  date: string
  subject: string
  level: Poziom
  points: number
  max_points: number
  source: string | null
  note: string | null
}

export const MIESIACE = [
  { id: '2027-01-01', nazwa: 'Styczeń' },
  { id: '2027-02-01', nazwa: 'Luty' },
  { id: '2027-03-01', nazwa: 'Marzec' },
  { id: '2027-04-01', nazwa: 'Kwiecień' },
]

export const PROG_ZDANIA = 30

export const procent = (a: Arkusz) => Math.round((Number(a.points) / Number(a.max_points)) * 1000) / 10

/** YouTube → film, Spotify i adresy z „podcast” → podcast; inaczej nie zgadujemy. */
export function rodzajZLinku(url: string): Rodzaj | null {
  if (/spotify\.com|podcast/i.test(url)) return 'podcast'
  if (/youtube\.com|youtu\.be/i.test(url)) return 'film'
  return null
}

/** Tylko adresy http(s) – żadnych „javascript:”. Zwraca null dla złego linku. */
export function poprawnyLink(tekst: string): string | null {
  const t = tekst.trim()
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`)
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.') ? u.href : null
  } catch {
    return null
  }
}

function sprawdz<T>(wynik: { data: T; error: { code?: string } | null }, komunikat: string): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(komunikat, wynik.error)
    throw new Error(
      wynik.error?.code === 'PGRST205'
        ? 'W bazie brakuje tabel. Uruchom w Supabase plik supabase/matura.sql.'
        : `${komunikat} Sprawdź internet i spróbuj ponownie.`,
    )
  }
  return wynik.data
}

const POLA_MATERIALU = 'id, goal_id, subject, kind, title, url, note, favorite, done'
const POLA_TEMATU = 'id, goal_id, subject, level, month, topic, position, done'
const POLA_ARKUSZA = 'id, date, subject, level, points, max_points, source, note'

export async function pobierzMaterialy(goalId: string): Promise<Material[]> {
  const wynik = await supabase.from('resources').select(POLA_MATERIALU).eq('goal_id', goalId).order('title')
  return sprawdz(wynik, 'Nie udało się pobrać materiałów.') as Material[]
}

export async function dodajMaterial(dane: Omit<Material, 'id' | 'favorite' | 'done'>): Promise<Material> {
  const wynik = await supabase.from('resources').insert(dane).select(POLA_MATERIALU).single()
  return sprawdz(wynik, 'Nie udało się dodać materiału.') as Material
}

export async function zmienMaterial(id: string, zmiany: Partial<Material>): Promise<Material> {
  const wynik = await supabase.from('resources').update(zmiany).eq('id', id).select(POLA_MATERIALU).single()
  return sprawdz(wynik, 'Nie udało się zapisać materiału.') as Material
}

export async function usunMaterial(id: string): Promise<void> {
  sprawdz(await supabase.from('resources').delete().eq('id', id).select('id').single(), 'Nie udało się usunąć.')
}

export async function pobierzTematy(goalId: string): Promise<Temat[]> {
  const wynik = await supabase
    .from('study_plan')
    .select(POLA_TEMATU)
    .eq('goal_id', goalId)
    .order('month')
    .order('position')
  return sprawdz(wynik, 'Nie udało się pobrać planu nauki.') as Temat[]
}

/** Bez `id` dodaje temat, z `id` poprawia (także przenosi na inny miesiąc). */
export async function zapiszTemat(dane: Partial<Temat>, id?: string): Promise<Temat> {
  const zapytanie = id
    ? supabase.from('study_plan').update(dane).eq('id', id)
    : supabase.from('study_plan').insert(dane)
  return sprawdz(await zapytanie.select(POLA_TEMATU).single(), 'Nie udało się zapisać tematu.') as Temat
}

export async function usunTemat(id: string): Promise<void> {
  sprawdz(await supabase.from('study_plan').delete().eq('id', id).select('id').single(), 'Nie udało się usunąć.')
}

export async function pobierzArkusze(): Promise<Arkusz[]> {
  const wynik = await supabase.from('mock_exams').select(POLA_ARKUSZA).order('date')
  return sprawdz(wynik, 'Nie udało się pobrać arkuszy.') as Arkusz[]
}

export async function dodajArkusz(dane: Omit<Arkusz, 'id'>): Promise<Arkusz> {
  const wynik = await supabase.from('mock_exams').insert(dane).select(POLA_ARKUSZA).single()
  return sprawdz(wynik, 'Nie udało się zapisać arkusza.') as Arkusz
}

export async function usunArkusz(id: string): Promise<void> {
  sprawdz(await supabase.from('mock_exams').delete().eq('id', id).select('id').single(), 'Nie udało się usunąć.')
}

/** 8 arkuszy z polskiego powyżej 40% odhacza kamień milowy celu. */
export async function sprawdzKamienPolskiego(goalId: string, arkusze: Arkusz[]) {
  const dobre = arkusze.filter((a) => a.subject.trim().toLowerCase() === 'polski' && procent(a) > 40)
  if (dobre.length < 8) return
  const kamien = (await pobierzKamienie(goalId)).find((k) =>
    k.title.startsWith('8 próbnych arkuszy z polskiego'),
  )
  if (!kamien || kamien.done) return
  await odhaczKamien(kamien.id, true)
  odblokuj({ tytul: kamien.title })
}
