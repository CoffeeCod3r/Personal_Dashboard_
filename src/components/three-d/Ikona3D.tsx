import type { LucideIcon } from 'lucide-react'
import { useEfekty } from './efekty'

/** Ikona w lewym górnym rogu karty; na hover karty lekko się unosi. */
export default function Ikona3D({ Ikona }: { Ikona: LucideIcon }) {
  const { trzyD, ruch } = useEfekty()
  if (!trzyD) {
    return (
      <span className="rounded-lg bg-accent/20 p-1.5 text-accent-2">
        <Ikona size={14} />
      </span>
    )
  }
  return (
    <span className={`ikona3d ${ruch ? 'ikona3d-ruch' : ''}`}>
      <Ikona size={15} />
    </span>
  )
}
