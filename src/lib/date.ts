const formatDaty = new Intl.DateTimeFormat('pl-PL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export function dataPoPolsku(d: Date) {
  return formatDaty.format(d)
}

/** Numer tygodnia wg ISO 8601 (tydzień zaczyna się w poniedziałek). */
export function numerTygodnia(d: Date) {
  const czwartek = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  czwartek.setUTCDate(czwartek.getUTCDate() + 4 - (czwartek.getUTCDay() || 7))
  const poczatekRoku = Date.UTC(czwartek.getUTCFullYear(), 0, 1)
  return Math.ceil(((czwartek.getTime() - poczatekRoku) / 86_400_000 + 1) / 7)
}
