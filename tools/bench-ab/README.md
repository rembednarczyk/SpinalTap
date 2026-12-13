# tools/bench-ab: pomiar czasu A/B dwóch refów

Stałe narzędzie zamiast skryptów `ab.sh`, `ab3.sh`, `med3.py` (backlog 13.11, punkt 4). Czas na wspólnej maszynie to raport (ADR-0046), więc mierzymy pary, nie pojedyncze przebiegi.

```
pnpm bench:ab <ref-A> <ref-B> --vitest <plik testu> --name "<część nazwy testu>" [opcje]
pnpm bench:ab <ref-A> <ref-B> [opcje] -- <polecenie> [argumenty...]
```

Przykład: `pnpm bench:ab origin/main HEAD --vitest tools/osm-import/test/venues.test.ts --name "sign nearly" --before-each "rm -rf node_modules/.cache/seki-city" --work <scratchpad>/ab-work`.

- `--vitest`: czas samego testu z raportu JSON Vitesta (nazwa musi wskazać dokładnie jeden test). Polecenie po `--`: czas zegarowy całego polecenia.
- `HEAD` to bieżący checkout. Inny ref trafia do odłączonego worktree w `--work` (domyślnie `$BENCH_WORK`, inaczej katalog tymczasowy systemu), usuwanego na końcu, także przy błędzie.
- Opcje: `--pairs 12`, `--max-load 4` (para startuje dopiero przy load average 1 min poniżej progu), `--max-wait 1800` (sekundy czekania na próg; potem para idzie i jest liczona jako ponad progiem), `--before-each "<shell>"` (przed każdym przebiegiem, bez pomiaru, w katalogu refu), `--out <plik.json>` (domyślnie `<work>/bench-ab.json`).
- Kolejność w parach się zmienia: A B, B A, A B…

## Wynik
Mediana zmiany w parze B / A − 1 (nie zmiana median), rozrzut (min, kwartyle, max), mediany czasów i zakres load (`src/stats.ts`). Jedna linia do raportu, np.:

```
B vs A: +7,5% (1000 ms / 1075 ms, 12 par, load 1,2–3,9); rozrzut −5,0…+20,0%, połowa par +2,1…+12,5%
```

JSON w `--out` ma tę linię, podsumowanie i każdą parę. Nieudany przebieg przerywa pomiar (kod 1).

## `pnpm bench:memo`: gorące pamięci treści (ADR-0122 P7)

```
pnpm bench:memo --ref <ref> --out <katalog> [--calls 2000000] [--runs 5] [--rounds 2] [--floor 30]
```

Mikrobenchmarki pamięci, które gra czyta co klatkę (`src/memo-cases.ts`: `perChunk`, `surfacesAt`, `parkedCarsOf`, `SHAPED_TERRAIN`, `WORLD_CHUNKS.props`, `CROWD_CHUNKS`, `WORLD_STREET_PROPS`, leniwe punkty, `footGroundAt`, `furnitureNear`, `barriersNear`), HEAD wobec `ref` w osobnym worktree. Sonda `src/memo-probe.ts` idzie jako plik Vitesta do `packages/sim/test` każdego drzewa i jest usuwana po przebiegu. Przypadki i arytmetyka pochodzą z drzewa narzędzia, a sim z drzewa mierzonego. Drzewo bez eksportu dostaje `brak`.

Runda to jeden proces, w którym każdy przypadek dostaje medianę z `--runs` przebiegów po `--calls` wywołań, po rozgrzewce 1/40 wywołań. Wartość drzewa to najniższa mediana jego rund. Szum przypadku to rozrzut rund tego samego drzewa. Flaga pojawia się powyżej max(`--floor`, szum) (`src/memo-stats.ts`). Wynik: `bench-memo.txt` (tabela) i `bench-memo.json` (rundy, przebiegi, wiersze). Instrukcja dla agentów: `docs/agenci-kroki/bench-memo.md`.

Próg 30% (`--floor 30`) ustalono z dwóch przebiegów tego samego drzewa (12.12, `--ref HEAD` przy load 9–14 i `--ref origin/main` bez zmian w sim przy load 4,3–5,5). Największa |zmiana| wyniosła 25,8% i 24,2% (`WORLD_STREET_PROPS[id]`, `WORLD_CHUNKS.props`; przypadki po 10–45 ns), przy szumie rund tego drzewa często niższym (0,5–9%). Różnica bierze się z procesu, nie z przebiegu, więc szum z dwóch rund jej nie łapie. Przy progu 12% oba przebiegi dały fałszywe flagi (4 i 1 z 11).

## Bez pamięci wyników (ADR-0122 P22, E14)

`bench:ab` i `bench:memo` nie biorą bazy z pamięci wyników (`tools/seki-cache`), choć `car:probe`, `reach:equal` i `hashes:check` biorą. Czas na wspólnej maszynie zależy od obciążenia, więc baza ma sens tylko w tej samej sesji pomiaru, przeplatana z HEAD w parach (A B, B A) albo rundach, pod tą samą bramką load. Baza zapamiętana przy innym load dałaby zmianę wynikającą z maszyny, nie z kodu. Pomiar 12.12 nie pokazał też zysku: 4 przebiegi `bench:ab` tego dnia mierzyły 4 różne testy (`--name`), a 2 przebiegi `bench:memo` drzewa o tym samym kodzie były zamierzoną kalibracją progu (`--max-load 99`) i pomiarem kroku.
