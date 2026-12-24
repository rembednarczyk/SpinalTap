Strażnik z polowania na god objecty (22.12): limit 20 metod nie widzi klas z dziesiątkami pól, wielkich interfejsów, kodu wykonywanego przy ładowaniu modułu ani plików znających pół repozytorium.

## Zmiana
- `tools/code-health/src/measures.ts`: cztery miary, czyli pola klasy (próg 20), pola interfejsu (25), linie wykonywane na poziomie modułu (120), różne importowane moduły (40).
- `test/god-measures-baseline.json`: wartości ponad progiem na dziś (8 klas, 9 interfejsów, `main.tsx` 164 linie po H8, 7 plików z importami). Test pada, gdy wartość urośnie, i gdy spadnie bez poprawienia bazy.
- Bazę przelicza jedna komenda z `tools/code-health/README.md`, także przy konflikcie w pliku. Porównuje z bazą na `origin/main`, więc nie podniesie wartości ani nie doda wpisu.
- Poza miarą są tabele z danymi: `DomainEvents`, `Tier`, `packages/sim/src/content/`, `corrections*.ts` importera mapy.

Zachowanie gry się nie zmienia.

## Sprawdzone
- Mutacje: 21 z 21 pada, w tym progi o jeden w obie strony; po podziale testu na katalogi 6 z 6.
- `pnpm gates` 7/7. Najdłuższy nowy test: 1,4 s przy limicie 20 s.
- Main z H8 i H9 scalony, baza przeliczona (`main.tsx` 239 → 164).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
