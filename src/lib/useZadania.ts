import { useCallback, useEffect, useState } from 'react'
import type { Cel } from './goals'
import {
  cofnij,
  dodajZadanie,
  odhacz,
  pobierzOdhaczenia,
  pobierzZadania,
  usunZadanie,
  zmienZadanie,
  type NoweZadanie,
  type Odhaczenie,
  type Zadanie,
} from './tasks'
import { ZADANIA } from './tematy'
import { pobierzRuchy, type Ruch } from './energyDane'
import { naTekst } from './date'

/** Stan zadań wspólny dla tablicy, kart celów i podstrony Tydzień. */
export function useZadania(onCel?: (cel: Cel) => void) {
  const [zadania, setZadania] = useState<Zadanie[] | null>(null)
  const [odhaczenia, setOdhaczenia] = useState<Odhaczenie[]>([])
  const [blad, setBlad] = useState('')
  const [ruchy, setRuchy] = useState<Ruch[]>([]) // dzisiejsze zmiany z baterii
  const [trwa, setTrwa] = useState(false)

  const pobierz = useCallback(async () => {
    setBlad('')
    try {
      const lista = await pobierzZadania()
      // bez zmian z baterii lista zadań i tak ma działać
      setRuchy(await pobierzRuchy(naTekst(new Date())).catch(() => []))
      setOdhaczenia(await pobierzOdhaczenia(lista))
      setZadania(lista)
    } catch (e) {
      setBlad((e as Error).message)
    }
  }, [])

  useEffect(() => {
    pobierz()
    window.addEventListener(ZADANIA, pobierz)
    return () => window.removeEventListener(ZADANIA, pobierz)
  }, [pobierz])

  /** Jeden zapis naraz, błąd po polsku. Zwraca true, gdy się udało. */
  async function zapisz(akcja: () => Promise<void>) {
    setBlad('')
    setTrwa(true)
    let ok = true
    try {
      await akcja()
    } catch (e) {
      setBlad((e as Error).message)
      ok = false
    }
    setTrwa(false)
    return ok
  }

  return {
    zadania,
    ruchy,
    odhaczenia,
    blad,
    trwa,
    pobierz,
    odhacz: (z: Zadanie) =>
      zapisz(async () => {
        const { odhaczenie, cel } = await odhacz(z)
        setOdhaczenia((o) => [...o, odhaczenie])
        if (cel) onCel?.(cel)
      }),
    cofnij: (z: Zadanie) =>
      zapisz(async () => {
        const { usunieteId, cel } = await cofnij(z)
        setOdhaczenia((o) => o.filter((x) => x.id !== usunieteId))
        if (cel) onCel?.(cel)
      }),
    dodaj: (dane: NoweZadanie) =>
      zapisz(async () => {
        const nowe = await dodajZadanie(dane)
        setZadania((l) => [...(l ?? []), nowe])
      }),
    zmien: (id: string, zmiany: Partial<Zadanie>) =>
      zapisz(async () => {
        const nowe = await zmienZadanie(id, zmiany)
        setZadania((l) => l!.map((z) => (z.id === id ? nowe : z)))
      }),
    usun: (id: string) =>
      zapisz(async () => {
        await usunZadanie(id)
        setZadania((l) => l!.filter((z) => z.id !== id))
      }),
  }
}

export type StanZadan = ReturnType<typeof useZadania>
