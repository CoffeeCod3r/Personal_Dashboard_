/** Płomień serii: migocze i rośnie razem z serią. */
export default function Plomien({ dni }: { dni: number }) {
  const bok = 12 + Math.min(dni, 16) / 2
  return (
    <svg viewBox="0 0 16 20" width={bok * 0.8} height={bok} aria-hidden="true" className="plomien shrink-0">
      <path d="M8 0c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-5 3-6 0 2 1 3 2 3C5 6 7 3 8 0z" fill="#f97316" />
      <path d="M8 9c0 3 3 4 3 7a3 3 0 0 1-6 0c0-2 2-4 3-7z" fill="#fde047" />
    </svg>
  )
}
