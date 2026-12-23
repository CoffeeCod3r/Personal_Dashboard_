import { naTekst } from './date'
import { dodajWpis } from './finance'
import { zmienCel } from './goals'
import { supabase } from './supabase'

export type Dlug = { id: string; creditor: string; total: number }
export type Rata = { id: string; debt_id: string; due_date: string; amount: number; paid: boolean; note: string | null }

const POLA_RATY = 'id, debt_id, due_date, amount, paid, note'

/** Po tym znaczniku w notatce rozpoznajemy wpis utworzony przez odhaczenie raty. */
export const ZNACZNIK_RATY = 'rata:'

function sprawdz<T>(wynik: { data: T; error: unknown }, komunikat: string): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(komunikat, wynik.error)
    throw new Error(`${komunikat} Sprawdź internet i spróbuj ponownie.`)
  }
  return wynik.data
}

export async function pobierzDlugi() {
  const [dlugi, raty, wplaty] = await Promise.all([
    supabase.from('debts').select('id, creditor, total').order('creditor'),
    supabase.from('debt_payments').select(POLA_RATY).order('due_date'),
    supabase.from('money_entries').select('date, note').eq('type', 'splata'),
  ])
  const komunikat = 'Nie udało się pobrać długów.'
  // id raty -> dzień, w którym została odhaczona
  const dniWplat: Record<string, string> = {}
  for (const w of sprawdz(wplaty, komunikat)) {
    if (w.note?.startsWith(ZNACZNIK_RATY)) dniWplat[w.note.slice(ZNACZNIK_RATY.length)] = w.date
  }
  return {
    dlugi: sprawdz(dlugi, komunikat) as Dlug[],
    raty: sprawdz(raty, komunikat) as Rata[],
    dniWplat,
  }
}

async function ustawPaid(id: string, paid: boolean) {
  // warunek na poprzedni stan chroni przed podwójnym odjęciem (dwa kliknięcia, dwa urządzenia)
  const wynik = await supabase
    .from('debt_payments')
    .update({ paid })
    .eq('id', id)
    .eq('paid', !paid)
    .select(POLA_RATY)
    .single()
  return sprawdz(wynik, 'Nie udało się zapisać raty. Odśwież stronę.') as Rata
}

async function celDlugu(): Promise<string> {
  const wynik = await supabase.from('goals').select('id').eq('nr', 1).single()
  return sprawdz(wynik, 'Nie udało się znaleźć celu nr 1.').id
}

/** paid = true, cel nr 1 w dół o kwotę raty, wpis „splata” w finansach. */
export async function oplacRate(rata: Rata, wierzyciel: string) {
  const goalId = await celDlugu()
  const nowa = await ustawPaid(rata.id, true)
  const kwota = Number(rata.amount)
  let celZmieniony = false
  try {
    await zmienCel(goalId, -kwota)
    celZmieniony = true
    const dzis = naTekst(new Date())
    await dodajWpis({
      date: dzis,
      type: 'splata',
      source: wierzyciel,
      amount: kwota,
      note: ZNACZNIK_RATY + rata.id,
    })
    return { rata: nowa, dzien: dzis }
  } catch (e) {
    // któryś zapis się nie udał – wracamy do stanu sprzed odhaczenia
    if (celZmieniony) await zmienCel(goalId, kwota).catch(console.error)
    await ustawPaid(rata.id, false).catch(console.error)
    throw e
  }
}

/** Cofnięcie pomyłki: odwraca wszystkie trzy zmiany. */
export async function cofnijRate(rata: Rata) {
  const goalId = await celDlugu()
  const nowa = await ustawPaid(rata.id, false)
  const kwota = Number(rata.amount)
  let celZmieniony = false
  try {
    await zmienCel(goalId, kwota)
    celZmieniony = true
    const { error } = await supabase
      .from('money_entries')
      .delete()
      .eq('note', ZNACZNIK_RATY + rata.id)
    if (error) throw new Error('Nie udało się usunąć wpisu spłaty. Spróbuj ponownie.')
    return nowa
  } catch (e) {
    if (celZmieniony) await zmienCel(goalId, -kwota).catch(console.error)
    await ustawPaid(rata.id, true).catch(console.error)
    throw e
  }
}
