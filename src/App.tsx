import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { useSession } from './lib/auth'
import { strony } from './nav'
import Cele from './pages/Cele'
import Dlugi from './pages/Dlugi'
import Finanse from './pages/Finanse'
import Login from './pages/Login'
import Natalia from './pages/Natalia'
import Pomysly from './pages/Pomysly'
import Pulpit from './pages/Pulpit'
import Tydzien from './pages/Tydzien'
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
}

export default function App() {
  const session = useSession()

  if (session === undefined) {
    return <p className="p-8 text-center text-xs text-muted">Ładowanie…</p>
  }
  if (!session) return <Login />

  return (
    <Routes>
      <Route element={<Layout email={session.user.email ?? ''} />}>
        {strony.map((s) => (
          <Route
            key={s.sciezka}
            path={s.sciezka}
            element={gotowe[s.sciezka]}
          />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
