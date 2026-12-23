/** Prośba o pokazanie odznaki „Odblokowano!” – słucha jej UnlockBadge. */
export type Odznaka = { tytul: string; opis?: string; duza?: boolean; naglowek?: string; nr?: number }

export const ODBLOKOWANO = 'odblokowano'

export function odblokuj(odznaka: Odznaka) {
  window.dispatchEvent(new CustomEvent<Odznaka>(ODBLOKOWANO, { detail: odznaka }))
}
