import { naTekst, poniedzialek } from './date'
import type { Akcja, Zmiana } from './energy'
import { supabase } from './supabase'
import type { Zadanie } from './tasks'
import { ZADANIA } from './tematy'
import { czytaj, zapisz } from './ustawienia'

export type WpisEnergii = { date: string; level: number; note: string | null }
export type UstawieniaEnergii = { full_capacity: number; ask_every_morning: boolean }
export type Ruch = {
  id: string
  task_id: string
  date: string
  action: Akcja
  from_date: string | null
  to_date: string | null
}
const POLA_RUCHU = 'id, task_id, date, action, from_date, to_date'

function sprawdz<T>(wynik: { data: T; error: unknown }, komunikat: string): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(komunikat, wynik.error)
    throw new Error(`${komunikat} Sprawdź internet i spróbuj ponownie.`)
  }
  return wynik.data
}

export async function pobierzUstawienia(): Promise<UstawieniaEnergii> {
  const { data, error } = await supabase.from('energy_settings').select('full_capacity, ask_every_morning').limit(1)
  if (error) sprawdz({ data: null, error }, 'Nie udało się pobrać ustawień energii.')
  return data?.[0] ?? { full_capacity: 12, ask_every_morning: true }
}

export async function zapiszUstawienia(zmiany: Partial<UstawieniaEnergii>): Promise<void> {
  const { data } = await supabase.auth.getSession()
  sprawdz(
    await supabase
      .from('energy_settings')
      .upsert({ user_id: data.session?.user.id, ...zmiany })
      .select('user_id')
      .single(),
    'Nie udało się zapisać ustawień.',
  )
}

/** Wpisy od podanej daty, rosnąco. */
export async function pobierzEnergie(od: string): Promise<WpisEnergii[]> {
  const wynik = await supabase.from('energy_log').select('date, level, note').gte('date', od).order('date')
  return sprawdz(wynik, 'Nie udało się pobrać energii.')
}

export async function zapiszEnergie(wpis: WpisEnergii): Promise<void> {
  const { data } = await supabase.auth.getSession()
  sprawdz(
    await supabase
      .from('energy_log')
      .upsert({ user_id: data.session?.user.id, ...wpis }, { onConflict: 'user_id,date' })
      .select('date')
      .single(),
    'Nie udało się zapisać energii.',
  )
}

/** Niecofnięte zmiany od podanej daty. */
export async function pobierzRuchy(od: string): Promise<Ruch[]> {
  const wynik = await supabase.from('task_moves').select(POLA_RUCHU).gte('date', od).eq('undone', false)
  return sprawdz(wynik, 'Nie udało się pobrać zmian.')
}

/** Zadanie tak, jakby dzisiejszego przeniesienia nie było. */
export function przedZmianami(zadania: Zadanie[], ruchy: Ruch[]): Zadanie[] {
  return zadania.map((z) => {
    const r = ruchy.find((x) => x.task_id === z.id && x.action === 'przeniesione' && x.to_date)
    return r ? { ...z, due_date: r.from_date, active_from: r.from_date! } : z
  })
}

export async function cofnijDzisiejsze(): Promise<void> {
  const ruchy = await pobierzRuchy(naTekst(new Date()))
  for (const r of ruchy) {
    if (r.action === 'przeniesione' && r.to_date) {
      sprawdz(
        await supabase.from('tasks').update({ due_date: r.from_date, active_from: r.from_date }).eq('id', r.task_id).select('id'),
        'Nie udało się przywrócić terminu.',
      )
    }
    sprawdz(await supabase.from('task_moves').update({ undone: true }).eq('id', r.id).select('id'), 'Nie udało się cofnąć.')
  }
  window.dispatchEvent(new Event(ZADANIA))
}

/** Najpierw cofa wcześniejsze dzisiejsze zmiany, potem zapisuje zaznaczone. */
export async function zastosuj(zmiany: Zmiana[], zadania: Zadanie[], poziom: number): Promise<void> {
  await cofnijDzisiejsze()
  for (const m of zmiany) {
    sprawdz(
      await supabase
        .from('task_moves')
        .insert({ ...m, date: naTekst(new Date()), energy_level: poziom })
        .select('id')
        .single(),
      'Nie udało się zapisać zmiany.',
    )
    if (m.action === 'przeniesione' && m.to_date) {
      const pierwotny = zadania.find((z) => z.id === m.task_id)?.original_due_date ?? m.from_date
      sprawdz(
        await supabase
          .from('tasks')
          .update({ due_date: m.to_date, active_from: m.to_date, original_due_date: pierwotny })
          .eq('id', m.task_id)
          .select('id'),
        'Nie udało się przenieść zadania.',
      )
    }
  }
  window.dispatchEvent(new Event(ZADANIA))
}

/** Raz w tygodniu: pojemność = średni effort zrobiony w dni z baterią 80–100%. */
export async function dopasujPojemnosc(): Promise<void> {
  const tydzien = naTekst(poniedzialek(new Date()))
  if (czytaj('energia:pojemnosc-tydzien') === tydzien) return
  const od = new Date()
  od.setDate(od.getDate() - 28)
  const dzis = naTekst(new Date())
  const mocne = new Set((await pobierzEnergie(naTekst(od))).filter((w) => w.level >= 80 && w.date < dzis).map((w) => w.date))
  // z mniej niż 3 takich dni średnia byłaby przypadkowa
  if (mocne.size >= 3) {
    const odhaczenia = sprawdz(
      await supabase.from('task_completions').select('task_id, done_at').gte('done_at', od.toISOString()).limit(1000),
      'Nie udało się policzyć pojemności.',
    )
    const zadania = sprawdz(await supabase.from('tasks').select('id, effort'), 'Nie udało się policzyć pojemności.')
    const effort = new Map(zadania.map((z) => [z.id, z.effort ?? 2]))
    const zrobione = new Set(
      odhaczenia.map((o) => `${naTekst(new Date(o.done_at))}|${o.task_id}`).filter((k) => mocne.has(k.split('|')[0])),
    )
    const suma = [...zrobione].reduce((s, k) => s + (effort.get(k.split('|')[1]) ?? 2), 0)
    const nowa = Math.min(18, Math.max(8, Math.round(suma / mocne.size)))
    const { full_capacity } = await pobierzUstawienia()
    if (nowa !== full_capacity) {
      await zapiszUstawienia({ full_capacity: nowa })
      zapisz('energia:pojemnosc-zmiana', `${dzis}: z ${full_capacity} na ${nowa} punktów`)
    }
  }
  zapisz('energia:pojemnosc-tydzien', tydzien)
}
