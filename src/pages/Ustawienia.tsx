import { Box, CalendarDays } from 'lucide-react'
import { useState } from 'react'
import UstawieniaEnergii from '../components/energia/UstawieniaEnergii'
import Karta from '../components/pulpit/Karta'
import { KLUCZ_3D, useEfekty } from '../components/three-d/efekty'
import { czytaj, zapisz } from '../lib/ustawienia'

const PRZEDMIOTY = ['Matematyka', 'Informatyka', 'Fizyka', 'Angielski']

export default function Ustawienia() {
  const { trzyD, slaby } = useEfekty()
  const [daty, setDaty] = useState(() => Object.fromEntries(PRZEDMIOTY.map((p) => [p, czytaj(`matura:${p}`) ?? ''])))

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-semibold">Ustawienia</h1>

      <Karta Ikona={Box} tytul="Wygląd">
        <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
          Efekty 3D
          <input
            type="checkbox"
            role="switch"
            checked={trzyD}
            onChange={(e) => zapisz(KLUCZ_3D, e.target.checked ? '1' : '0')}
            className="size-5 accent-accent"
          />
        </label>
        <p className="mt-2 text-[11px] text-muted">
          Zapisane na tym urządzeniu.
          {slaby && ' Ten sprzęt ma mało rdzeni, więc ruch w pętli i śledzenie kursora są i tak wyłączone.'}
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
