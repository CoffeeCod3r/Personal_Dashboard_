import type { Temat } from '../../lib/matura'
import { tempo } from '../../lib/tematy'

export default function Tempo({ tematy }: { tematy: Temat[] }) {
  const { planowane, roznica } = tempo(tematy)
  const tekst =
    roznica > 0 ? `+${roznica} przed planem` : roznica < 0 ? `−${-roznica} za planem` : planowane ? 'zgodnie z planem' : 'plan jeszcze nie ruszył'
  const kolor = roznica < 0 ? 'bg-minus/15 text-minus' : planowane || roznica > 0 ? 'bg-plus/15 text-plus' : 'bg-white/5 text-muted'
  return <span className={`rounded-full px-2.5 py-1 text-[11px] whitespace-nowrap ${kolor}`}>{tekst}</span>
}
