import { LoaderCircle, Target } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { supabase, supabaseSkonfigurowany } from '../lib/supabase'

const pole =
  'w-full rounded-xl border border-white/10 bg-shell px-3 py-2.5 text-sm text-ink outline-none focus:border-accent'

export default function Login() {
  const [email, setEmail] = useState('')
  const [haslo, setHaslo] = useState('')
  const [blad, setBlad] = useState('')
  const [trwa, setTrwa] = useState(false)

  async function zaloguj(e: FormEvent) {
    e.preventDefault()
    setBlad('')
    setTrwa(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password: haslo })
    setTrwa(false)
    if (!error) return
    setBlad(
      error.code === 'invalid_credentials'
        ? 'Nieprawidłowy e-mail lub hasło.'
        : 'Nie udało się zalogować. Sprawdź internet i spróbuj ponownie.',
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form
        onSubmit={zaloguj}
        className="w-full max-w-sm rounded-2xl border border-line bg-card p-8 shadow-[0_0_80px_-20px_rgb(139_92_246/0.55)]"
      >
        <div className="mb-6 text-center">
          <span className="mb-3 inline-flex rounded-xl bg-linear-to-br from-accent to-accent-2 p-2.5">
            <Target size={24} />
          </span>
          <h1 className="text-2xl font-semibold">Cele 2027</h1>
          <p className="mt-1 text-xs text-muted">Zaloguj się, żeby zobaczyć swój postęp</p>
        </div>

        <label className="mb-3 block text-xs text-muted">
          E-mail
          <input
            type="email"
            required
            autoFocus
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`${pole} mt-1`}
          />
        </label>
        <label className="mb-4 block text-xs text-muted">
          Hasło
          <input
            type="password"
            required
            autoComplete="current-password"
            value={haslo}
            onChange={(e) => setHaslo(e.target.value)}
            className={`${pole} mt-1`}
          />
        </label>

        {blad && (
          <p role="alert" className="mb-3 text-xs text-minus">
            {blad}
          </p>
        )}
        {!supabaseSkonfigurowany && (
          <p role="alert" className="mb-3 text-xs text-muted">
            Brak konfiguracji: utwórz plik .env na wzór .env.example i uruchom aplikację ponownie.
          </p>
        )}

        <button
          type="submit"
          disabled={trwa || !supabaseSkonfigurowany}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-linear-to-r from-accent to-accent-2 py-2.5 text-sm font-medium disabled:cursor-default disabled:opacity-50"
        >
          {trwa && <LoaderCircle size={16} className="animate-spin" />}
          Zaloguj się
        </button>
      </form>
    </main>
  )
}
