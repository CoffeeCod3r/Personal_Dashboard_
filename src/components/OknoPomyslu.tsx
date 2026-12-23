import { motion } from 'framer-motion'
import { Lightbulb, X } from 'lucide-react'
import { useEffect, useState, type FormEvent, type KeyboardEvent as KlawiszReact } from 'react'
import { pobierzCele, wszystkie, type Cel } from '../lib/goals'
import { dodajPomysl, kategorie, ZAPISANO_POMYSL } from '../lib/ideas'
import { EASE } from './motion/ustawienia'

const pole =
  'mt-1 w-full rounded-xl border border-white/10 bg-shell px-3 py-2 text-sm text-ink outline-none focus:border-accent'

type Props = { onZamknij: () => void; onZapisano: () => void }

export default function OknoPomyslu({ onZamknij, onZapisano }: Props) {
  const [tekst, setTekst] = useState('')
  const [kategoria, setKategoria] = useState('')
  const [cel, setCel] = useState('')
  const [cele, setCele] = useState<Cel[]>([])
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)

  useEffect(() => {
    // Lista celów jest opcjonalna – bez niej pomysł i tak da się zapisać.
    pobierzCele()
      .then((c) => setCele(wszystkie(c)))
      .catch(() => {})
  }, [])

  useEffect(() => {
    const klawisz = (e: KeyboardEvent) => e.key === 'Escape' && onZamknij()
    window.addEventListener('keydown', klawisz)
    return () => window.removeEventListener('keydown', klawisz)
  }, [onZamknij])

  async function zapisz(e: FormEvent) {
    e.preventDefault()
    if (!tekst.trim() || trwa) return
    setBlad('')
    setTrwa(true)
    try {
      await dodajPomysl({ text: tekst.trim(), category: kategoria || null, goal_id: cel || null })
      window.dispatchEvent(new Event(ZAPISANO_POMYSL))
      onZapisano()
      onZamknij()
    } catch (err) {
      setBlad((err as Error).message)
      setTrwa(false)
    }
  }

  // Enter zapisuje, Shift+Enter robi nową linię.
  function enter(e: KlawiszReact<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      e.currentTarget.form?.requestSubmit()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]">
      <div className="absolute inset-0 bg-black/60" onClick={onZamknij} />
      <motion.form
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, ease: EASE }}
        role="dialog"
        aria-modal="true"
        aria-label="Nowy pomysł"
        onSubmit={zapisz}
        className="relative w-full max-w-md origin-top-right space-y-3 rounded-2xl border border-white/10 bg-card p-5 text-xs text-muted shadow-[0_0_80px_-20px_rgb(139_92_246/0.6)]"
      >
        <div className="flex items-center gap-2.5">
          <span className="rounded-lg bg-accent/20 p-1.5 text-accent-2">
            <Lightbulb size={14} />
          </span>
          <h2 className="flex-1 text-sm font-medium text-ink">Nowy pomysł</h2>
          <button type="button" onClick={onZamknij} aria-label="Zamknij" className="cursor-pointer p-1">
            <X size={16} />
          </button>
        </div>
        <textarea
          autoFocus
          rows={3}
          value={tekst}
          onChange={(e) => setTekst(e.target.value)}
          onKeyDown={enter}
          placeholder="Co wpadło Ci do głowy?"
          aria-label="Treść pomysłu"
          className={`${pole} resize-none`}
        />
        <div className="grid grid-cols-2 gap-3">
          <label>
            Kategoria
            <select value={kategoria} onChange={(e) => setKategoria(e.target.value)} className={pole}>
              <option value="">Brak</option>
              {kategorie.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label className="min-w-0">
            Cel
            <select value={cel} onChange={(e) => setCel(e.target.value)} className={pole}>
              <option value="">Brak</option>
              {cele.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nr}. {c.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        {blad && (
          <p role="alert" className="text-minus">
            {blad}
          </p>
        )}
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px]">Enter zapisuje</span>
          <button
            type="submit"
            disabled={trwa || !tekst.trim()}
            className="cursor-pointer rounded-full bg-linear-to-r from-accent to-accent-2 px-5 py-2 font-medium text-white disabled:cursor-default disabled:opacity-50"
          >
            Zapisz
          </button>
        </div>
      </motion.form>
    </div>
  )
}
