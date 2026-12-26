import { supabase } from './supabase'

export type Pora = 'rano' | 'dzien' | 'wieczor'
export type Nawyk = {
  id: string
  name: string
  kind: 'check' | 'amount'
  target: number
  unit: string | null
  step: number
  icon: string | null
  part_of_day: Pora
  weekdays: number[] // 1 = poniedziałek … 7 = niedziela
  position: number
  active: boolean
}
export type NowyNawyk = Omit<Nawyk, 'id'>
/** Wartości z habit_logs: klucz "idNawyku|RRRR-MM-DD". */
export type Logi = Record<string, number>

export const pory: { id: Pora; nazwa: string }[] = [
  { id: 'rano', nazwa: 'Rano' },
  { id: 'dzien', nazwa: 'W ciągu dnia' },
  { id: 'wieczor', nazwa: 'Wieczorem' },
]
const POLA = 'id, name, kind, target, unit, step, icon, part_of_day, weekdays, position, active'

function sprawdz<T>(wynik: { data: T; error: unknown }, komunikat: string): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(komunikat, wynik.error)
    throw new Error(`${komunikat} Sprawdź internet i spróbuj ponownie.`)
  }
  return wynik.data
}

/* ---------- daty: dzień liczy się według czasu w Warszawie ---------- */

const warszawa = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' })
export const dzisWarszawa = () => warszawa.format(new Date())

export function przesun(data: string, dni: number) {
  const d = new Date(`${data}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dni)
  return d.toISOString().slice(0, 10)
}
const dzienTygodnia = (data: string) => new Date(`${data}T12:00:00Z`).getUTCDay() || 7
export const zaplanowany = (n: Nawyk, data: string) => n.weekdays.includes(dzienTygodnia(data))

/* ---------- zasady ---------- */

export const wartosc = (logi: Logi, n: Nawyk, data: string) => logi[`${n.id}|${data}`] ?? 0
export const zrobiony = (logi: Logi, n: Nawyk, data: string) => wartosc(logi, n, data) >= (n.kind === 'check' ? 1 : n.target)

/** Dni z rzędu (tylko zaplanowane). Niezrobione jeszcze dziś nie przerywa serii. */
export function seria(logi: Logi, n: Nawyk, dzis: string) {
  if (!n.weekdays.length) return 0
  let ile = 0
  for (let i = 0; i < 1000; i++) {
    const data = przesun(dzis, -i)
    if (!zaplanowany(n, data)) continue
    if (zrobiony(logi, n, data)) ile++
    else if (i > 0) break
  }
  return ile
}

export function najdluzszaSeria(logi: Logi, n: Nawyk, dzis: string) {
  const daty = Object.keys(logi)
    .filter((k) => k.startsWith(`${n.id}|`))
    .map((k) => k.split('|')[1])
    .sort()
  let najlepsza = 0
  let biezaca = 0
  for (let data = daty[0]; data && data <= dzis; data = przesun(data, 1)) {
    if (zrobiony(logi, n, data)) najlepsza = Math.max(najlepsza, ++biezaca)
    else if (zaplanowany(n, data)) biezaca = 0
  }
  return najlepsza
}

/* ---------- baza ---------- */

export async function pobierzNawyki(): Promise<{ nawyki: Nawyk[]; logi: Logi }> {
  const nawyki = sprawdz(await supabase.from('habits').select(POLA).order('position'), 'Nie udało się pobrać nawyków.')
  const logi: Logi = {}
  // Supabase oddaje najwyżej 1000 wierszy naraz
  for (let od = 0; ; od += 1000) {
    const strona = sprawdz(
      await supabase
        .from('habit_logs')
        .select('habit_id, date, value')
        .order('date', { ascending: false })
        .order('habit_id')
        .range(od, od + 999),
      'Nie udało się pobrać historii nawyków.',
    )
    for (const w of strona) logi[`${w.habit_id}|${w.date}`] = Number(w.value)
    if (strona.length < 1000) break
  }
  return {
    nawyki: (nawyki as Nawyk[]).map((n) => ({ ...n, target: Number(n.target), step: Number(n.step) })),
    logi,
  }
}

const idUzytkownika = async () => (await supabase.auth.getSession()).data.session?.user.id

// szybkie tapnięcia zapisują się po kolei, żeby starsza wartość nie nadpisała nowszej
let kolejka: Promise<unknown> = Promise.resolve()

export function zapiszLog(habit_id: string, date: string, value: number): Promise<void> {
  const zapis = kolejka.then(async () => {
    sprawdz(
      await supabase
        .from('habit_logs')
        .upsert(
          { user_id: await idUzytkownika(), habit_id, date, value, updated_at: new Date().toISOString() },
          { onConflict: 'habit_id,date' },
        )
        .select('habit_id')
        .single(),
      'Nie udało się zapisać nawyku.',
    )
  })
  kolejka = zapis.catch(() => {})
  return zapis
}

export async function zmienNawyk(id: string, zmiany: Partial<NowyNawyk>): Promise<void> {
  sprawdz(await supabase.from('habits').update(zmiany).eq('id', id).select('id').single(), 'Nie udało się zapisać zmian.')
}

export async function dodajNawyk(n: NowyNawyk): Promise<void> {
  sprawdz(await supabase.from('habits').insert(n).select('id').single(), 'Nie udało się dodać nawyku.')
}
