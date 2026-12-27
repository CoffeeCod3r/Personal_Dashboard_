import { MotionConfig } from 'framer-motion'
import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Splash from './components/motion/Splash'
import { SplashContext } from './components/motion/ustawienia'
import Tlo from './components/three-d/Tlo'
import { useEfekty } from './components/three-d/efekty'
import { useSession } from './lib/auth'
import { strony } from './nav'
import CelStrona from './pages/Cel'
import Cele from './pages/Cele'
import Dlugi from './pages/Dlugi'
import Finanse from './pages/Finanse'
import Login from './pages/Login'
import Natalia from './pages/Natalia'
import Pomysly from './pages/Pomysly'
import Pulpit from './pages/Pulpit'
import Tydzien from './pages/Tydzien'
import Ustawienia from './pages/Ustawienia'
import Dziennik from './pages/Dziennik'
import Zdrowie from './pages/Zdrowie'

const gotowe: Record<string, ReactNode> = {
  '/': <Pulpit />,
  '/cele': <Cele />,
  '/pomysly': <Pomysly />,
  '/finanse': <Finanse />,
  '/dlugi': <Dlugi />,
  '/tydzien': <Tydzien />,
  '/zdrowie': <Zdrowie />,
  '/natalia': <Natalia />,
  '/dziennik': <Dziennik />,
}

/** Ekran startowy raz na sesję: 0,9 s z logo, potem 0,3 s przelotu. */
function useSplash() {
  const [faza, setFaza] = useState<'start' | 'lot' | 'koniec'>(() =>
    sessionStorage.getItem('splash') ? 'koniec' : 'start',
  )
  useEffect(() => {
    if (faza === 'koniec') return
    const t = setTimeout(
      () => {
        sessionStorage.setItem('splash', '1')
        setFaza(faza === 'start' ? 'lot' : 'koniec')
      },
      faza === 'start' ? 900 : 300,
    )
    return () => clearTimeout(t)
  }, [faza])
  return faza
}

export default function App() {
  const session = useSession()
  const faza = useSplash()
  const { trzyD } = useEfekty()
  // po poprawnym haśle ekran logowania zostaje jeszcze na chwilę na animację
  const [odblokowanie, setOdblokowanie] = useState(false)

  let tresc: ReactNode = null
  if (session === undefined) tresc = null
  else if (!session || odblokowanie) tresc = <Login onOdblokowanie={setOdblokowanie} />
  else tresc = <Trasy email={session.user.email ?? ''} />

  return (
    <MotionConfig reducedMotion={trzyD ? 'user' : 'always'}>
      <Tlo />
      <SplashContext value={{ trwa: faza !== 'koniec', logoWSplashu: faza === 'start' }}>
        {tresc}
        {faza !== 'koniec' && <Splash lot={faza === 'lot'} />}
      </SplashContext>
    </MotionConfig>
  )
}

function Trasy({ email }: { email: string }) {
  return (
    <Routes>
      <Route element={<Layout email={email} />}>
        {strony.map((s) => (
          <Route
            key={s.sciezka}
            path={s.sciezka}
            element={gotowe[s.sciezka]}
          />
        ))}
        <Route path="/cele/:nr" element={<CelStrona />} />
        <Route path="/ustawienia" element={<Ustawienia />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
