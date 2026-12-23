/** Pulsujące karty zamiast spinnera. */
export default function Szkielet({ ile = 3 }: { ile?: number }) {
  return (
    <div role="status" aria-label="Ładowanie" className="space-y-3">
      {Array.from({ length: ile }, (_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-2xl bg-[#1e1838]" />
      ))}
    </div>
  )
}
