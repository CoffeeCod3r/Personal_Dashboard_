import { CreditCard, Target, Wifi } from 'lucide-react'
import { dniDo } from '../../lib/date'
import Karta from './Karta'

export default function KartaCele() {
  const dni = Math.max(0, dniDo('2027-11-25'))
  return (
    <Karta Ikona={CreditCard} tytul="Karta Cele 2027" wyrozniona>
      <div className="flex flex-1 items-center justify-center">
        <div className="flex aspect-[1.586] w-full max-w-64 flex-col justify-between rounded-xl bg-linear-to-br from-[#4c1d95] via-accent to-accent-2 p-4 shadow-[0_18px_40px_-15px_rgb(139_92_246/0.8)]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold">
              <Target size={14} />
              Cele 2027
            </span>
            <Wifi size={14} className="rotate-90" />
          </div>
          <div>
            <p className="text-2xl font-semibold">{dni} dni</p>
            <p className="text-[11px] text-white/75">do końca spłat</p>
          </div>
          <div className="flex justify-between text-xs">
            <span>Michał</span>
            <span>25.11.2027</span>
          </div>
        </div>
      </div>
    </Karta>
  )
}
