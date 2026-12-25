// Edge Function (Deno): agent czyta wpisy dziennika przeznaczone do publikacji.
// Robi tylko jedno: select z dev_journal (publish = true, used_in_post = false).
import { createClient } from 'npm:@supabase/supabase-js@2'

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
  if (req.method !== 'GET') return odpowiedz(405, { blad: 'Dozwolony jest tylko GET.' })

  const oczekiwany = Deno.env.get('AGENT_TOKEN')
  const naglowek = req.headers.get('Authorization') ?? ''
  const token = naglowek.startsWith('Bearer ') ? naglowek.slice(7) : ''
  // bez ustawionego sekretu nikogo nie wpuszczamy
  if (!oczekiwany || !(await tenSamToken(token, oczekiwany))) {
    return odpowiedz(401, { blad: 'Zły token.' })
  }

  const od = new URL(req.url).searchParams.get('since')
  if (od && (!/^\d{4}-\d{2}-\d{2}$/.test(od) || Number.isNaN(Date.parse(od)))) {
    return odpowiedz(400, { blad: 'since musi mieć format rrrr-mm-dd.' })
  }

  const url = Deno.env.get('SUPABASE_URL')
  const klucz = kluczSerwera()
  const wlasciciel = Deno.env.get('OWNER_ID')
  if (!url || !klucz || !wlasciciel) {
    console.error('Brak SUPABASE_URL, klucza serwera albo OWNER_ID')
    return odpowiedz(500, { blad: 'Funkcja nie jest skonfigurowana.' })
  }
  const baza = createClient(url, klucz)

  let zapytanie = baza
    .from('dev_journal')
    .select('id, date, project, done, problem, solution, minutes, learned, commit_urls, tags, screenshot_path')
    .eq('user_id', wlasciciel)
    .eq('publish', true)
    .eq('used_in_post', false)
    .order('date')
    .limit(200)
  if (od) zapytanie = zapytanie.gte('date', od)
  const { data, error } = await zapytanie
  if (error) {
    console.error(error)
    return odpowiedz(500, { blad: 'Nie udało się pobrać wpisów.' })
  }

  const wpisy = await Promise.all(
    data.map(async ({ screenshot_path, ...wpis }) => {
      if (!screenshot_path) return { ...wpis, screenshot: null }
      const link = await baza.storage.from('journal-shots').createSignedUrl(screenshot_path, 3600)
      return { ...wpis, screenshot: link.data?.signedUrl ?? null }
    }),
  )
  return odpowiedz(200, { wpisy })
})
