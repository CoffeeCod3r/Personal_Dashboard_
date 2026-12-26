import { BatteryCharging } from 'lucide-react'
import { useEffect, useState } from 'react'
import { pobierzUstawienia, zapiszUstawienia, type UstawieniaEnergii as Dane } from '../../lib/energyDane'
import { czytaj } from '../../lib/ustawienia'
import Karta from '../pulpit/Karta'

export default function UstawieniaEnergii() {
  const [dane, setDane] = useState<Dane | null>(null)
  const [blad, setBlad] = useState('')
  const zmiana = czytaj('energia:pojemnosc-zmiana')

  useEffect(() => {
    pobierzUstawienia()
      .then(setDane)
      .catch((e: Error) => setBlad(e.message))
  }, [])

  function zmien(nowe: Partial<Dane>) {
    setBlad('')
    setDane((d) => d && { ...d, ...nowe })
    zapiszUstawienia(nowe).catch((e: Error) => setBlad(e.message))
  }

  return (
    <Karta Ikona={BatteryCharging} tytul="Bateria energii">
      {dane && (
        <div className="space-y-3 text-sm">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            Pytaj rano, ile mam siły
            <input
              type="checkbox"
              role="switch"
              checked={dane.ask_every_morning}
              onChange={(e) => zmien({ ask_every_morning: e.target.checked })}
              className="size-5 accent-accent"
            />
          </label>
          <label className="flex items-center justify-between gap-3">
            Punkty przy 100% (8–18)
            <input
              type="number"
              min={8}
              max={18}
              value={dane.full_capacity}
              onChange={(e) => {
                const n = Number(e.target.value)
                if (n >= 8 && n <= 18) zmien({ full_capacity: Math.round(n) })
                else setDane({ ...dane, full_capacity: n })
              }}
              className="w-20 rounded-xl border border-white/10 bg-shell px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
          </label>
          <p className="text-[11px] text-muted">
            Zadanie lekkie to 1 punkt, średnie 2, ciężkie 3. Raz w tygodniu liczba dopasowuje się do tego, co robisz w
            mocne dni.{zmiana && ` Ostatnia zmiana: ${zmiana}.`}
          </p>
        </div>
      )}
      {blad && (
        <p role="alert" className="mt-2 text-xs text-minus">
          {blad}
        </p>
      )}
    </Karta>
  )
}
