import { motion } from 'framer-motion'
import { Coins, Landmark, Wallet } from 'lucide-react'
import { useCallback, useContext, useEffect, useState } from 'react'
import Szkielet from '../components/motion/Szkielet'
import { karta, kaskada, SplashContext } from '../components/motion/ustawienia'
import KartaEnergii from '../components/energia/KartaEnergii'
import KartaMatury from '../components/matura/KartaMatury'
import Card3D from '../components/three-d/Card3D'
import KulaRoku from '../components/three-d/KulaRoku'
import MalaKarta from '../components/pulpit/MalaKarta'
import PostepMiesiaca from '../components/pulpit/PostepMiesiaca'
import { NastepnyKamien, OdAgentow, OstatniaAktywnosc, TwojeCele } from '../components/pulpit/PrawaKolumna'
import Treningi from '../components/pulpit/Treningi'
import TaskBoard from '../components/TaskBoard'
import { pobierzCele, podmienCel, wszystkie, type Cel } from '../lib/goals'
import {
  miesiac,
  pobierzDniZadan,
  pobierzPulpit,
  suma,
  sumyDzienne,
  zmianaProcent,
  type DanePulpitu,
  type TypWpisu,
} from '../lib/pulpit'
import { useZadania } from '../lib/useZadania'

/** Narastająco, tylko do dzisiejszego dnia. */
function narastajaco(dzienne: number[]) {
  let s = 0
  return dzienne.slice(0, new Date().getDate()).map((v) => (s += v))
}

export default function Pulpit() {
  const [dane, setDane] = useState<DanePulpitu | null>(null)
  const [cele, setCele] = useState<Cel[]>([])
  const [dniZadan, setDniZadan] = useState<string[]>([])
  const [blad, setBlad] = useState('')
  const { trwa: splash } = useContext(SplashContext)

  const podmien = useCallback(
    (nowy: Cel) => setCele((l) => podmienCel(l, nowy)),
    [],
  )
  const stan = useZadania(podmien)

  const pobierz = useCallback(() => {
    setBlad('')
    Promise.all([pobierzPulpit(), pobierzCele()])
      .then(([d, c]) => {
        setDane(d)
        setCele(c)
      })
      .catch((e: Error) => setBlad(e.message))
  }, [])

  useEffect(pobierz, [pobierz])

  // Po każdym odhaczeniu odświeżamy kropki na dużym wykresie.
  useEffect(() => {
    pobierzDniZadan()
      .then(setDniZadan)
      .catch((e: Error) => setBlad(e.message))
  }, [stan.odhaczenia])

  // czekamy też na koniec splasha, żeby wejście pulpitu było widać
  if (!dane || splash) {
    return blad ? (
      <p role="alert" className="text-xs text-minus">
        {blad}{' '}
        <button type="button" onClick={pobierz} className="cursor-pointer text-ink underline">
          Spróbuj ponownie
        </button>
      </p>
    ) : (
      <Szkielet ile={4} />
    )
  }

  const sumy = (ile: number, typy: TypWpisu[]) => sumyDzienne(dane.wpisy, miesiac(ile), typy)
  const zarobione = sumy(0, ['wyplata', 'dorobek'])
  const dorobek = sumy(0, ['dorobek'])
  const dlug = cele.find((c) => c.nr === 1)
  const splaty = sumy(0, ['splata']).slice(0, new Date().getDate())
  // saldo z kolejnych dni = obecne + to, co spłacono później
  const saldo = dlug
    ? splaty.map((_, i) => Number(dlug.current_value) + suma(splaty.slice(i + 1)))
    : []
  const dlugRosnie = !!dlug && Number(dlug.current_value) > Number(dlug.start_value)

  const dniZrobione = [
    ...dniZadan,
    ...dane.treningi,
    ...dane.randki,
    ...dane.wpisy.filter((w) => w.type === 'dorobek').map((w) => w.date),
  ]

  return (
    <motion.div
      variants={kaskada}
      initial="ukryta"
      animate="widoczna"
      className="grid items-start gap-4 lg:grid-cols-3"
    >
      {blad && (
        <p role="alert" className="text-xs text-minus lg:col-span-3">
          {blad}
        </p>
      )}

      <div className="min-w-0 space-y-4 lg:col-span-2">
        <PostepMiesiaca wpisy={dane.wpisy} dniZrobione={dniZrobione} />

        <div className="grid gap-4 sm:grid-cols-3">
          <MalaKarta
            Ikona={Wallet}
            tytul="Zarobione w tym miesiącu"
            kwota={suma(zarobione) > 0 ? suma(zarobione) : null}
            punkty={narastajaco(zarobione)}
            procent={zmianaProcent(suma(zarobione), suma(sumy(-1, ['wyplata', 'dorobek'])))}
            opis={suma(zarobione) > 0 ? 'wypłata i dorobek' : 'Wpisz wypłatę, a zobaczysz ją tutaj.'}
          />
          <MalaKarta
            Ikona={Coins}
            tytul="Dorobione poza pracą"
            kwota={suma(dorobek) > 0 ? suma(dorobek) : null}
            punkty={narastajaco(dorobek)}
            procent={zmianaProcent(suma(dorobek), suma(sumy(-1, ['dorobek'])))}
            opis={suma(dorobek) > 0 ? 'zlecenia i sprzedaż' : 'Pierwszy dorobek jeszcze przed Tobą.'}
          />
          <MalaKarta
            Ikona={Landmark}
            tytul="Zostało długu"
            kwota={dlug ? Number(dlug.current_value) : null}
            punkty={saldo}
            czerwona={dlugRosnie}
            opis={dlug ? (dlugRosnie ? 'więcej niż na starcie' : 'cel: 0 zł') : 'Brak celu nr 1.'}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Treningi daty={dane.treningi} naTydzien={dane.naTydzien} className="md:col-span-2" />
          <Card3D cel={dlug} />
        </div>
      </div>

      <div className="min-w-0 space-y-4">
        <KartaEnergii />
        <motion.div variants={karta}>
          <TaskBoard stan={stan} cele={wszystkie(cele)} />
        </motion.div>
      </div>

      {/* mniejsze karty: układają się w kolumny bez dziur, niezależnie od ich wysokości */}
      <div className="min-w-0 gap-4 sm:columns-2 lg:col-span-3 lg:columns-3 [&>*]:mb-4 [&>*]:break-inside-avoid">
        <TwojeCele cele={cele} />
        <KulaRoku />
        <KartaMatury />
        <NastepnyKamien kamienie={dane.kamienie} cele={wszystkie(cele)} />
        <OstatniaAktywnosc wpisy={dane.ostatnie} />
        <OdAgentow notatki={dane.notatki} />
      </div>
    </motion.div>
  )
}
