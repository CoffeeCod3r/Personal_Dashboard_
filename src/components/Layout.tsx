import { AnimatePresence, motion } from 'framer-motion'
import { Ellipsis, LogOut, Plus, Settings, Target } from 'lucide-react'
import { useCallback, useContext, useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { dataPoPolsku, numerTygodnia } from '../lib/date'
import { supabase } from '../lib/supabase'
import { strony } from '../nav'
import Logo from './motion/Logo'
import PageTransition from './motion/PageTransition'
import Ptaszek from './motion/Ptaszek'
import UnlockBadge from './motion/UnlockBadge'
import { EASE, SplashContext } from './motion/ustawienia'
import OknoPomyslu from './OknoPomyslu'

// Na telefonie: 4 pierwsze strony w dolnym menu, reszta pod „Więcej”.
const glowne = strony.slice(0, 4)
const reszta = strony.slice(4)

const dolnaPozycja = 'flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px]'

export default function Layout({ email }: { email: string }) {
  const [menuKonta, setMenuKonta] = useState(false)
  const [wiecej, setWiecej] = useState(false)
  const [pomysl, setPomysl] = useState(false)
  const [zapisano, setZapisano] = useState(false)
  const zamknijPomysl = useCallback(() => setPomysl(false), [])
  const potwierdz = useCallback(() => setZapisano(true), [])
  const { pathname } = useLocation()
  const dzis = new Date()
  const wWiecej = reszta.some((s) => s.sciezka === pathname)
  const { logoWSplashu } = useContext(SplashContext)

  useEffect(() => {
    setMenuKonta(false)
    setWiecej(false)
  }, [pathname])

  useEffect(() => {
    if (!zapisano) return
    const t = setTimeout(() => setZapisano(false), 2500)
    return () => clearTimeout(t)
  }, [zapisano])

  return (
    <div className="min-h-screen md:p-6">
      <div className="mx-auto min-h-screen max-w-7xl bg-shell pb-24 md:min-h-[calc(100vh-3rem)] md:rounded-3xl md:border md:border-line md:pb-6">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line px-4 py-4 md:px-6">
          {/* dopóki trwa splash, trzymamy tylko puste miejsce na logo */}
          <Link to="/" aria-label="Cele 2027" className="min-h-7 min-w-31">
            {!logoWSplashu && <Logo />}
          </Link>

          {/* Węższy ekran: zakładki w drugim wierszu. Szeroki: w jednej linii z logo. */}
          <nav className="order-last hidden w-full gap-1.5 overflow-x-auto md:flex xl:order-none xl:w-auto xl:flex-1">
            {strony.map(({ sciezka, nazwa, Ikona }) => (
              <NavLink
                key={sciezka}
                to={sciezka}
                end
                className={({ isActive }) =>
                  `relative flex shrink-0 items-center rounded-full bg-card px-3 py-2 text-xs whitespace-nowrap ${
                    isActive ? 'text-white' : 'text-muted hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="pigulka"
                        className="absolute inset-0 rounded-full bg-linear-to-r from-accent to-accent-2"
                        transition={{ duration: 0.3, ease: EASE }}
                      />
                    )}
                    <span className="relative flex items-center gap-1.5">
                      <Ikona size={14} />
                      {nazwa}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Link
              to="/cele"
              className="flex items-center gap-1.5 rounded-full border border-accent/50 px-3 py-2 text-xs whitespace-nowrap hover:bg-accent/15"
            >
              <Target size={14} />
              Postęp celów
            </Link>
            <button
              type="button"
              onClick={() => setPomysl(true)}
              className="hidden cursor-pointer items-center gap-1 rounded-full bg-linear-to-r from-accent to-accent-2 px-3 py-2 text-xs font-medium whitespace-nowrap md:flex"
            >
              <Plus size={14} />
              Pomysł
            </button>
            <button
              type="button"
              disabled
              title="Ustawienia – wkrótce"
              aria-label="Ustawienia (wkrótce)"
              className="rounded-full bg-card p-2 text-muted"
            >
              <Settings size={16} />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuKonta((v) => !v)}
                aria-label="Konto"
                aria-expanded={menuKonta}
                className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-linear-to-br from-accent to-accent-2 text-sm font-semibold"
              >
                M
              </button>
              {menuKonta && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuKonta(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-56 rounded-2xl border border-white/10 bg-card p-2">
                    <p className="truncate px-2 py-1 text-[11px] text-muted">{email}</p>
                    <button
                      type="button"
                      onClick={() => supabase.auth.signOut()}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2 py-2 text-xs hover:bg-white/5"
                    >
                      <LogOut size={14} />
                      Wyloguj
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <div className="px-4 pt-6 md:px-6">
          <p className="text-xl font-semibold">Cześć Michał</p>
          <p className="mt-0.5 text-xs text-muted first-letter:uppercase">
            {dataPoPolsku(dzis)} · tydzień {numerTygodnia(dzis)}
          </p>
          <main className="pt-6">
            <PageTransition />
          </main>
        </div>
      </div>

      {/* Telefon: pływający przycisk nad dolnym menu */}
      <button
        type="button"
        onClick={() => setPomysl(true)}
        aria-label="Nowy pomysł"
        className="fixed right-4 bottom-20 z-20 flex size-13 cursor-pointer items-center justify-center rounded-full bg-linear-to-br from-accent to-accent-2 shadow-[0_8px_30px_-5px_rgb(139_92_246/0.8)] md:hidden"
      >
        <Plus size={24} />
      </button>

      {pomysl && <OknoPomyslu onZamknij={zamknijPomysl} onZapisano={potwierdz} />}
      <AnimatePresence>
        {zapisano && (
          <motion.p
            role="status"
            className="fixed top-4 right-4 z-50 flex items-center gap-2 rounded-full border border-plus/30 bg-card px-4 py-2 text-xs text-plus"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE }}
          >
            <Ptaszek />
            Zapisano
          </motion.p>
        )}
      </AnimatePresence>
      <UnlockBadge />

      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-card md:hidden">
        {glowne.map(({ sciezka, nazwa, Ikona }) => (
          <NavLink
            key={sciezka}
            to={sciezka}
            end
            onClick={() => setWiecej(false)}
            className={({ isActive }) =>
              `relative ${dolnaPozycja} ${isActive ? 'text-accent-2' : 'text-muted'}`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="pigulka-dol"
                    className="absolute inset-x-2 inset-y-1 rounded-2xl bg-accent/15"
                    transition={{ duration: 0.3, ease: EASE }}
                  />
                )}
                <Ikona size={20} />
                {nazwa}
              </>
            )}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setWiecej((v) => !v)}
          aria-expanded={wiecej}
          className={`${dolnaPozycja} cursor-pointer ${wiecej || wWiecej ? 'text-accent-2' : 'text-muted'}`}
        >
          <Ellipsis size={20} />
          Więcej
        </button>

        {wiecej && (
          <div className="absolute right-2 bottom-full mb-2 w-48 rounded-2xl border border-white/10 bg-card p-2">
            {reszta.map(({ sciezka, nazwa, Ikona }) => (
              <NavLink
                key={sciezka}
                to={sciezka}
                onClick={() => setWiecej(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm ${
                    isActive ? 'bg-accent/20 text-ink' : 'text-muted'
                  }`
                }
              >
                <Ikona size={16} />
                {nazwa}
              </NavLink>
            ))}
          </div>
        )}
      </nav>
    </div>
  )
}
