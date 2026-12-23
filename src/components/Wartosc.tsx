import type { Cel } from '../lib/goals'
import CountUp from './motion/CountUp'

const format = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2, useGrouping: 'always' })
const formatZl = new Intl.NumberFormat('pl-PL', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: 'always',
})

/** Duża liczba z mniejszą częścią po przecinku, np. 11 786,60 */
export function Liczba({ n, zl }: { n: number; zl: boolean }) {
  const [calosc, reszta] = (zl ? formatZl : format).format(n).split(',')
  return (
    <>
      {calosc}
      {reszta && <span className="text-[0.65em] text-muted">,{reszta}</span>}
    </>
  )
}

export default function Wartosc({ cel }: { cel: Cel }) {
  return (
    <p className="text-muted">
      <span className="text-2xl font-semibold text-ink">
        <CountUp n={Number(cel.current_value)} zl={cel.unit === 'zł'} />
      </span>{' '}
      <span className="text-xs">
        / {format.format(cel.target_value)} {cel.unit}
      </span>
    </p>
  )
}
