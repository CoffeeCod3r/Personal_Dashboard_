import { useState, type FormEvent } from 'react'
import { zapiszWartosc, type Cel } from '../../lib/goals'
import { poleCelu, przyciskCelu } from './Kamienie'

/** Ręczna zmiana obecnej wartości celu. Cele z treningów liczą się same. */
export default function FormularzWartosci({ cel, onZmiana }: { cel: Cel; onZmiana: (cel: Cel) => void }) {
  const [wartosc, setWartosc] = useState(String(cel.current_value).replace('.', ','))
  const [blad, setBlad] = useState('')
  const [komunikat, setKomunikat] = useState('')
  const [trwa, setTrwa] = useState(false)

  if (cel.exercise_id) return <p className="pt-2 text-[11px] text-muted">Ta wartość liczy się sama z treningów.</p>

  async function zapisz(e: FormEvent) {
    e.preventDefault()
    const tekst = wartosc.replace(/\s/g, '').replace(',', '.')
    const liczba = Number(tekst)
    setKomunikat('')
    if (tekst === '' || !Number.isFinite(liczba)) {
      setBlad('Wpisz liczbę, np. 12,5.')
      return
    }
    setBlad('')
    setTrwa(true)
    try {
      onZmiana(await zapiszWartosc(cel.id, liczba))
      setKomunikat('Zapisano.')
    } catch (err) {
      setBlad((err as Error).message)
    }
    setTrwa(false)
  }

  return (
    <>
      <form onSubmit={zapisz} className="flex items-end gap-2 pt-2">
        <label className="flex-1 text-xs text-muted">
          Obecna wartość ({cel.unit})
          <input
            inputMode="decimal"
            value={wartosc}
            onChange={(e) => setWartosc(e.target.value)}
            className={`${poleCelu} mt-1 w-full`}
          />
        </label>
        <button type="submit" disabled={trwa} className={`${przyciskCelu} h-9.5`}>
          Zapisz
        </button>
      </form>
      {blad && (
        <p role="alert" className="text-xs text-minus">
          {blad}
        </p>
      )}
      {komunikat && (
        <p role="status" className="text-xs text-plus">
          {komunikat}
        </p>
      )}
    </>
  )
}
