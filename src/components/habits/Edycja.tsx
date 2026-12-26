import { Reorder, useDragControls } from 'framer-motion'
import { GripVertical, Pencil } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { dodajNawyk, pory, zmienNawyk, type Nawyk, type NowyNawyk, type Pora } from '../../lib/habits'
import { ikony } from './ikony'

const pole = 'mt-1 w-full rounded-xl border border-white/10 bg-shell px-3 py-2 text-sm text-ink outline-none focus:border-accent'
const DNI = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd']
const liczba = (t: string, gdyZle: number) => {
  const n = Number(t.replace(',', '.'))
  return n > 0 ? n : gdyZle
}

function Formularz({ nawyk, pozycja, onZapisz }: { nawyk?: Nawyk; pozycja: number; onZapisz: (d: NowyNawyk) => Promise<boolean> }) {
  const [name, setName] = useState(nawyk?.name ?? '')
  const [kind, setKind] = useState<Nawyk['kind']>(nawyk?.kind ?? 'check')
  const [target, setTarget] = useState(String(nawyk?.target ?? 1))
  const [unit, setUnit] = useState(nawyk?.unit ?? '')
  const [step, setStep] = useState(String(nawyk?.step ?? 1))
  const [icon, setIcon] = useState(nawyk?.icon ?? 'heart')
  const [pora, setPora] = useState<Pora>(nawyk?.part_of_day ?? 'dzien')
  const [dni, setDni] = useState(nawyk?.weekdays ?? [1, 2, 3, 4, 5, 6, 7])

  async function wyslij(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const ilosc = kind === 'amount'
    const ok = await onZapisz({
      name: name.trim(),
      kind,
      target: ilosc ? liczba(target, 1) : 1,
      unit: ilosc ? unit.trim() || null : null,
      step: ilosc ? liczba(step, 1) : 1,
      icon,
      part_of_day: pora,
      weekdays: dni,
      position: nawyk?.position ?? pozycja,
      active: nawyk?.active ?? true,
    })
    if (ok && !nawyk) setName('')
  }

  return (
    <form onSubmit={wyslij} data-nie-ciagnij className="mt-2 space-y-2 text-xs text-muted">
      <label className="block">
        Nazwa
        <input required value={name} onChange={(e) => setName(e.target.value)} className={pole} />
      </label>
      {!nawyk && (
        <label className="block">
          Typ
          <select value={kind} onChange={(e) => setKind(e.target.value as Nawyk['kind'])} className={pole}>
            <option value="check">Odhaczany</option>
            <option value="amount">Ilość do celu</option>
          </select>
        </label>
      )}
      {kind === 'amount' && (
        <div className="grid grid-cols-3 gap-2">
          <label>
            Cel
            <input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} className={pole} />
          </label>
          <label>
            Jednostka
            <input value={unit} onChange={(e) => setUnit(e.target.value)} className={pole} />
          </label>
          <label>
            Krok
            <input inputMode="decimal" value={step} onChange={(e) => setStep(e.target.value)} className={pole} />
          </label>
        </div>
      )}
      <label className="block">
        Pora dnia
        <select value={pora} onChange={(e) => setPora(e.target.value as Pora)} className={pole}>
          {pory.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nazwa}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-1" role="group" aria-label="Dni tygodnia">
        {DNI.map((d, i) => (
          <button
            key={d}
            type="button"
            aria-pressed={dni.includes(i + 1)}
            onClick={() => setDni(dni.includes(i + 1) ? dni.filter((x) => x !== i + 1) : [...dni, i + 1].sort())}
            className={`flex-1 cursor-pointer rounded-lg py-1.5 ${dni.includes(i + 1) ? 'bg-accent text-white' : 'bg-shell'}`}
          >
            {d}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Ikona">
        {Object.entries(ikony).map(([id, Ikona]) => (
          <button
            key={id}
            type="button"
            aria-label={id}
            aria-pressed={icon === id}
            onClick={() => setIcon(id)}
            className={`cursor-pointer rounded-lg p-2 ${icon === id ? 'bg-accent text-white' : 'bg-shell'}`}
          >
            <Ikona size={14} />
          </button>
        ))}
      </div>
      <button type="submit" className="w-full cursor-pointer rounded-full bg-linear-to-r from-accent to-accent-2 py-2 font-medium text-white">
        {nawyk ? 'Zapisz' : 'Dodaj nawyk'}
      </button>
    </form>
  )
}

function Wiersz({
  nawyk,
  otwarty,
  onOtworz,
  onPusc,
  zapisz,
}: {
  nawyk: Nawyk
  otwarty: boolean
  onOtworz: () => void
  onPusc: () => void
  zapisz: (akcja: () => Promise<unknown>) => Promise<boolean>
}) {
  const uchwyt = useDragControls()
  return (
    <Reorder.Item value={nawyk} dragListener={false} dragControls={uchwyt} onDragEnd={onPusc} className="rounded-2xl border border-line bg-shell p-2.5">
      <div className="flex items-center gap-2">
        <span
          data-nie-ciagnij
          onPointerDown={(e) => uchwyt.start(e)}
          className="cursor-grab touch-none p-1 text-muted"
          aria-label={`Przeciągnij: ${nawyk.name}`}
        >
          <GripVertical size={14} />
        </span>
        <span className={`min-w-0 flex-1 truncate text-[13px] ${nawyk.active ? '' : 'text-muted'}`}>{nawyk.name}</span>
        <button type="button" onClick={onOtworz} aria-label={`Edytuj: ${nawyk.name}`} aria-expanded={otwarty} className="cursor-pointer p-1 text-muted hover:text-ink">
          <Pencil size={14} />
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={nawyk.active}
          aria-label={`Włączony: ${nawyk.name}`}
          onClick={() => zapisz(() => zmienNawyk(nawyk.id, { active: !nawyk.active }))}
          className={`h-5 w-9 shrink-0 cursor-pointer rounded-full p-0.5 ${nawyk.active ? 'bg-accent' : 'bg-white/15'}`}
        >
          <span className={`block size-4 rounded-full bg-white transition-transform ${nawyk.active ? 'translate-x-4' : ''}`} />
        </button>
      </div>
      {otwarty && (
        <Formularz nawyk={nawyk} pozycja={nawyk.position} onZapisz={(d) => zapisz(() => zmienNawyk(nawyk.id, d))} />
      )}
    </Reorder.Item>
  )
}

export default function Edycja({
  nawyki,
  zapisz,
}: {
  nawyki: Nawyk[]
  zapisz: (akcja: () => Promise<unknown>) => Promise<boolean>
}) {
  const [lista, setLista] = useState(nawyki)
  const [otwarty, setOtwarty] = useState('')
  const [nowy, setNowy] = useState(false)
  useEffect(() => setLista(nawyki), [nawyki])

  const zapiszKolejnosc = () =>
    zapisz(() =>
      Promise.all(lista.map((n, i) => (n.position === i + 1 ? null : zmienNawyk(n.id, { position: i + 1 })))),
    )

  return (
    <>
      <Reorder.Group axis="y" values={lista} onReorder={setLista} className="space-y-1.5">
        {lista.map((n) => (
          <Wiersz
            key={n.id}
            nawyk={n}
            otwarty={otwarty === n.id}
            onOtworz={() => setOtwarty(otwarty === n.id ? '' : n.id)}
            onPusc={zapiszKolejnosc}
            zapisz={zapisz}
          />
        ))}
      </Reorder.Group>
      <button type="button" onClick={() => setNowy(!nowy)} aria-expanded={nowy} className="mt-3 cursor-pointer text-xs text-accent-2">
        + Własny nawyk
      </button>
      {nowy && (
        <Formularz
          pozycja={Math.max(0, ...nawyki.map((n) => n.position)) + 1}
          onZapisz={(d) => zapisz(() => dodajNawyk(d))}
        />
      )}
    </>
  )
}
