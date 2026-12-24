## Co

Nowy podział specków e2e między cztery grupy (E2E_GROUP w `playwright.config.ts`). Grupa 2 dobijała do limitu joba 25 min: na #1743 testy trwały 24,6 min i job został anulowany.

- fpp-hands przechodzi do grupy 2.
- ui-scale jest podzielony po tytule desktop i phone, do grup 1 i 4.
- tiles-memory trafia do grupy 3.
- Limit 25 min i treść testów bez zmian.

Mediany czasu na grupę w sekundach, z 887 jobów od 11.12:

| grupa | przed | po |
|---|---|---|
| 1 | 862 | 906 |
| 2 | 995 | 942 |
| 3 | 840 | 925 |
| 4 | 952 | 875 |

## Sprawdzone

- `playwright test --list` dla grup 1 do 4 daje razem 55 testów, każdy raz, ten sam zbiór co przed zmianą.
- `pnpm gates`: zielone, 7/7.

## Czego nie sprawdzono

- Nowe grupy pójdą dopiero w CI.
- Na wolnym runnerze (p90) z jednym retry najcięższa grupa nadal może przekroczyć limit.
- Smoke quicksave po #1736 trwa 60 s w medianie przy limicie testu 90 s. To osobna poprawka.
