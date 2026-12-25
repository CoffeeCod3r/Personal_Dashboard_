import { naTekst, poniedzialek } from './date'
import { zmniejsz } from './photos'
import { supabase } from './supabase'
import { ileZrobione, odhacz, pobierzOdhaczenia, pobierzZadania } from './tasks'

export const PROJEKTY = ['Bugaccino', 'Dashboard', 'Joinly', 'CoffeeCod3r', 'Maturator', 'Inne']
export const MAX_POSTA = 3000
const GITHUB_UZYTKOWNIK = 'CoffeeCod3r'
const BUCKET = 'journal-shots'
/** Zmieniła się liczba szkiców czekających na decyzję. */
export const SZKICE = 'szkice-zmiana'

export type WpisDziennika = {
  id: string
  date: string
  project: string
  done: string
  problem: string | null
  solution: string | null
  minutes: number | null
  learned: string | null
  commit_urls: string[]
  screenshot_path: string | null
  tags: string[]
  publish: boolean
  used_in_post: boolean
  url?: string // podpisany link do zrzutu, ważny godzinę
}
export type NowyWpis = Omit<WpisDziennika, 'id' | 'used_in_post' | 'screenshot_path' | 'url'>

export type StatusSzkicu = 'szkic' | 'zatwierdzony' | 'opublikowany' | 'odrzucony'
export type Szkic = {
  id: string
  platform: string
  series: string | null
  journal_ids: string[]
  content: string
  status: StatusSzkicu
  author: string
  post_url: string | null
  created_at: string
  published_at: string | null
}

const POLA =
  'id, date, project, done, problem, solution, minutes, learned, commit_urls, screenshot_path, tags, publish, used_in_post'
const POLA_SZKICU = 'id, platform, series, journal_ids, content, status, author, post_url, created_at, published_at'

function sprawdz<T>(wynik: { data: T; error: unknown }, komunikat: string): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(komunikat, wynik.error)
    throw new Error(`${komunikat} Sprawdź internet i spróbuj ponownie.`)
  }
  return wynik.data
}

/** Odhacza dzisiejsze (albo miesięczne) zadanie o tej nazwie, jeśli trwa i nie jest zrobione. */
async function odhaczPoTytule(tytul: string) {
  const zadanie = (await pobierzZadania()).find((z) => z.title === tytul && z.active && z.active_from <= naTekst(new Date()))
  if (!zadanie) return
  const odhaczenia = await pobierzOdhaczenia([zadanie])
  if (ileZrobione(zadanie, odhaczenia) < zadanie.times_per_period) await odhacz(zadanie)
}

/* ---------- wpisy ---------- */

export async function pobierzWpisy(): Promise<WpisDziennika[]> {
  const wpisy = sprawdz(
    await supabase.from('dev_journal').select(POLA).order('date', { ascending: false }).order('created_at', { ascending: false }),
    'Nie udało się pobrać dziennika.',
  ) as WpisDziennika[]
  const zeZrzutem = wpisy.filter((w) => w.screenshot_path)
  if (zeZrzutem.length) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(
      zeZrzutem.map((w) => w.screenshot_path!),
      3600,
    )
    zeZrzutem.forEach((w, i) => (w.url = data?.[i]?.signedUrl ?? undefined))
  }
  return wpisy
}

