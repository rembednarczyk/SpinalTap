**Naprawia:** G-2267 (podmieniony `fetch` zostawał po pliku testowym, tylko na GitHubie).

## Przyczyna
W PR-ach testy biegną przez `vitest related`. Vitest 5.0.5 przed każdym plikiem usuwa pliki `setupFiles` z pamięci procesu po krótkim adresie (`/packages/…`), a `related` wczytał je pod pełną ścieżką. Nic nie znajdował, więc setup i jego `afterAll` działały tylko dla pierwszego pliku procesu. Podmieniony `fetch` i silniki Babylona zostawały dla wszystkich dalszych plików. Przy `vitest run` (main, praca lokalna) błędu nie ma, dlatego nie dało się go odtworzyć.

## Zmiana
- `tools/test-time/src/runner.ts`: runner Vitesta, który unieważnia plik setup po jego ścieżce; włączony w projektach `shared` i `shared-plain`.
- `tools/test-time/test/runner.test.ts`: trzy małe pliki w jednym procesie przez `vitest related`. Bez runnera trzeci plik zastaje wartość po drugim (1 z 3 pada), z nim przechodzą wszystkie.
- Komunikaty diagnostyczne z pierwszej wersji tego PR-a usunięte.

## Sprawdzone
Testy `tools/test-time` 107/107, typy i eslint. Kod gry bez zmian.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
