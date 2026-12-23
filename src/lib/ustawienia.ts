/* Ustawienia trzymane na tym urządzeniu (localStorage). */

const ZMIANA = 'ustawienia'

export function czytaj(klucz: string): string | null {
  try {
    return localStorage.getItem(klucz)
  } catch {
    return null
  }
}

export function zapisz(klucz: string, wartosc: string) {
  try {
    localStorage.setItem(klucz, wartosc)
  } catch {
    // tryb prywatny – ustawienie zostanie tylko do odświeżenia
  }
  window.dispatchEvent(new Event(ZMIANA))
}

export function sluchaj(f: () => void) {
  window.addEventListener(ZMIANA, f)
  window.addEventListener('storage', f)
  return () => {
    window.removeEventListener(ZMIANA, f)
    window.removeEventListener('storage', f)
  }
}

/* daty zdobycia odznak – baza ich nie przechowuje */
export function dataZdobycia(id: string): string | null {
  return czytaj(`odznaka:${id}`) || null
}
export const zapiszDateZdobycia = (id: string, data: string) => zapisz(`odznaka:${id}`, data)
