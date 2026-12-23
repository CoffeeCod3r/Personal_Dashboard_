import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { karta } from '../motion/ustawienia'

type Props = {
  Ikona: LucideIcon
  tytul: string
  akcja?: ReactNode
  wyrozniona?: boolean
  className?: string
  children: ReactNode
}

export default function Karta({ Ikona, tytul, akcja, wyrozniona, className = '', children }: Props) {
  return (
    <motion.section
      variants={karta}
      className={`unosi flex min-w-0 flex-col rounded-2xl border border-line bg-card p-5 ${
        wyrozniona ? 'shadow-[0_0_60px_-25px_rgb(139_92_246/0.6)]' : ''
      } ${className}`}
    >
      <div className="mb-3 flex items-center gap-2.5">
        <span className="rounded-lg bg-accent/20 p-1.5 text-accent-2">
          <Ikona size={14} />
        </span>
        <h2 className="flex-1 text-[13px] font-medium">{tytul}</h2>
        {akcja}
      </div>
      {children}
    </motion.section>
  )
}

export function Zmiana({ procent }: { procent: number | null }) {
  if (procent === null) return null
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[11px] whitespace-nowrap ${
        procent < 0 ? 'bg-minus/15 text-minus' : 'bg-plus/15 text-plus'
      }`}
    >
      {procent > 0 ? '+' : ''}
      {procent}% vs poprzedni miesiąc
    </span>
  )
}
