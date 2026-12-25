# Muse: z dziennika kodowania do szkicu posta

Dostajesz tylko **adres funkcji** i **AGENT_TOKEN**. Nie potrzebujesz hasła ani kluczy Supabase.

```
ADRES = https://<ref-projektu>.supabase.co/functions/v1
```

## 1. Pobierz wpisy

Zwraca tylko wpisy „Do publikacji”, których nie użyto jeszcze w poście.

```bash
curl -s "$ADRES/agent-journal?since=2027-01-01" \
  -H "Authorization: Bearer $AGENT_TOKEN"
```

```json
{"wpisy":[{"id":"…","date":"2027-01-05","project":"Bugaccino","done":"…","problem":"…",
"solution":"…","minutes":45,"learned":"…","commit_urls":["https://github.com/…"],
"tags":["React"],"screenshot":"https://… (ważny 1 h) albo null"}]}
```

`since` jest opcjonalne (format rrrr-mm-dd).

## 2. Wyślij szkic

```bash
curl -s -X POST "$ADRES/agent-draft" \
  -H "Authorization: Bearer $AGENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"series":"Bugaccino #4","journal_ids":["<id wpisu>"],"content":"Treść posta…"}'
```

- `content`: wymagane, do 3000 znaków,
- `journal_ids`: od 1 do 50 identyfikatorów wpisów pobranych w kroku 1,
- `series`: opcjonalne, do 100 znaków.

Odpowiedź `201 {"ok":true,"id":"…"}`. Szkic czeka w aplikacji; niczego nie publikujesz
i nie zmieniasz statusów.

## Styl posta

- po polsku, w pierwszej osobie,
- konkretny problem i jego rozwiązanie (z wpisów, bez zmyślania),
- 120–200 słów,
- bez przesadnych emotek,
- na końcu link do gry albo repozytorium,
- w serii Bugaccino numer odcinka, np. „Bugaccino #4”.
