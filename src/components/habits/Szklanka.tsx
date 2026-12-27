import { motion } from 'framer-motion'
import { useId, useRef } from 'react'
import { useEfekty } from '../three-d/efekty'

/** Szklanka jako walec: płyn faluje, po dolaniu wpada kropla i rozchodzą się kręgi. */
export default function Szklanka({ ile }: { ile: number }) {
  const id = useId()
  const { animacje } = useEfekty()
  // licznik dolań: nowy klucz odtwarza kroplę i kręgi od początku
  const poprzednio = useRef(ile)
  const dolania = useRef(0)
  if (ile > poprzednio.current) dolania.current++
  poprzednio.current = ile
  const poziom = 33 - Math.min(1, ile) * 27

  return (
    <svg viewBox="0 0 28 40" className="h-11 w-8 shrink-0" aria-hidden>
      <clipPath id={id}>
        <path d="M3 5a11 3 0 0 1 22 0l-2 30a9 2.500 0 0 1-18 0z" />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        {/* --przechyl ustawia czujnik telefonu */}
        <g style={{ transform: 'rotate(var(--przechyl, 0deg))', transformOrigin: '14px 22px' }}>
          <g style={{ transform: `translateY(${poziom}px)`, transition: 'transform 0.5s ease-out' }}>
            {ile > 0 && (
              <>
                <path className="fala-szklanki" d="M-30 2q6-3 12 0t12 0 12 0 12 0 12 0 12 0V48H-30z" fill="#8b5cf6" opacity="0.85" />
                <ellipse cx="14" cy="2" rx="11" ry="2.500" fill="#c4b5fd" opacity="0.6" />
              </>
            )}
          </g>
        </g>
      </g>
      <path d="M3 5l2 30a9 2.500 0 0 0 18 0l2-30" fill="rgb(255 255 255 / 0.05)" stroke="rgb(255 255 255 / 0.35)" strokeWidth="1.2" />
      <ellipse cx="14" cy="5" rx="11" ry="3" fill="none" stroke="rgb(255 255 255 / 0.45)" strokeWidth="1.2" />
      <path d="M7 10l1 22" stroke="rgb(255 255 255 / 0.2)" strokeWidth="2" strokeLinecap="round" />
      {animacje && dolania.current > 0 && (
        <g key={dolania.current}>
          <motion.circle cx="14" r="2" fill="#c4b5fd" initial={{ cy: -2, opacity: 1 }} animate={{ cy: poziom + 2, opacity: 0 }} transition={{ duration: 0.3, ease: 'easeIn' }} />
          {[0, 0.15].map((o) => (
            <motion.ellipse
              key={o}
              cx="14"
              cy={poziom + 2}
              fill="none"
              stroke="#e9d5ff"
              strokeWidth="0.8"
              initial={{ rx: 1, ry: 0.3, opacity: 0 }}
              animate={{ rx: 11, ry: 3, opacity: [0, 1, 0] }}
              transition={{ duration: 0.6, delay: 0.3 + o }}
            />
          ))}
        </g>
      )}
    </svg>
  )
}
