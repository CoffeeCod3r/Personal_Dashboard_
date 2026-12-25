// Edge Function (Deno): agent zostawia szkic posta. Status zmienia tylko właściciel.
// Robi tylko jedno: insert do post_drafts ze statusem „szkic”.
import { createClient } from 'npm:@supabase/supabase-js@2'

const MAX_TRESC = 3000
const MAX_SERIA = 100
const MAX_WPISOW = 50
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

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

  let dane: { series?: unknown; journal_ids?: unknown; content?: unknown }
  try {
    dane = await req.json()
  } catch {
    return odpowiedz(400, { blad: 'Treść musi być poprawnym JSON-em.' })
  }

  const content = typeof dane?.content === 'string' ? dane.content.trim() : ''
  if (!content) return odpowiedz(400, { blad: 'Pole content jest wymagane.' })
  if (content.length > MAX_TRESC) return odpowiedz(400, { blad: `content: max ${MAX_TRESC} znaków.` })

  const series = typeof dane.series === 'string' && dane.series.trim() ? dane.series.trim() : null
  if (series && series.length > MAX_SERIA) return odpowiedz(400, { blad: `series: max ${MAX_SERIA} znaków.` })

  const lista = dane.journal_ids
  if (
    !Array.isArray(lista) ||
    lista.length === 0 ||
    lista.length > MAX_WPISOW ||
    !lista.every((id) => typeof id === 'string' && UUID.test(id))
  ) {
    return odpowiedz(400, { blad: `journal_ids: od 1 do ${MAX_WPISOW} identyfikatorów wpisów.` })
  }
  const journal_ids = [...new Set((lista as string[]).map((id) => id.toLowerCase()))]

  const url = Deno.env.get('SUPABASE_URL')
  const klucz = kluczSerwera()
  const wlasciciel = Deno.env.get('OWNER_ID')
  if (!url || !klucz || !wlasciciel) {
    console.error('Brak SUPABASE_URL, klucza serwera albo OWNER_ID')
    return odpowiedz(500, { blad: 'Funkcja nie jest skonfigurowana.' })
  }
  const baza = createClient(url, klucz)

  const wpisy = await baza
    .from('dev_journal')
    .select('id')
    .eq('user_id', wlasciciel)
    .eq('publish', true)
    .in('id', journal_ids)
  if (wpisy.error) {
    console.error(wpisy.error)
    return odpowiedz(500, { blad: 'Nie udało się sprawdzić wpisów.' })
  }
  if (wpisy.data.length !== journal_ids.length) {
    return odpowiedz(400, { blad: 'Część journal_ids nie istnieje albo nie jest „Do publikacji”.' })
  }

  const { data, error } = await baza
    .from('post_drafts')
    .insert({ user_id: wlasciciel, series, journal_ids, content, status: 'szkic', author: 'Muse' })
    .select('id')
    .single()
  if (error) {
    console.error(error)
    return odpowiedz(500, { blad: 'Nie udało się zapisać szkicu.' })
  }
  return odpowiedz(201, { ok: true, id: data.id })
})
