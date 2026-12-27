import { motion } from 'framer-motion'
import { ArrowRight, X } from 'lucide-react'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { postep, type Cel } from '../lib/goals'
import FormularzWartosci from './cel/FormularzWartosci'
import Kamienie from './cel/Kamienie'
import { EASE } from './motion/ustawienia'
import PasekPostepu from './PasekPostepu'
import WykresCelu from './trening/WykresCelu'
import Wartosc from './Wartosc'

type Props = {
  cel: Cel
  zadania: { id: string; tytul: string; postep: string }[]
  onZmiana: (cel: Cel) => void
  onZamknij: () => void
}

/** Szybki podgląd celu w panelu z boku; pełna strona jest pod /cele/:nr. */
export default function PanelCelu({ cel, zadania, onZmiana, onZamknij }: Props) {
  useEffect(() => {
    const klawisz = (e: KeyboardEvent) => e.key === 'Escape' && onZamknij()
    window.addEventListener('keydown', klawisz)
    return () => window.removeEventListener('keydown', klawisz)
  }, [onZamknij])

  // portal: animacja przejścia między stronami nie może przesunąć panelu
  return createPortal(
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-black/60" onClick={onZamknij} />
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        transition={{ duration: 0.3, ease: EASE }}
        role="dialog"
        aria-modal="true"
        aria-label={cel.title}
        className="relative flex h-full w-full max-w-md flex-col gap-6 overflow-y-auto border-l border-white/10 bg-card p-5"
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] text-muted">
              {cel.parent_id ? 'Podcel celu 7' : `Cel ${cel.nr}`} · {cel.area}
            </p>
            <h2 className="text-lg font-semibold">{cel.title}</h2>
            <Link to={`/cele/${cel.nr}`} className="mt-1 flex items-center gap-1 text-[11px] text-accent-2">
              Otwórz stronę celu
              <ArrowRight size={12} />
            </Link>
          </div>
          <button
            type="button"
            autoFocus
            onClick={onZamknij}
            aria-label="Zamknij"
            className="cursor-pointer rounded-full bg-shell p-2 text-muted hover:text-ink"
          >
            <X size={16} />
          </button>
        </header>

        <section className="space-y-2">
          <Wartosc cel={cel} />
          <PasekPostepu wartosc={postep(cel)} />
          <FormularzWartosci cel={cel} onZmiana={onZmiana} />
        </section>

        {cel.exercise_id && (
          <section>
            <h3 className="mb-2 text-sm font-medium">Wyniki ćwiczenia</h3>
            <WykresCelu exerciseId={cel.exercise_id} />
          </section>
        )}

        {zadania.length > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-medium">Zadania</h3>
            <ul className="space-y-1">
              {zadania.map((z) => (
                <li key={z.id} className="flex justify-between gap-3 rounded-xl bg-shell px-3 py-2.5 text-xs">
                  <span className="min-w-0">{z.tytul}</span>
                  <span className="whitespace-nowrap text-muted">{z.postep}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <Kamienie cel={cel} />
      </motion.aside>
    </div>,
    document.body,
  )
}
