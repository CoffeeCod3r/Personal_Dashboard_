# agent-note – notatki od agentów Muse

Wszystko robisz w panelu Supabase swojego projektu.

## 1. Wdróż funkcję

1. **Edge Functions → Deploy a new function → Via Editor**.
2. Nazwa: `agent-note`.
3. Wklej całą zawartość `index.ts` z tego folderu i kliknij **Deploy**.
4. W ustawieniach funkcji **wyłącz „Verify JWT”** i zapisz.
   Bez tego Supabase odrzuci token agenta błędem 401, zanim funkcja go zobaczy.

## 2. Ustaw sekrety

Wygeneruj losowy token (PowerShell):

```powershell
$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); -join ($b | ForEach-Object { $_.ToString('x2') })
```

**Edge Functions → Secrets** → dodaj:

| Nazwa | Wartość |
| --- | --- |
| `AGENT_TOKEN` | token z polecenia wyżej |
| `OWNER_ID` | Twoje **User UID** z Authentication → Users |

`SUPABASE_URL` i klucz serwera funkcja dostaje automatycznie. Nigdzie ich nie wklejaj.

## 3. Test

Podmień `TWOJ-PROJEKT` i `TWOJ_TOKEN`.

curl (Git Bash):

```bash
curl -i -X POST "https://TWOJ-PROJEKT.supabase.co/functions/v1/agent-note" \
  -H "Authorization: Bearer TWOJ_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"agent":"Muse","content":"Test notatki","link":"https://example.com"}'
```

To samo w PowerShellu:

```powershell
Invoke-RestMethod -Method Post -Uri "https://TWOJ-PROJEKT.supabase.co/functions/v1/agent-note" -Headers @{ Authorization = "Bearer TWOJ_TOKEN" } -ContentType "application/json" -Body '{"agent":"Muse","content":"Test notatki","link":"https://example.com"}'
```

(W Windows PowerShell 5.1 polskie znaki w treści wymagają wysłania bajtów UTF-8:
`-Body ([Text.Encoding]::UTF8.GetBytes($json))`.)

| Odpowiedź | Znaczenie |
| --- | --- |
| 201 | zapisano – odśwież Pulpit |
| 400 | brak `agent` / `content`, za długa treść albo link bez `https://` |
| 401 | zły token (albo nadal włączone „Verify JWT”) |
| 405 | inna metoda niż POST |
| 500 | brak `OWNER_ID` lub błąd zapisu – zajrzyj w **Logs** funkcji |

## Co dać agentom

Tylko adres funkcji i `AGENT_TOKEN`. Nigdy hasła ani klucza `service_role` / `secret`.
Jeśli token wycieknie, ustaw nowy `AGENT_TOKEN` – stary przestaje działać od razu.
