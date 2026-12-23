import { AnimatePresence, motion } from 'framer-motion'
import { useLocation, useOutlet } from 'react-router-dom'
import { EASE } from './ustawienia'

/** Stara podstrona znika w górę, nowa wjeżdża od dołu. */
export default function PageTransition() {
  const { pathname } = useLocation()
  const tresc = useOutlet()
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.2, ease: EASE }}
      >
        {tresc}
      </motion.div>
    </AnimatePresence>
  )
}
