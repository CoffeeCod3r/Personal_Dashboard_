import DrawPath from './DrawPath'

export default function Ptaszek({ rozmiar = 13 }: { rozmiar?: number }) {
  return (
    <svg
      width={rozmiar}
      height={rozmiar}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <DrawPath d="M20 6 9 17l-5-5" czas={0.3} />
    </svg>
  )
}
