const formatDaty = new Intl.DateTimeFormat('pl-PL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export function dataPoPolsku(d: Date) {
  return formatDaty.format(d)
}

const formatTerminu = new Intl.DateTimeFormat('pl-PL', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

/** "2027-11-25" jako data lokalna (new Date(tekst) liczyłoby od UTC). */
function zTekstu(tekst: string) {
  const [r, m, d] = tekst.split('-').map(Number)
  return new Date(r, m - 1, d)
}

export function krotkaData(tekst: string) {
  return formatTerminu.format(zTekstu(tekst))
}

export function dniDo(tekst: string) {
  const dzis = new Date()
  dzis.setHours(0, 0, 0, 0)
  // round: doba przy zmianie czasu ma 23 albo 25 godzin
  return Math.round((zTekstu(tekst).getTime() - dzis.getTime()) / 86_400_000)
}

export function opisDni(tekst: string) {
  const dni = dniDo(tekst)
  if (dni === 0) return 'dzisiaj'
  if (dni === 1) return 'jutro'
  if (dni > 1) return `za ${dni} dni`
  return dni === -1 ? '1 dzień po terminie' : `${-dni} dni po terminie`
}

/** Numer tygodnia wg ISO 8601 (tydzień zaczyna się w poniedziałek). */
export function numerTygodnia(d: Date) {
  const czwartek = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  czwartek.setUTCDate(czwartek.getUTCDate() + 4 - (czwartek.getUTCDay() || 7))
  const poczatekRoku = Date.UTC(czwartek.getUTCFullYear(), 0, 1)
  return Math.ceil(((czwartek.getTime() - poczatekRoku) / 86_400_000 + 1) / 7)
}

/** Data lokalna jako "RRRR-MM-DD" (toISOString liczyłoby od UTC). */
export function naTekst(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${String(d.getDate()).padStart(2, '0')}`
}

export function poniedzialek(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7))
}

export function pierwszyDzienMiesiaca(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}
