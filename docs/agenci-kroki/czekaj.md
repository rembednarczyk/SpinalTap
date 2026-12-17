# Krok: czekanie i podsumowanie e2e (`pnpm czekaj`, `pnpm e2e --bg --out`)

ADR-0122 P15 i P17 (etap E11). Czytasz, gdy puszczasz coś w tle i masz czekać na wynik. Na bramki dalej `pnpm gates --wait <katalog>`.

## `pnpm czekaj <pid|plik> [--na <wzorzec>] [--limit 240] [--tail 30]`
- Jedno wywołanie Basha z `timeout: 600000` zamiast tur `sleep 60; tail log`. Pomoc: `pnpm czekaj --help`.
- `<pid>`: czeka na koniec procesu. Ogon pochodzi z pliku, do którego proces pisze stdout (`polecenie > log &`), albo z `--log <plik>`.
- `<plik> --na '<regex>'`: czeka, aż treść pliku pasuje do wzorca, np. `--na 'Test Files|Error:'` na logu Vitesta.
- `<plik>` bez `--na`: gdy pliku jeszcze nie ma, czeka, aż się pojawi (wynik zapisany w całości na końcu biegu, np. `e2e.json`). Gdy plik już jest, czeka, aż przez 60 s się nie zmieni (`--cisza <s>`).
- Wynik to ogon pliku i jedna linia: `czekaj: koniec po 312 s …` albo `czekaj: wzorzec „…” po 45 s`. Przy `<x>.json` z `<x>.txt` obok ogon pochodzi z `<x>.txt` (tabela).
- Kody: 0 koniec albo wzorzec, 4 limit (ogon pokazuje postęp), 2 zły argument. Przy kodzie 4 wołasz to samo polecenie jeszcze raz w tej samej turze. Tury nie kończysz na „czekam”.
- Domyślny i największy limit to 240 s (dłuższy `--limit` narzędzie ucina, decyzja użytkownika 17.12). Pamięć podręczna agenta żyje 5 min, więc dłuższa przerwa każe następnej turze przeliczyć cały kontekst od nowa (analiza 16.12: 1193 takie odbudowy, wszystkie po przerwie ponad 5 min). Po limicie wołasz `czekaj` jeszcze raz.

## e2e z podsumowaniem
- `pnpm e2e --bg --out <scratchpad>/<zadanie>-e2e e2e/<spec>.spec.ts`, potem `pnpm czekaj <scratchpad>/<zadanie>-e2e/e2e.json`. `--bg` sam bierze miejsce zamka `tools/heavy.sh`, więc nie poprzedzasz go `seki-heavy` (zwolniłby miejsce od razu po powrocie).
- W katalogu: `e2e.log` (pełny log, czytasz tylko `grep` albo `tail`), `e2e.txt` (tabela: spec, wynik `zielony`/`niestabilny`/`czerwony`/`pominięty`, czas, ponowienia, testy; padnięte testy z pierwszą linią błędu; werdykt `e2e: ZIELONE|CZERWONE (…, kod N, S s)` w ostatniej linii), `e2e.json` (to samo jako obiekt: `exitCode`, `loadStart`, `loadEnd`, `port`, `commit`, `specs`, `failed`), `playwright.json` (raport Playwrighta).
- Load average na starcie i końcu jest w pierwszej linii tabeli, więc `uptime` nie jest potrzebny. W raporcie podajesz katalog i werdykt z load.
- Bez `--out` `pnpm e2e` działa jak wcześniej. Samo `--out` bez `--bg` wypisuje tabelę po biegu, a log idzie do pliku.
- „brak raportu Playwrighta” w tabeli: bieg przerwany przed testami (zajęty port, serwer podglądu nie wstał). Przyczyna jest w `tail <katalog>/e2e.log`.
