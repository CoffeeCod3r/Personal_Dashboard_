import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { Temat } from '../../lib/matura'
import { promptDoNauki } from '../../lib/tematy'

export default function UczZClaude({ temat }: { temat: Temat }) {
  const [komunikat, setKomunikat] = useState('')

  function kliknij() {
    // kopiowanie i nowa karta muszą ruszyć od razu w kliknięciu
    const kopia = navigator.clipboard?.writeText(promptDoNauki(temat)) ?? Promise.reject()
    window.open('https://claude.ai/new', '_blank', 'noopener,noreferrer')
    kopia
      .then(() => setKomunikat('Prompt skopiowany – wklej w Claude'))
      .catch(() => setKomunikat('Nie udało się skopiować promptu.'))
      .finally(() => setTimeout(() => setKomunikat(''), 4000))
  }

  return (
    <span className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={kliknij}
        className="flex cursor-pointer items-center gap-1 rounded-full border border-accent/50 px-2.5 py-1 text-[10px] hover:bg-accent/15"
      >
        <Sparkles size={11} />
        Ucz się z Claude
      </button>
      <span role="status" className="text-[10px] text-accent-2">
        {komunikat}
      </span>
    </span>
  )
}
