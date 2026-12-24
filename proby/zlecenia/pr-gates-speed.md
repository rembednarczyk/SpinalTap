## Co
Przyspieszenie `pnpm gates` bez wyłączania żadnej bramki (decyzja użytkownika 20.12: nie luzujemy Definition of Done, przyspieszamy bramki).

- **typecheck**: te same pakiety co `pnpm -r typecheck`, każdy z `--incremental`, najwyżej 4 naraz, największe najpierw.
- **lint**: `eslint --cache --cache-strategy content`.
- **Wspólna pamięć drzew** w `/tmp/seki-gates-memory` (`tools/gates/src/memory.ts`): drzewo bierze ją tylko bez własnej, oddaje tylko po zielonym biegu; dotyczy też miasta testów (plik z kluczem wejść w nazwie). `SEKI_CACHE=off` sprawdza od zera.
- **hashes:check** bierze zamek sam i tylko gdy uruchamia testy (przy G-1092 139 z 153 s to było czekanie na zamek).
- **build** rusza od startu obok reszty bramek; **code-health** z `SEKI_CITY_CACHE=off` (jego testy nie czytają miasta).
- CI bez zmian.

## Pomiar (maszyna dzielona, szum)
| scenariusz | przed | po |
|---|---|---|
| nowe drzewo, pusta pamięć | 191 s | 183 s |
| nowe drzewo z pamięcią | 191–213 s | 62 s |
| drugi bieg bez zmian | 112 s | 37–43 s |
| 2 linie w sim, drzewo ciepłe | 308 s | 173 s |

## Sprawdzone
- `tools/gates/test/memory.test.ts`: prawdziwe tsc i ESLint w dwóch drzewach, zmiana w `a` psuje niezmienione `b`. Celowy błąd w core dał te same 51 błędów co bieg bez pamięci.
- Dowód (testy padają bez zmiany, przechodzą z nią), bramki zielone, `vitest run tools/gates tools/hashes` 32/32.

## Nie sprawdzone
- Dwa drzewa zapisujące pamięć naraz (zapis atomowy, bez próby obciążeniowej); zachowanie po podbiciu TS albo ESLint; ścieżka `merge:main`.
- Ryzyko: reguła międzyplikowa w ESLint (typowana, `import/*`) wymaga zdjęcia `--cache` (zapisane w README).

Zmiana tylko w narzędziach: weryfikator niepotrzebny.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
