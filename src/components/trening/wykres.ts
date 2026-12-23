import { krotkaData } from '../../lib/date'

/** Wspólny wygląd wykresów w zakładce Postęp. */
export const os = { tick: { fill: '#8e88a8', fontSize: 10 }, tickLine: false, axisLine: false } as const
export const dymek = {
  background: '#110d24',
  border: '1px solid rgb(255 255 255 / 0.1)',
  borderRadius: 12,
  fontSize: 11,
}
export const bezRoku = (data: string) => krotkaData(data).replace(/ \d{4}$/, '')
