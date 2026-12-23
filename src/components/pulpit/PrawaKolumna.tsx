import {
  ArrowUp,
  Bot,
  ChevronRight,
  ExternalLink,
  Flag,
  History,
  ShoppingBag,
  Target,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { krotkaData, opisDni } from '../../lib/date'
import { postep, type Cel, type Kamien } from '../../lib/goals'
import type { Notatka, TypWpisu, Wpis } from '../../lib/pulpit'
import { etykietaCelu } from '../../lib/tasks'
import CountUp from '../motion/CountUp'
import { Liczba } from '../Wartosc'
import Karta from './Karta'
import Gauge3D from '../three-d/Gauge3D'

export function TwojeCele({ cele }: { cele: Cel[] }) {
  const srednia = cele.length ? cele.reduce((s, c) => s + postep(c), 0) / cele.length : 0
  const ukonczone = cele.filter((c) => postep(c) >= 1).length
  return (
    <Karta Ikona={Target} tytul="Twoje cele" wyrozniona>
      {cele.length === 0 ? (
        <p className="text-xs text-muted">Nie ma jeszcze celów.</p>
      ) : (
        <>
          <p className="text-center text-2xl font-semibold">
            <CountUp n={Math.round(srednia * 100)} />%
          </p>
          <div className="mx-auto w-full max-w-56">
            <Gauge3D wartosc={srednia} opis={`Średni postęp celów ${Math.round(srednia * 100)}%`} />
          </div>
          <ul className="mt-3 space-y-1">
            {cele.map((c) => (
              <li key={c.id}>
                <Link to={`/cele/${c.nr}`} className="flex items-center justify-between gap-3 rounded-xl bg-shell px-3 py-2 text-[11px] hover:text-accent-2">
                  <span className="min-w-0 truncate">{c.title}</span>
                  <span className="text-muted">{Math.round(postep(c) * 100)}%</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center justify-between text-[11px]">
            <span className="text-muted">
              {ukonczone === 0 ? 'Żaden cel jeszcze nieukończony' : `Ukończone cele: ${ukonczone}`}
            </span>
            <Link to="/cele" className="flex items-center gap-0.5 hover:text-accent-2">
              Zarządzaj celami
              <ChevronRight size={12} />
            </Link>
          </div>
        </>
      )}
    </Karta>
  )
}

const SEGMENTY = 20

export function NastepnyKamien({ kamienie, cele }: { kamienie: Kamien[]; cele: Cel[] }) {
  const [pierwszy, ...reszta] = kamienie
  const cel = cele.find((c) => c.id === pierwszy?.goal_id)
  return (
    <Karta Ikona={Flag} tytul="Następny kamień milowy">
      {!pierwszy ? (
        <p className="text-xs text-muted">Wszystkie kamienie odhaczone. Dodaj nowy przy celu.</p>
      ) : (
        <>
          <p className="text-[13px]">{pierwszy.title}</p>
          <p className="mt-0.5 text-[11px] text-muted">
            {pierwszy.due_date
              ? `${krotkaData(pierwszy.due_date)} · ${opisDni(pierwszy.due_date)}`
              : 'bez terminu'}
          </p>
          {cel && (
            <>
              <div className="mt-3 flex gap-[3px]" aria-hidden="true">
                {Array.from({ length: SEGMENTY }, (_, i) => (
                  <span
                    key={i}
                    className={`h-2 flex-1 rounded-[2px] ${
                      i < Math.round(postep(cel) * SEGMENTY) ? 'bg-accent' : 'bg-white/10'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-muted">
                {etykietaCelu(cel)}: {Math.round(postep(cel) * 100)}% celu
              </p>
            </>
          )}
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {reszta.slice(0, 3).map((k) => (
              <li key={k.id} className="rounded-full bg-shell px-2.5 py-1 text-[10px] text-muted">
                {k.title}
              </li>
            ))}
          </ul>
        </>
      )}
    </Karta>
  )
}

const typy: Record<TypWpisu, { nazwa: string; Ikona: typeof Wallet; przychod: boolean }> = {
  wyplata: { nazwa: 'Wypłata', Ikona: Wallet, przychod: true },
  dorobek: { nazwa: 'Dorobek', Ikona: ArrowUp, przychod: true },
  wydatek: { nazwa: 'Wydatek', Ikona: ShoppingBag, przychod: false },
  splata: { nazwa: 'Spłata', Ikona: ArrowUp, przychod: false },
}

export function OstatniaAktywnosc({ wpisy }: { wpisy: Wpis[] }) {
  return (
    <Karta Ikona={History} tytul="Ostatnia aktywność">
      {wpisy.length === 0 ? (
        <p className="text-xs text-muted">Tu pojawią się ostatnie wypłaty, wydatki i spłaty.</p>
      ) : (
        <ul className="divide-y divide-white/5">
          {wpisy.map((w) => {
            const { nazwa, Ikona, przychod } = typy[w.type]
            return (
              <li key={w.id} className="flex items-center gap-3 py-2.5">
                <span className="rounded-xl bg-shell p-2.5 text-accent-2">
                  <Ikona size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px]">{w.source || nazwa}</p>
                  <p className="text-[11px] text-muted">
                    {nazwa} · {krotkaData(w.date)}
                  </p>
                </div>
                <p className={`text-[13px] whitespace-nowrap ${przychod ? 'text-plus' : ''}`}>
                  {przychod ? '+' : ''}
                  <Liczba n={Number(w.amount)} zl /> zł
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </Karta>
  )
}

const kiedy = new Intl.DateTimeFormat('pl-PL', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export function OdAgentow({ notatki }: { notatki: Notatka[] }) {
  return (
    <Karta Ikona={Bot} tytul="Od agentów">
      {notatki.length === 0 ? (
        <p className="text-xs text-muted">Tu pojawią się notatki od agentów Muse.</p>
      ) : (
        <ul className="divide-y divide-white/5">
          {notatki.map((n) => (
            <li key={n.id} className="py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-[11px] font-medium text-accent-2">{n.agent}</p>
                <p className="text-[10px] whitespace-nowrap text-muted">
                  {kiedy.format(new Date(n.created_at))}
                </p>
              </div>
              <p className="line-clamp-4 text-[13px] break-words whitespace-pre-wrap">{n.content}</p>
              {/* tylko https – także dla wpisów dodanych poza funkcją */}
              {n.link?.startsWith('https://') && (
                <a
                  href={n.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex max-w-full items-center gap-1 text-[11px] text-muted hover:text-ink"
                >
                  <ExternalLink size={11} />
                  <span className="truncate">{n.link.slice(8)}</span>
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </Karta>
  )
}
