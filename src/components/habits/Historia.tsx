import { najdluzszaSeria, przesun, wartosc, zaplanowany, type Logi, type Nawyk } from '../../lib/habits'

export default function Historia({ nawyki, logi, dzis }: { nawyki: Nawyk[]; logi: Logi; dzis: string }) {
  const daty = Array.from({ length: 30 }, (_, i) => przesun(dzis, i - 29))
  return (
    <ul className="space-y-4">
      {nawyki.map((n) => (
        <li key={n.id}>
          <p className="mb-1.5 flex justify-between gap-2 text-[13px]">
            <span className="truncate">{n.name}</span>
            <span className="text-[11px] whitespace-nowrap text-muted">najdłuższa seria: {najdluzszaSeria(logi, n, dzis)}</span>
          </p>
          <div className="grid grid-cols-10 gap-1.5">
            {daty.map((d) => {
              const czesc = Math.min(1, wartosc(logi, n, d) / (n.kind === 'check' ? 1 : n.target))
              return (
                <span
                  key={d}
                  title={`${d.slice(8)}.${d.slice(5, 7)}: ${Math.round(czesc * 100)}%`}
                  className="aspect-square rounded-full"
                  style={{
                    background: czesc > 0 ? '#a855f7' : zaplanowany(n, d) ? 'rgb(255 255 255 / 0.1)' : 'rgb(255 255 255 / 0.03)',
                    opacity: czesc > 0 && czesc < 1 ? 0.25 + czesc * 0.5 : 1,
                  }}
                />
              )
            })}
          </div>
        </li>
      ))}
      {!nawyki.length && <li className="text-xs text-muted">Włącz nawyk, żeby zobaczyć historię.</li>}
    </ul>
  )
}
