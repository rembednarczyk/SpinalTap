# Krok: `pnpm bench:memo`, czas gorących pamięci treści (ADR-0122 P7)

Sekcja kroku zasad agentów (rdzeń: `docs/agenci-zasady.md`). Czytasz ją, gdy zmiana dotyka pamięci treści, które gra czyta co klatkę, albo gdy weryfikator pyta, czy zmiana nie spowolniła zapytań.

## Kiedy wołać
- Zmiana w `packages/sim/src/content/**` albo `world/vehicle/foot-zones.ts`, która rusza pamięci (`perChunk`, `TileMemo`, `lazyRecord`, `lazyMap`, indeksy komórek), ich klucze albo zwalnianie (`release`, `keptSince`).
- Weryfikator nie pisze już mikrobenchmarku (jak v1667, v1669): czyta tabelę autora, a puszcza narzędzie sam tylko wtedy, gdy wątpi w wynik.

## Polecenie
```
/home/user/bin/seki-heavy pnpm bench:memo --ref origin/main --out <scratchpad>/<zadanie>-memo
```
- Ok. 3 min bez kolejki z worktree refu (instalacja i rozruch miasta ok. 2 min, 4 procesy Vitesta po ok. 20 s), ok. 1,5 min z `--ref HEAD`. Runda startuje przy load poniżej `--max-load 4` albo po `--max-wait 1800` s.
- Opcje: `--calls 2000000`, `--runs 5` (mediana przebiegów w rundzie), `--rounds 2` (rundy na drzewo, kolejność HEAD ref, ref HEAD), `--floor 30` (próg w %), `--work <katalog>` na worktree refu.
- `--ref HEAD` mierzy drzewo samo ze sobą. Tak ustalono próg 30%: to samo drzewo w osobnych procesach różni się do 26% (`tools/bench-ab/README.md`).

## Co czytać
- `<out>/bench-memo.txt`: linia drzew (sha, „ze zmianami”, parametry), potem tabela: przypadek, HEAD ns, ref ns, zmiana, szum, flaga.
- Wartość drzewa to najniższa z median jego rund. Szum to rozrzut rund tego samego drzewa. Flaga `! wolniej` albo `! szybciej` pojawia się, gdy |zmiana| przekracza max(próg, szum). `brak` znaczy, że drzewo nie ma kodu przypadku (stary ref, zmieniona nazwa). Powód jest w JSON w polu `missing`.
- Do raportu idzie jedna linia: liczba flag i przypadki z flagą (HEAD/ref ns). Bez flagi piszesz „w szumie”. `<out>/bench-memo.json` ma każdą rundę i przebieg.
- Flaga przy load powyżej 4 (linie `round … load` w wyjściu) to sygnał do powtórki, nie dowód. Powtórz przy niższym obciążeniu, zanim uznasz regresję.
- Nowa pamięć do mierzenia: dopisujesz przypadek w `tools/bench-ab/src/memo-cases.ts` i import modułu w `tools/bench-ab/test/memo.test.ts`. Test sprawdza listę i wywołanie na dzisiejszym sim.
