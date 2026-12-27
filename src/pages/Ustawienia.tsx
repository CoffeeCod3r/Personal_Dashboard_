import { Box, CalendarDays } from 'lucide-react'
import { useState } from 'react'
import UstawieniaEnergii from '../components/energia/UstawieniaEnergii'
import Karta from '../components/pulpit/Karta'
import { KLUCZ_BATERIA, KLUCZ_EFEKTY, useEfekty } from '../components/three-d/efekty'
import { czytaj, zapisz } from '../lib/ustawienia'

const PRZEDMIOTY = ['Matematyka', 'Informatyka', 'Fizyka', 'Angielski']

export default function Ustawienia() {
  const { poziom, trzyD } = useEfekty()
  const [bateria, setBateria] = useState(() => czytaj(KLUCZ_BATERIA) !== '0')
  const [daty, setDaty] = useState(() => Object.fromEntries(PRZEDMIOTY.map((p) => [p, czytaj(`matura:${p}`) ?? ''])))

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-semibold">Ustawienia</h1>

      <Karta Ikona={Box} tytul="Wygląd">
        <p className="mb-2 text-sm">Efekty 3D</p>
        <div role="radiogroup" aria-label="Efekty 3D" className="flex gap-1.5">
          {(
            [
              ['pelne', 'Pełne'],
              ['lekkie', 'Lekkie'],
              ['wylaczone', 'Wyłączone'],
            ] as const
          ).map(([id, nazwa]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={poziom === id}
              onClick={() => zapisz(KLUCZ_EFEKTY, id)}
              className={`flex-1 cursor-pointer rounded-full py-2 text-xs ${poziom === id ? 'bg-linear-to-r from-accent to-accent-2' : 'bg-shell text-muted'}`}
            >
              {nazwa}
            </button>
          ))}
        </div>
        <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 text-sm">
          Bateria w 3D
          <input
            type="checkbox"
            role="switch"
            checked={bateria && trzyD}
            disabled={!trzyD}
            onChange={(e) => {
              setBateria(e.target.checked)
              zapisz(KLUCZ_BATERIA, e.target.checked ? '1' : '0')
            }}
            className="size-5 accent-accent"
          />
        </label>
        <p className="mt-2 text-[11px] text-muted">
          „Lekkie” nie ma ciągłego ruchu w tle ani śledzenia kursora. „Wyłączone” to samo przenikanie. Zapisane na tym
          urządzeniu.
        </p>
      </Karta>

      <UstawieniaEnergii />

      <Karta Ikona={CalendarDays} tytul="Matura rozszerzona – terminy">
        <div className="space-y-2">
          {PRZEDMIOTY.map((p) => (
            <label key={p} className="flex items-center justify-between gap-3 text-xs text-muted">
              {p}
              <input
                type="date"
                min="2027-05-01"
                max="2027-06-30"
                value={daty[p]}
                onChange={(e) => {
                  setDaty({ ...daty, [p]: e.target.value })
                  zapisz(`matura:${p}`, e.target.value)
                }}
                className="rounded-xl border border-white/10 bg-shell px-3 py-2 text-sm text-ink outline-none focus:border-accent"
              />
            </label>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted">Pokażą się na stronie celu Matura. Zapisane tylko na tym urządzeniu.</p>
      </Karta>
    </div>
  )
}
