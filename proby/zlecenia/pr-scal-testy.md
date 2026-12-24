## Co
`scal.sh` nie wymaga nowej rundy CI, gdy main zmienił się w `packages/{sim,engine,app}` tylko w plikach testów (`packages/*/test/**`, `*.test.ts`). Decyzja użytkownika 13.12 („Zdecydowanie tak”): każde scalenie zmuszało dotąd całą kolejkę PR-ów do nowego CI. Testy razem sprawdza CI na main po scaleniu; zmiana kodu produkcyjnego tych pakietów dalej zatrzymuje scalenie.

W `docs/decyzje.md` także decyzje 13.12: Mori (`crash_night`) zamierzone, podnoszenie broni razem z łupem ADR-0119 E3.

## Dowód
Nowy przypadek w `tools/orkiestracja/test/orkiestracja.test.ts` (main ruszył tylko w `packages/sim/test/`, scalenie przechodzi); plik 23/23 lokalnie.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
