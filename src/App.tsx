import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { useSession } from './lib/auth'
import { strony } from './nav'
import Cele from './pages/Cele'
import Pomysly from './pages/Pomysly'
import Pulpit from './pages/Pulpit'
import Tydzien from './pages/Tydzien'
import Login from './pages/Login'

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
            element={
              s.sciezka === '/' ? (
                <Pulpit />
              ) : s.sciezka === '/cele' ? (
                <Cele />
              ) : s.sciezka === '/pomysly' ? (
                <Pomysly />
              ) : s.sciezka === '/tydzien' ? (
                <Tydzien />
              ) : (
                <h1 className="text-2xl font-semibold">{s.nazwa}</h1>
              )
            }
          />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
