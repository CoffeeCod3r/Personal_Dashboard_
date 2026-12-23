// Edge Function (Deno): agent zostawia notatkę, która pojawia się na pulpicie.
// Robi tylko jedno: insert do agent_notes.
import { createClient } from 'npm:@supabase/supabase-js@2'

const MAX_TRESC = 2000
const MAX_AGENT = 100
const MAX_LINK = 2000

const odpowiedz = (status: number, dane: Record<string, unknown>) => Response.json(dane, { status })

/** Porównuje skróty SHA-256, żeby czas odpowiedzi nie zdradzał, ile znaków pasuje. */
async function tenSamToken(a: string, b: string) {
  const skrot = async (t: string) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))
  const [x, y] = await Promise.all([skrot(a), skrot(b)])
  return x.reduce((roznica, bajt, i) => roznica | (bajt ^ y[i]), 0) === 0
}

/** Nowy klucz „secret”, a w starszych projektach service_role. */
function kluczSerwera() {
  const nowe = Deno.env.get('SUPABASE_SECRET_KEYS')
  return (nowe && JSON.parse(nowe).default) || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return odpowiedz(405, { blad: 'Dozwolony jest tylko POST.' })

  const oczekiwany = Deno.env.get('AGENT_TOKEN')
  const naglowek = req.headers.get('Authorization') ?? ''
  const token = naglowek.startsWith('Bearer ') ? naglowek.slice(7) : ''
  // bez ustawionego sekretu nikogo nie wpuszczamy
  if (!oczekiwany || !(await tenSamToken(token, oczekiwany))) {
    return odpowiedz(401, { blad: 'Zły token.' })
  }

  let dane: { agent?: unknown; content?: unknown; link?: unknown }
  try {
    dane = await req.json()
  } catch {
    return odpowiedz(400, { blad: 'Treść musi być poprawnym JSON-em.' })
  }

  const agent = typeof dane?.agent === 'string' ? dane.agent.trim() : ''
  const content = typeof dane?.content === 'string' ? dane.content.trim() : ''
  if (!agent || !content) return odpowiedz(400, { blad: 'Pola agent i content są wymagane.' })
  if (agent.length > MAX_AGENT) return odpowiedz(400, { blad: `agent: max ${MAX_AGENT} znaków.` })
  if (content.length > MAX_TRESC) return odpowiedz(400, { blad: `content: max ${MAX_TRESC} znaków.` })

  let link: string | null = null
  if (dane.link !== undefined && dane.link !== null && dane.link !== '') {
    if (typeof dane.link !== 'string' || !dane.link.startsWith('https://') || dane.link.length > MAX_LINK) {
      return odpowiedz(400, { blad: 'link musi zaczynać się od https://' })
    }
    link = dane.link
  }

  const url = Deno.env.get('SUPABASE_URL')
  const klucz = kluczSerwera()
  const wlasciciel = Deno.env.get('OWNER_ID')
  if (!url || !klucz || !wlasciciel) {
    console.error('Brak SUPABASE_URL, klucza serwera albo OWNER_ID')
    return odpowiedz(500, { blad: 'Funkcja nie jest skonfigurowana.' })
  }

  const { error } = await createClient(url, klucz)
    .from('agent_notes')
    .insert({ user_id: wlasciciel, agent, content, link })
  if (error) {
    console.error(error)
    return odpowiedz(500, { blad: 'Nie udało się zapisać notatki.' })
  }
  return odpowiedz(201, { ok: true })
})
