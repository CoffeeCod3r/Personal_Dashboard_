import { AnimatePresence, motion } from 'framer-motion'
import { useLocation, useOutlet } from 'react-router-dom'
import { useEfekty } from '../three-d/efekty'
import { EASE } from './ustawienia'

/** Stara podstrona cofa się w głąb, nowa wjeżdża z boku jak karta ze stosu. */
export default function PageTransition() {
  const { pathname } = useLocation()
  const tresc = useOutlet()
  const { trzyD, ruch } = useEfekty()
  const rozmycie = ruch ? { filter: 'blur(3px)' } : {}

  const efekt = trzyD
    ? {
        initial: { opacity: 0, x: 48, rotateY: -10, transformPerspective: 1200 },
        // po animacji zdejmujemy transformacje, żeby okna „fixed” na stronach trzymały się ekranu
        animate: { opacity: 1, x: 0, rotateY: 0, transformPerspective: 1200, transitionEnd: { transformPerspective: 0 } },
        exit: { opacity: 0, scale: 0.94, transformPerspective: 1200, ...rozmycie, transition: { duration: 0.16 } },
      }
    : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }

  return (
    <AnimatePresence mode="wait">
      <motion.div key={pathname} {...efekt} transition={{ duration: 0.28, ease: EASE }}>
        {tresc}
      </motion.div>
    </AnimatePresence>
  )
}
