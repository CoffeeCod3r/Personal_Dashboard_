import { useCallback, useEffect, useState } from 'react'
import { pigulkaFiltra } from '../components/cel/Materialy'
import Szkice from '../components/dziennik/Szkice'
import Wpisy from '../components/dziennik/Wpisy'
import Szkielet from '../components/motion/Szkielet'
import { pobierzSzkice, pobierzWpisy, type Szkic, type WpisDziennika } from '../lib/journal'

export default function Dziennik() {
  const [wpisy, setWpisy] = useState<WpisDziennika[] | null>(null)
  const [szkice, setSzkice] = useState<Szkic[]>([])
  const [zakladka, setZakladka] = useState<'wpisy' | 'szkice'>('wpisy')
  const [blad, setBlad] = useState('')

  const odswiez = useCallback(() => {
    Promise.all([pobierzWpisy(), pobierzSzkice()])
      .then(([w, s]) => {
        setWpisy(w)
        setSzkice(s)
      })
      .catch((e: Error) => setBlad(e.message))
  }, [])
  useEffect(odswiez, [odswiez])

  const czeka = szkice.filter((s) => s.status === 'szkic').length

  function pokazWpis(id: string) {
    setZakladka('wpisy')
    setTimeout(() => document.getElementById(`wpis-${id}`)?.scrollIntoView({ block: 'center' }), 100)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold">Dziennik</h1>
      <div role="tablist" className="flex gap-1.5">
        {(['wpisy', 'szkice'] as const).map((z) => (
          <button key={z} type="button" role="tab" aria-selected={zakladka === z} onClick={() => setZakladka(z)} className={pigulkaFiltra(zakladka === z)}>
            {z === 'wpisy' ? 'Wpisy' : `Szkice postów${czeka ? ` · ${czeka}` : ''}`}
          </button>
        ))}
      </div>
      {blad && (
        <p role="alert" className="text-xs text-minus">
          {blad}
        </p>
      )}
      {!wpisy ? (
        !blad && <Szkielet ile={3} />
      ) : zakladka === 'wpisy' ? (
        <Wpisy wpisy={wpisy} odswiez={odswiez} onBlad={setBlad} />
      ) : (
        <Szkice szkice={szkice} wpisy={wpisy} odswiez={odswiez} onBlad={setBlad} pokazWpis={pokazWpis} />
      )}
    </div>
  )
}
