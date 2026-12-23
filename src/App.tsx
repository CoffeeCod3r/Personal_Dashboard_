import { Target } from 'lucide-react'
import { Route, Routes } from 'react-router-dom'

function Start() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="rounded-2xl border border-line bg-card p-8 text-center">
        <Target className="mx-auto mb-3 text-accent" size={28} />
        <h1 className="text-2xl font-semibold">Cele 2027</h1>
        <p className="mt-1 text-xs text-muted">Projekt działa. Zażółć gęślą jaźń.</p>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="*" element={<Start />} />
    </Routes>
  )
}