export async function dodajWpis(dane: NowyWpis, zrzut: File | null): Promise<void> {
  let path: string | null = null
  if (zrzut) {
    const blob = await zmniejsz(zrzut)
    const { data } = await supabase.auth.getSession()
    if (!data.session) throw new Error('Sesja wygasła. Zaloguj się ponownie.')
    path = `${data.session.user.id}/${dane.date}-${crypto.randomUUID()}.jpg`
    sprawdz(await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' }), 'Nie udało się wysłać zrzutu.')
  }
  const wynik = await supabase.from('dev_journal').insert({ ...dane, screenshot_path: path }).select('id').single()
  if (wynik.error && path) await supabase.storage.from(BUCKET).remove([path]) // bez wpisu plik zostałby sierotą
  sprawdz(wynik, 'Nie udało się zapisać wpisu.')
  // zadanie to dodatek – wpis jest już zapisany
  if (dane.date === naTekst(new Date())) {
    await odhaczPoTytule('Wpis do dziennika kodowania (2 minuty)').catch(console.error)
  }
}

export async function ustawPublikacje(id: string, publish: boolean): Promise<void> {
  sprawdz(await supabase.from('dev_journal').update({ publish }).eq('id', id).select('id').single(), 'Nie udało się zapisać.')
}

export async function usunWpis(w: WpisDziennika): Promise<void> {
  sprawdz(await supabase.from('dev_journal').delete().eq('id', w.id).select('id').single(), 'Nie udało się usunąć wpisu.')
  if (w.screenshot_path) await supabase.storage.from(BUCKET).remove([w.screenshot_path])
}

export function statystyki(wpisy: WpisDziennika[], dzis = new Date()) {
  const miesiac = naTekst(dzis).slice(0, 7)
  const tydzien = naTekst(poniedzialek(dzis))
  const dni = new Set(wpisy.map((w) => w.date))
  const d = new Date(dzis)
  // dzisiejszy wpis może jeszcze powstać, więc brak go dziś nie zeruje serii
  if (!dni.has(naTekst(d))) d.setDate(d.getDate() - 1)
  let seria = 0
  while (dni.has(naTekst(d))) {
    seria++
    d.setDate(d.getDate() - 1)
  }
  const licznik = new Map<string, number>()
  wpisy.forEach((w) => licznik.set(w.project, (licznik.get(w.project) ?? 0) + 1))
  return {
    wMiesiacu: wpisy.filter((w) => w.date.startsWith(miesiac)).length,
    minutyWTygodniu: wpisy.filter((w) => w.date >= tydzien).reduce((s, w) => s + (w.minutes ?? 0), 0),
    seria,
    projekt: [...licznik].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '–',
  }
}

/* ---------- commity z publicznego API GitHuba ---------- */

export type Commit = { url: string; repo: string; wiadomosc: string }

async function github<T>(sciezka: string): Promise<T> {
  const odp = await fetch(`https://api.github.com${sciezka}`, { headers: { Accept: 'application/vnd.github+json' } })
  if (!odp.ok) {
    throw new Error(
      odp.status === 403 || odp.status === 429
        ? 'GitHub ogranicza liczbę zapytań. Spróbuj za godzinę.'
        : 'Nie udało się pobrać commitów z GitHuba.',
    )
  }
  return odp.json()
}

type Zdarzenie = { type: string; created_at: string; repo: { name: string }; payload: { head: string; before: string } }
type CommitGH = { html_url: string; commit: { message: string } }

/** Zdarzenia PushEvent nie zawierają już listy commitów, więc dociągamy je osobno. */
export async function pobierzDzisiejszeCommity(): Promise<Commit[]> {
  const dzis = naTekst(new Date())
  const pushe = (await github<Zdarzenie[]>(`/users/${GITHUB_UZYTKOWNIK}/events/public?per_page=50`))
    .filter((z) => z.type === 'PushEvent' && naTekst(new Date(z.created_at)) === dzis)
    .slice(0, 10) // bez logowania GitHub pozwala na 60 zapytań na godzinę
  const listy = await Promise.all(
    pushe.map(async ({ repo, payload }) => {
      // nowa gałąź nie ma „przed” – bierzemy sam ostatni commit
      const commity = /^0+$/.test(payload.before)
        ? [await github<CommitGH>(`/repos/${repo.name}/commits/${payload.head}`)]
        : (await github<{ commits: CommitGH[] }>(`/repos/${repo.name}/compare/${payload.before}...${payload.head}`)).commits
      return commity.map((c) => ({ url: c.html_url, repo: repo.name.split('/')[1], wiadomosc: c.commit.message.split('\n')[0] }))
    }),
  )
  return [...new Map(listy.flat().map((c) => [c.url, c])).values()]
}

/* ---------- szkice postów ---------- */

export async function pobierzSzkice(): Promise<Szkic[]> {
  const szkice = sprawdz(
    await supabase.from('post_drafts').select(POLA_SZKICU).order('created_at', { ascending: false }),
    'Nie udało się pobrać szkiców.',
  ) as Szkic[]
  return szkice.sort((a, b) => Number(b.status === 'szkic') - Number(a.status === 'szkic'))
}

export async function zmienSzkic(id: string, zmiany: Partial<Szkic>): Promise<void> {
  sprawdz(await supabase.from('post_drafts').update(zmiany).eq('id', id).select('id').single(), 'Nie udało się zapisać szkicu.')
  window.dispatchEvent(new Event(SZKICE))
}

export async function opublikuj(szkic: Szkic, link: string): Promise<void> {
  await zmienSzkic(szkic.id, { status: 'opublikowany', post_url: link, published_at: new Date().toISOString() })
  if (szkic.journal_ids.length) {
    const wynik = await supabase.from('dev_journal').update({ used_in_post: true }).in('id', szkic.journal_ids)
    if (wynik.error) throw new Error('Post oznaczony, ale nie udało się oznaczyć wpisów.')
  }
  await odhaczPoTytule('Post na LinkedIn z podsumowaniem, co zbudowałem').catch(console.error)
}

export async function ileSzkicowCzeka(): Promise<number> {
  const { data } = await supabase.from('post_drafts').select('id').eq('status', 'szkic')
  return data?.length ?? 0
}
