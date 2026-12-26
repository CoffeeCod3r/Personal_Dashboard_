/* Algorytm baterii energii. Bez importów i bez bazy – można go uruchomić samodzielnie. */

export type ZadanieE = {
  id: string
  title: string
  frequency: 'daily' | 'weekly' | 'monthly' | 'once'
  times_per_period: number
  weekdays_only: boolean
  active: boolean
  active_from: string
  active_to: string | null
  due_date: string | null
  effort?: number
  importance?: 'must' | 'normal' | 'optional'
  movable?: boolean
  light_title?: string | null
  light_effort?: number | null
  latest_date?: string | null
}
export type OdhaczenieE = { task_id: string; period_start: string }

export type Akcja = 'przeniesione' | 'zamienione' | 'pominiete'
export type Zmiana = { task_id: string; action: Akcja; from_date: string | null; to_date: string | null }

export const ARKUSZ = 'Arkusz CKE na czas'
const MAX_DOLOZONE = 2 // punktów na dzień przy przenoszeniu

export const opisPoziomu = (l: number) =>
  l >= 80 ? 'Pełna moc' : l >= 50 ? 'Normalny dzień' : l >= 30 ? 'Oszczędzanie' : 'Dzień regeneracji'

export function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const plus = (d: Date, dni: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + dni)

function okres(z: ZadanieE, dzis: Date) {
  if (z.frequency === 'daily') return iso(dzis)
  if (z.frequency === 'weekly') return iso(plus(dzis, -((dzis.getDay() + 6) % 7)))
  if (z.frequency === 'monthly') return iso(new Date(dzis.getFullYear(), dzis.getMonth(), 1))
  return z.due_date ?? z.active_from
}
const ostatniDzienOkresu = (z: ZadanieE, dzis: Date) =>
  z.frequency === 'weekly' ? dzis.getDay() === 0 : z.frequency === 'monthly' ? plus(dzis, 1).getDate() === 1 : false

export const budzetDnia = (poziom: number, pojemnosc: number) => Math.round((poziom / 100) * pojemnosc)

export function zaproponuj({
  poziom,
  pojemnosc,
  zadania,
  odhaczenia,
  dolozone = {},
  dzis = new Date(),
}: {
  poziom: number
  pojemnosc: number
  zadania: ZadanieE[]
  odhaczenia: OdhaczenieE[]
  /** ile punktów przeniesienia z innych dni dołożyły już do danej daty */
  dolozone?: Record<string, number>
  dzis?: Date
}): Zmiana[] {
  const d = iso(dzis)
  const weekend = dzis.getDay() === 0 || dzis.getDay() === 6
  const koszt = (z: ZadanieE) => z.effort ?? 2
  const waga = (z: ZadanieE) => z.importance ?? 'normal'
  const zrobione = (z: ZadanieE) =>
    odhaczenia.filter((o) => o.task_id === z.id && o.period_start === okres(z, dzis)).length >= z.times_per_period

  const aktywne = zadania.filter(
    (z) =>
      z.active &&
      z.active_from <= d &&
      (!z.active_to || z.active_to >= d) &&
      !(z.weekdays_only && weekend),
  )
  const naDzis = aktywne.filter((z) => z.frequency !== 'once' || (z.due_date ?? z.active_from) <= d)
  const czekajace = naDzis.filter((z) => !zrobione(z))
  // to, co już dziś zrobione, też kosztowało siłę
  const zuzyte = naDzis
    .filter((z) => zrobione(z) && (z.frequency === 'daily' || z.due_date === d))
    .reduce((s, z) => s + koszt(z), 0)

  const zalegle = (z: ZadanieE) => z.frequency === 'once' && !!z.due_date && z.due_date < d
  const ranga = (z: ZadanieE) => (waga(z) === 'must' ? 0 : zalegle(z) ? 1 : waga(z) === 'normal' ? 2 : 3)
  const kolejka = [...czekajace].sort(
    (a, b) => ranga(a) - ranga(b) || (a.latest_date ?? '9999').localeCompare(b.latest_date ?? '9999'),
  )

  const budzet = budzetDnia(poziom, pojemnosc)
  let suma = zuzyte
  const nadmiar: ZadanieE[] = []
  for (const z of kolejka) {
    const musi = waga(z) === 'must'
    // w dniu regeneracji zostają tylko „must” i lekkie
    const zaCiezkie = poziom <= 20 && koszt(z) > 1
    if (musi || (!zaCiezkie && suma + koszt(z) <= budzet)) suma += koszt(z)
    else nadmiar.push(z)
  }

  const arkusze = new Set(zadania.filter((z) => z.active && z.title.startsWith(ARKUSZ)).map((z) => z.due_date))
  const dodane: Record<string, number> = { ...dolozone }
  const obciazenie = (data: string) =>
    zadania
      .filter((z) => z.active && z.frequency === 'once' && z.due_date === data)
      .reduce((s, z) => s + koszt(z), 0) + (dodane[data] ?? 0)

  function nowyDzien(z: ZadanieE): string | null {
    let najlepszy: string | null = null
    for (let i = 1; i <= 7; i++) {
      const data = iso(plus(dzis, i))
      if (z.latest_date && data > z.latest_date) break
      if (arkusze.has(data) || (dodane[data] ?? 0) + koszt(z) > MAX_DOLOZONE) continue
      if (!najlepszy || obciazenie(data) < obciazenie(najlepszy)) najlepszy = data
    }
    if (najlepszy) dodane[najlepszy] = (dodane[najlepszy] ?? 0) + koszt(z)
    return najlepszy
  }

  const zmiany: Zmiana[] = []
  for (const z of nadmiar.reverse()) {
    const lekkie = z.light_effort ?? 1
    if (z.light_title && suma + lekkie <= budzet && !(poziom <= 20 && lekkie > 1)) {
      suma += lekkie
      zmiany.push({ task_id: z.id, action: 'zamienione', from_date: null, to_date: null })
      continue
    }
    if (z.frequency === 'once' && z.movable !== false) {
      const data = nowyDzien(z)
      if (data) {
        zmiany.push({ task_id: z.id, action: 'przeniesione', from_date: z.due_date ?? z.active_from, to_date: data })
        continue
      }
    }
    if ((z.frequency === 'weekly' || z.frequency === 'monthly') && !ostatniDzienOkresu(z, dzis)) {
      // „na później w tym tygodniu / miesiącu”
      zmiany.push({ task_id: z.id, action: 'przeniesione', from_date: d, to_date: null })
      continue
    }
    zmiany.push({ task_id: z.id, action: 'pominiete', from_date: null, to_date: null })
  }
  return zmiany.reverse()
}
