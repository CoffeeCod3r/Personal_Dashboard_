export default function PasekPostepu({ wartosc }: { wartosc: number }) {
  const procent = Math.round(wartosc * 100)
  return (
    <div className="flex items-center gap-3">
      <div
        role="progressbar"
        aria-valuenow={procent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"
      >
        <div
          className="h-full rounded-full bg-linear-to-r from-accent to-accent-2"
          style={{ width: `${wartosc * 100}%` }}
        />
      </div>
      <span className="w-9 text-right text-[11px] text-muted">{procent}%</span>
    </div>
  )
}
