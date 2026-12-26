import { useEffect, useState } from 'react'
import { naTekst } from './date'
import type { Temat } from './matura'
import { odblokuj } from './odblokuj'
import { supabase } from './supabase'

/* Tematy maturalne: każdy jest też jednorazowym zadaniem (tasks.study_plan_id). */

export const POLA_TEMATU = 'id, goal_id, subject, level, month, topic, position, done, section, planned_date'

/** Zmieniły się tematy (np. odhaczenie). */
export const TEMATY = 'tematy-zmiana'
/** Zmiana z planu nauki dotknęła zadań – listy zadań muszą się odświeżyć. */
export const ZADANIA = 'zadania-zmiana'

export const EGZAMINY = [
  'Polski PP',
  'Matematyka PP',
  'Matematyka PR',
  'Angielski PP',
  'Angielski PR',
  'Fizyka PR',
  'Informatyka PR',
]
export const skrotPoziomu = (t: Pick<Temat, 'level'>) => (t.level === 'podstawa' ? 'PP' : 'PR')
export const egzamin = (t: Pick<Temat, 'subject' | 'level'>) => `${t.subject} ${skrotPoziomu(t)}`
export const nrEgzaminu = (nazwa: string) => (EGZAMINY.indexOf(nazwa) + 1 || 99)
export const tytulZadania = (t: Temat) => `Matura · ${egzamin(t)}: ${t.topic}`

function blad(error: unknown, komunikat: string): never {
  console.error(komunikat, error)
  throw new Error(`${komunikat} Sprawdź internet i spróbuj ponownie.`)
}

export async function pobierzWszystkieTematy(): Promise<Temat[]> {
  const { data, error } = await supabase
    .from('study_plan')
    .select(POLA_TEMATU)
    .order('planned_date', { nullsFirst: false })
    .order('position')
  if (error || !data) blad(error, 'Nie udało się pobrać tematów.')
  return data as Temat[]
}

/** Odznaka za domknięty dział, większa za cały egzamin. */
async function sprawdzOdznaki(temat: Temat) {
  const tematy = await pobierzWszystkieTematy()
  const egz = tematy.filter((t) => egzamin(t) === egzamin(temat))
  if (egz.every((t) => t.done)) {
    odblokuj({ nr: 2, duza: true, tytul: egzamin(temat), opis: `Cały egzamin: ${egz.length} tematów` })
  } else if (temat.section && egz.filter((t) => t.section === temat.section).every((t) => t.done)) {
    odblokuj({ nr: 2, tytul: temat.section, opis: egzamin(temat) })
  }
}

/** Sam znacznik w planie nauki (zadanie zmienia ten, kto to wywołuje). */
export async function oznaczTemat(id: string, done: boolean): Promise<Temat> {
  const { data, error } = await supabase.from('study_plan').update({ done }).eq('id', id).select(POLA_TEMATU).single()
  if (error || !data) blad(error, 'Nie udało się zapisać tematu.')
  window.dispatchEvent(new Event(TEMATY))
  // odznaka to dodatek – jej błąd nie cofa odhaczenia
  if (done) sprawdzOdznaki(data as Temat).catch(console.error)
  return data as Temat
}

/** Odhaczenie w planie nauki odhacza też zadanie tematu. */
export async function ustawTemat(id: string, done: boolean) {
  const zadanie = await supabase.from('tasks').select('id, due_date, active_from').eq('study_plan_id', id)
  if (zadanie.error) blad(zadanie.error, 'Nie udało się znaleźć zadania.')
  for (const z of zadanie.data) {
    const usun = await supabase.from('task_completions').delete().eq('task_id', z.id)
    if (usun.error) blad(usun.error, 'Nie udało się zapisać zadania.')
    if (!done) continue
    const dodaj = await supabase
      .from('task_completions')
      .insert({ task_id: z.id, period_start: z.due_date ?? z.active_from })
    if (dodaj.error) blad(dodaj.error, 'Nie udało się odhaczyć zadania.')
  }
  await oznaczTemat(id, done)
  window.dispatchEvent(new Event(ZADANIA))
}

/** Po dodaniu lub edycji tematu: jego zadanie ma ten sam tytuł i dzień. */
export async function zapiszZadanieTematu(t: Temat) {
  const stare = await supabase.from('tasks').select('id').eq('study_plan_id', t.id)
  if (stare.error) blad(stare.error, 'Nie udało się zapisać zadania tematu.')
  if (!t.planned_date) return
  const dane = { title: tytulZadania(t), due_date: t.planned_date, active_from: t.planned_date, original_due_date: t.planned_date }
  const wynik = stare.data.length
    ? await supabase.from('tasks').update(dane).eq('study_plan_id', t.id)
    : await supabase
        .from('tasks')
        .insert({ ...dane, goal_id: t.goal_id, frequency: 'once', times_per_period: 1, goal_increment: 0, study_plan_id: t.id, light_title: 'Tylko 10 minut: podsumowanie tematu z Claude', light_effort: 1, latest_date: '2027-04-29' })
  if (wynik.error) blad(wynik.error, 'Nie udało się zapisać zadania tematu.')
  // odhaczenie jednorazowego zadania jest przypięte do terminu
  for (const z of stare.data) {
    await supabase.from('task_completions').update({ period_start: t.planned_date }).eq('task_id', z.id)
  }
  window.dispatchEvent(new Event(ZADANIA))
}

/** Ile zrobionych względem tego, ile miało być zrobione do dziś włącznie. */
export function tempo(tematy: Temat[]) {
  const dzis = naTekst(new Date())
  const planowane = tematy.filter((t) => t.planned_date && t.planned_date <= dzis).length
  return { planowane, roznica: tematy.filter((t) => t.done).length - planowane }
}

export function promptDoNauki(t: Temat) {
  if (/^(Lektury|Opowiadania|Poezja)/.test(t.section ?? '')) {
    return `Lektura na maturę 2027: ${t.topic}. Daj mi streszczenie najważniejszych wątków, bohaterów, motywów i kontekstów, 3 argumenty do wypracowania, które mogę z niej wziąć, i zrób mi krótki quiz z 5 pytań.`
  }
  const poziom = t.level === 'podstawa' ? 'podstawowy' : 'rozszerzony'
  const dzial = t.section ? ` (dział: ${t.section})` : ''
  return `Uczę się do matury 2027 (${t.subject}, poziom ${poziom}). Temat: ${t.topic}${dzial}. Wytłumacz mi go krok po kroku prostym językiem, pokaż najważniejsze wzory/fakty/przykłady, potem daj 5 zadań w stylu CKE od łatwego do trudnego i sprawdzaj moje odpowiedzi po kolei. Na koniec zrób 3-zdaniowe podsumowanie do powtórki.`
}

/** Wszystkie tematy, odświeżane po każdej zmianie. */
export function useTematy(wlacz = true) {
  const [tematy, setTematy] = useState<Temat[] | null>(null)
  const [blad, setBlad] = useState('')
  useEffect(() => {
    if (!wlacz) return
    const pobierz = () =>
      pobierzWszystkieTematy()
        .then((t) => {
          setTematy(t)
          setBlad('')
        })
        .catch((e: Error) => setBlad(e.message))
    pobierz()
    window.addEventListener(TEMATY, pobierz)
    return () => window.removeEventListener(TEMATY, pobierz)
  }, [wlacz])
  return { tematy, blad }
}
