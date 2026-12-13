# Krok: bramki, testy i dowód (Definition of Done dla zmiany)

Sekcja kroku zasad agentów (rdzeń: `docs/agenci-zasady.md`). Czytasz ją, gdy piszesz test, puszczasz bramki albo scalasz main.

## Testy i dowód
- Poprawka to reguła dla całego miasta, nie wyjątek dla jednego punktu. Zaczynasz od testu, który pada bez poprawki, i przed oddaniem sam sprawdzasz, że pada bez niej: `pnpm dowod <test> --files <pliki zmiany>` (`dowod.md`; nie `git stash`).
- Test walki, pościgu albo innej symulacji z progiem (zabicia, zdrowie, czas) liczy medianę co najmniej trzech ziaren, nie jeden przebieg: pojedyncze ziarno przeskakuje od niezwiązanych zmian (bryła 70 m dalej, budowa rastra nawigacji w kawałkach; G-1035, #1227; budynek 2 km dalej, #1026). Próg zostaje ten sam.
- Każda nowa stała progowa albo granica reguły (próg, zasięg, tolerancja, strażnik warunku) ma test, który pada, gdy granicę przesunąć w stronę, w którą reguła przepuszcza więcej (np. 0,1 m → 0,4 m), i gdy strażnik usunąć. Dowód mutacji (`pnpm mutate <plik.json>`, `dowod.md`: zmiana, który test pada) idzie do raportu (12.12: v1630 strażnik `steep`, v1634 `DUCK`, oba wróciły do autora).
- Złote hashe (`determinism`, `map-ground-golden`, `ground-cut`) zmieniaj tylko świadomie, z uzasadnieniem w commicie.
- Testy dotkniętych pakietów. Przy obciążeniu maszyny testy padają na limicie 5 s. Pliki z samymi przekroczeniami czasu puść osobno z `--maxWorkers=1`. Asercje to prawdziwe błędy.
- `pnpm exec vitest run tools/code-health` przy każdej zmianie w `packages/*/src` (#1355, 4.12): zapadka god objectów (klasa ponad 20 członów) i limity linii są w `tools/`, a `test:rerun <pakiety>` ich nie obejmuje. Czas każdego nowego testu zmierz lokalnie: job „Unit test time” odrzuca nowy test ponad 50% limitu 20 s, a runner CI jest ok. 1,9 raza wolniejszy, więc lokalnie trzymaj nowy test poniżej ok. 5 s. Przy przekroczeniu profil i skrócenie albo podział testu, nie wyjątek.

## Bramki jednym poleceniem (12.12, `tools/gates/README.md`)
- **Pełne testy pakietów tylko w CI (decyzja użytkownika 12.12).** Pełne `test:rerun <pakiety>` (sam `sim` ok. 20 min slotu) i `test:coverage` puszcza CI na PR. `pnpm gates` domyślnie ich nie puszcza (ADR-0122 E13): w tabeli wiersz `test:rerun` ma `pominięte (CI), lokalnie --pelne`. Pełny przebieg lokalnie tylko z `--pelne` (albo `--only test:rerun`), gdy CI padło i trzeba je odtworzyć. Weryfikator czyta wynik pełnych testów z CI. Determinizm i testy powiązane zostają lokalnie.
- `pnpm gates --bg --out <scratchpad>/<zadanie>-gates [--pkgs sim,app]`, potem `pnpm gates --wait <scratchpad>/<zadanie>-gates`. Narzędzie puszcza po kolei typecheck, lint, depcheck, code-health, test:related, hashes:check i build (`test:rerun <pakiety>` tylko z `--pelne`). Ciężkie kroki biorą zamek `seki-heavy`, a Vitest dostaje `VITEST_MAX_WORKERS=2`. Wynik to tabela (bramka, kod, czas) i najwyżej 30 linii porażek: nazwy padniętych testów i pierwsze linie błędów. Ręcznie po jednej bramce puszczasz tylko to, czego `pnpm gates` nie obejmuje (skan, e2e, `reach:equal`), albo jedną bramkę po poprawce (`--only lint`). Katalog `--out` podaj w raporcie: weryfikator bierze z niego wynik i nie powtarza bramek.
- Przed commitem pośrednim wystarczy `pnpm gates --only typecheck,test:related`. Pełny bieg puszczasz przed oddaniem pracy.
- Determinism, skan glitchy (`tools/glitch-scan`): żaden rodzaj nie rośnie.
- Baza skanu to lista miejsc (`tools/glitch-scan/test/baseline/`): `pnpm scan:update` usuwa poprawione miejsca w tym samym commicie co poprawka; nowe miejsce tylko przez `GLITCH_BASELINE=accept` z uzasadnieniem w commicie. `pnpm scan:diff origin/main report` pokazuje przybyłe i ubyłe miejsca.

## Narzędzia bramek i ciężkie zadania (w main)
- `VITEST_MAX_WORKERS=2` przy każdym uruchomieniu testów (kilku agentów dzieli maszynę).
- `pnpm test:rerun <pakiety>` odróżnia przekroczenia czasu od asercji i powtarza pliki z samymi przekroczeniami po jednym.
- `pnpm merge:main [--push]` scala origin/main do Twojej gałęzi: konflikt tylko w `*.generated.ts` rozwiązuje wersją main i przeliczeniem tablic, potem `hashes:check` i skan; konflikt w innym pliku przerywa scalenie i wypisuje pliki. Nie scalaj main ręcznie.
- `pnpm hashes:check [--write]` przelicza skróty testów złotych po scaleniu main i zapisuje tylko, gdy liczby się nie zmieniły.
- `pnpm pr:prep <gałąź>` sprawdza scalanie z main i wspólne pliki z innymi gałęziami.
- Ciężkie zadania (`pnpm build`, `pnpm e2e`, `shots:compare`, `hashes:check`, `osm:build`, `osm:props`, `tables:check`, pełne `test:rerun` kilku pakietów) uruchamiaj przez `/home/user/bin/seki-heavy <polecenie>`: bierze jedno z dwóch miejsc zamka na maszynę (decyzja użytkownika 15.11; wcześniej jedno miejsce, `flock /tmp/seki-heavy.lock`, nadal działa i zajmuje pierwsze). Bez zamka idą: `pnpm lint`, `pnpm typecheck`, `pnpm depcheck`, testy jednego pakietu albo pliku (refleksja 15.11: lint w kolejce zamka blokował buildy innych agentów).
- e2e z podsumowaniem: `pnpm e2e --bg --out <scratchpad>/<zadanie>-e2e e2e/<spec>.spec.ts` (sam bierze miejsce zamka, bez `seki-heavy`), potem jedno `pnpm czekaj <katalog>/e2e.json`. Wynik to tabela spec, wynik, czas i ponowienia z load average na starcie i końcu, werdykt w ostatniej linii (`czekaj.md`).
- Czekanie na inne polecenie w tle: `pnpm czekaj <pid|log> [--na <wzorzec>]` w jednym wywołaniu Basha z `timeout: 600000`. Przy kodzie 4 (limit) wołasz je jeszcze raz w tej samej turze (`czekaj.md`).
