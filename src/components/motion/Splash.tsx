import { motion, useReducedMotion } from 'framer-motion'
import DrawPath from './DrawPath'
import Logo from './Logo'
import { EASE } from './ustawienia'

/** Ekran startowy. W fazie „lot” logo jest już w pasku, a tło znika. */
export default function Splash({ lot }: { lot: boolean }) {
  const bezRuchu = useReducedMotion()
  return (
    <div className="pointer-events-none fixed inset-0 z-60" aria-hidden="true">
      <motion.div
        className="absolute inset-0 bg-page"
        animate={{ opacity: lot ? 0 : 1 }}
        transition={{ duration: 0.3 }}
      />
      {!lot && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6">
          <div className="relative flex items-center justify-center">
            <motion.div
              className="absolute size-72 bg-[radial-gradient(circle,rgb(139_92_246/0.55),transparent_65%)]"
              animate={{ opacity: bezRuchu ? 0.6 : [0.4, 0.8, 0.4] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: EASE }}
            >
              <Logo duze />
            </motion.div>
          </div>
          <svg width="44" height="44" viewBox="0 0 44 44" className="-rotate-90" fill="none">
            <circle cx="22" cy="22" r="19" stroke="rgb(255 255 255 / 0.08)" strokeWidth="2" />
            <DrawPath
              d="M41 22a19 19 0 1 1-38 0a19 19 0 1 1 38 0"
              stroke="#a855f7"
              strokeWidth="2"
              strokeLinecap="round"
              czas={0.8}
            />
          </svg>
        </div>
      )}
    </div>
  )
}
