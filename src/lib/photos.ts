import { supabase } from './supabase'

export type Poza = 'przod' | 'bok' | 'tyl'
export type Zdjecie = {
  id: string
  date: string
  pose: Poza
  path: string
  weight_kg: number | null
  note: string | null
  url: string // podpisany link, ważny godzinę
}

export const nazwyPoz: Record<Poza, string> = { przod: 'Przód', bok: 'Bok', tyl: 'Tył' }

const BUCKET = 'progress-photos'
const POLA = 'id, date, pose, path, weight_kg, note'
const MAX_BOK = 1600

function sprawdz<T>(wynik: { data: T; error: unknown }, komunikat: string): NonNullable<T> {
  if (wynik.error || wynik.data === null || wynik.data === undefined) {
    console.error(komunikat, wynik.error)
    throw new Error(`${komunikat} Sprawdź internet i spróbuj ponownie.`)
  }
  return wynik.data
}

async function zLinkami(wiersze: Omit<Zdjecie, 'url'>[]): Promise<Zdjecie[]> {
  if (wiersze.length === 0) return []
  const linki = sprawdz(
    await supabase.storage.from(BUCKET).createSignedUrls(
      wiersze.map((w) => w.path),
      3600,
    ),
    'Nie udało się pobrać zdjęć.',
  )
  return wiersze.map((w, i) => ({ ...w, url: linki[i]?.signedUrl ?? '' }))
}

export async function pobierzZdjecia() {
  // Zadanie miesięczne dostaje nazwę ze zdjęciami (gdy już ją ma, nic się nie zmienia).
  await supabase
    .from('tasks')
    .update({ title: 'Ważenie, zdjęcia sylwetki (przód, bok, tył) i zapis ćwiczeń' })
    .eq('title', 'Ważenie i zapis ćwiczeń')

  const [zdjecia, waga] = await Promise.all([
    supabase.from('progress_photos').select(POLA).order('date', { ascending: false }).order('created_at', { ascending: false }),
    supabase.from('body_weight').select('kg').order('date', { ascending: false }).limit(1),
  ])
  return {
    zdjecia: await zLinkami(sprawdz(zdjecia, 'Nie udało się pobrać zdjęć.') as Omit<Zdjecie, 'url'>[]),
    ostatniaWaga: waga.data?.[0] ? Number(waga.data[0].kg) : null,
  }
}

/** Rysuje zdjęcie od nowa na canvas: mniejsze i bez danych EXIF (m.in. lokalizacji). */
export async function zmniejsz(plik: File): Promise<Blob> {
  const obraz = await createImageBitmap(plik, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error('Nie udało się odczytać tego zdjęcia. Wybierz plik JPG albo PNG.')
  })
  const skala = Math.min(1, MAX_BOK / Math.max(obraz.width, obraz.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(obraz.width * skala)
  canvas.height = Math.round(obraz.height * skala)
  canvas.getContext('2d')!.drawImage(obraz, 0, 0, canvas.width, canvas.height)
  obraz.close()
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.8))
  if (!blob) throw new Error('Nie udało się przygotować zdjęcia.')
  return blob
}

export type NoweZdjecie = { plik: File; date: string; pose: Poza; weight_kg: number | null; note: string | null }

export async function dodajZdjecie({ plik, ...dane }: NoweZdjecie): Promise<void> {
  const blob = await zmniejsz(plik)
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('Sesja wygasła. Zaloguj się ponownie.')
  const path = `${data.session.user.id}/${dane.date}-${dane.pose}-${crypto.randomUUID()}.jpg`
  sprawdz(
    await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' }),
    'Nie udało się wysłać zdjęcia.',
  )
  const wpis = await supabase.from('progress_photos').insert({ ...dane, path }).select('id').single()
  if (wpis.error) {
    // bez wpisu w tabeli plik zostałby sierotą
    await supabase.storage.from(BUCKET).remove([path])
    sprawdz(wpis, 'Nie udało się zapisać zdjęcia.')
  }
}

export async function usunZdjecie(z: Zdjecie): Promise<void> {
  sprawdz(await supabase.storage.from(BUCKET).remove([z.path]), 'Nie udało się usunąć pliku.')
  sprawdz(
    await supabase.from('progress_photos').delete().eq('id', z.id).select('id').single(),
    'Nie udało się usunąć zdjęcia.',
  )
}
