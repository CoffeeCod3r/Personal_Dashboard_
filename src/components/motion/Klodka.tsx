import { motion } from 'framer-motion'

export default function Klodka({ otwarta }: { otwarta: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="overflow-visible"
      aria-hidden="true"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <motion.path
        d="M7 11V7a5 5 0 0 1 10 0v4"
        style={{ originX: 1, originY: 1 }}
        animate={otwarta ? { y: -3, rotate: 28 } : { y: 0, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 12 }}
      />
    </svg>
  )
}
