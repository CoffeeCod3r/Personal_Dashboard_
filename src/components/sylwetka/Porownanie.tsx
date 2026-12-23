import { useState } from 'react'
import { krotkaData } from '../../lib/date'
import { nazwyPoz, type Poza, type Zdjecie } from '../../lib/photos'
import { pole } from '../trening/KartaCwiczenia'

const liczba = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 })
const dniMiedzy = (a: string, b: string) => Math.round(Math.abs(Date.parse(b) - Date.parse(a)) / 86_400_000)

const pigulka = (aktywna: boolean) =>
  `cursor-pointer rounded-full px-3 py-1.5 text-[11px] ${
    aktywna ? 'bg-linear-to-r from-accent to-accent-2 text-white' : 'bg-shell text-muted'
  }`

/** Dwa zdjęcia tej samej pozy: obok siebie albo suwak przed/po. */
export default function Porownanie({ zdjecia }: { zdjecia: Zdjecie[] }) {
  const [poza, setPoza] = useState<Poza>(zdjecia[0]?.pose ?? 'przod')
  const [przedId, setPrzedId] = useState('')
  const [poId, setPoId] = useState('')
  const [suwak, setSuwak] = useState(true)
  const [miejsce, setMiejsce] = useState(50)

  // od najstarszego
  const lista = zdjecia.filter((z) => z.pose === poza).reverse()
  const przed = lista.find((z) => z.id === przedId) ?? lista[0]
  const po = lista.find((z) => z.id === poId) ?? lista.at(-1)
  const roznica =
    przed?.weight_kg != null && po?.weight_kg != null
      ? Math.round((Number(po.weight_kg) - Number(przed.weight_kg)) * 10) / 10
      : null

  const opis = (z: Zdjecie) =>
    `${krotkaData(z.date)}${z.weight_kg != null ? ` · ${liczba.format(Number(z.weight_kg))} kg` : ''}`
  const wybor = (etykieta: string, wartosc: string, ustaw: (v: string) => void) => (
    <label className="min-w-0 flex-1">
      {etykieta}
      <select value={wartosc} onChange={(e) => ustaw(e.target.value)} className={pole}>
        {lista.map((z) => (
          <option key={z.id} value={z.id}>
            {opis(z)}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-between gap-2">
        <div className="flex gap-1.5">
          {(Object.keys(nazwyPoz) as Poza[]).map((p) => (
            <button key={p} type="button" aria-pressed={poza === p} onClick={() => setPoza(p)} className={pigulka(poza === p)}>
              {nazwyPoz[p]}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5">
          <button type="button" aria-pressed={suwak} onClick={() => setSuwak(true)} className={pigulka(suwak)}>
            Suwak
          </button>
          <button type="button" aria-pressed={!suwak} onClick={() => setSuwak(false)} className={pigulka(!suwak)}>
            Obok siebie
          </button>
        </div>
      </div>

      {lista.length < 2 || !przed || !po ? (
        <p className="text-xs text-muted">Do porównania potrzebne są co najmniej dwa zdjęcia tej samej pozy.</p>
      ) : (
        <>
          <div className="flex flex-col gap-2 text-[11px] text-muted sm:flex-row">
            {wybor('Przed', przed.id, setPrzedId)}
            {wybor('Po', po.id, setPoId)}
          </div>
          <p className="text-center text-sm">
            {roznica !== null && `${roznica > 0 ? '+' : ''}${liczba.format(roznica)} kg · `}
            {dniMiedzy(przed.date, po.date)} dni między zdjęciami
          </p>

          {suwak ? (
            <div className="relative mx-auto aspect-[3/4] w-full max-w-md overflow-hidden rounded-2xl bg-shell select-none">
              <img src={po.url} alt={`Po: ${opis(po)}`} className="absolute inset-0 size-full object-cover" />
              <img
                src={przed.url}
                alt={`Przed: ${opis(przed)}`}
                className="absolute inset-0 size-full object-cover"
                style={{ clipPath: `inset(0 ${100 - miejsce}% 0 0)` }}
              />
              <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-accent-2" style={{ left: `${miejsce}%` }} />
              <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px]">Przed</span>
              <span className="absolute top-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px]">Po</span>
              {/* niewidzialny suwak na całym zdjęciu – działa też palcem */}
              <input
                type="range"
                min={0}
                max={100}
                value={miejsce}
                onChange={(e) => setMiejsce(Number(e.target.value))}
                aria-label="Suwak przed / po"
                className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {[przed, po].map((z, i) => (
                <figure key={i}>
                  <img src={z.url} alt={opis(z)} className="aspect-[3/4] w-full rounded-2xl object-cover" />
                  <figcaption className="mt-1 text-center text-[11px] text-muted">{opis(z)}</figcaption>
                </figure>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
