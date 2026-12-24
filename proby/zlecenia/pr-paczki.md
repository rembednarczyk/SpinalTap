## Co
Zasada użytkownika z 22.12: agent naprawiający glitche dostaje całą paczkę glitchy zależnych od siebie, a nie jeden wpis. Zależne to: wspólna przyczyna, te same pliki albo poprawka, która zmienia test przyjęcia drugiej.

- `rej.py paczka G-NNN` wypisuje kandydatów do paczki z powodem: numer w opisie, ten sam plik kodu, ta sama komórka i rodzaj skanu.
- Strażnik zasady: `brief.py` nie składa briefu naprawiacza bez pola `paczka`. Pojedynczy glitch wymaga podania powodu („sam: …”).
- Zasada opisana w ADR-0054, definicjach `glitch-fixer`, `orchestrator` i `change-verifier` oraz w umiejętności `glitch-triage`. Weryfikator daje werdykt osobno dla każdego ID.

## Sprawdzone
- Testy `tools/brief` i `tools/rejestry`: 41/41. Trzy ręczne mutacje polecenia `paczka` padają.
- Lint bez uwag, `narzedzia.md` wygenerowany na nowo.

## Niesprawdzone
- Polecenie widzi tylko ślady w tekście wpisów. Zależność bez wspólnego numeru ani pliku trzeba znaleźć w kodzie.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
