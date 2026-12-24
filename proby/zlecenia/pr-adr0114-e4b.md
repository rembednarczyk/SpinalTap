## Co

ADR-0114 E4, część 2: skrót wejść kafla, pamięć kluczy per kafel i `pnpm scan:tiles --changed`.

- `tools/glitch-scan/src/tile-inputs.ts` dzieli pliki czytane przez skan na dwie części:
  - część kafla: jego warstwy chunks, props i map oraz wpis w indeksie;
  - część wspólną: wszystko inne, czyli kod skanu, `data/*`, sieć ruchu i rejestry.
- `tile-memory.ts` zapisuje klucze każdego kafla pod jego skrótem w `node_modules/.cache/seki-scan-tiles`.
- `--changed` skanuje tylko kafle bez zapisu, resztę bierze z pamięci. Raport obejmuje wszystkie kafle (pole `kept`).
- Pełny skan nic nie zapisuje i zostaje źródłem prawdy.

## Sprawdzone

- `pnpm gates`: zielone, 7/7.
- `scan:diff origin/main report` po pełnym skanie: 4809 → 4809.
- Po `--changed`: 4758 → 4758. Klucze z pamięci są równe skanowi (323 rodzaje, 4678 kluczy).
- Czas: pełny skan 76 s, `--changed` bez zmian 0,6 s.

## Czego nie sprawdzono

- Generator miasta (`generatedCity`) ma zależność dalekiego zasięgu: wynik na Nabrzeżu zależy od dalekiego kafla.
  - Dziś zmiana jednego kafla unieważnia więc wszystkie 16 kafli.
  - Zysk przyjdzie po zmianie generatora (część 3, z kuratorem).
- `--changed` na surowej dzielnicy, bo takiej jeszcze nie ma.
