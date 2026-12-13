# Krok: pomiary, sondy i przegląd mapy

Sekcja kroku zasad agentów (rdzeń: `docs/agenci-zasady.md`). Czytasz ją, gdy mierzysz, piszesz sondę albo przeglądasz zmianę mapy.

## Rutynowy pomiar gotowym narzędziem (decyzja użytkownika 12.12)
- `pnpm car:probe` mierzy auto, `pnpm tiles:measure` kafle, `pnpm reach:equal` i `pnpm ring:edge` służą do przeglądu. Własną sondę piszesz tylko dla nowej hipotezy, której narzędzia nie obejmują.
- Własna sonda symulacji: plik w scratchpadzie z pomocnikami `@seki/sonda`, uruchamiany `pnpm sonda <plik.ts> --out <scratchpad>/<zadanie>-sonda`, wynik JSON i jedna linia (ADR-0122 P14). Nie wkładasz sondy do katalogów testów repo i nie piszesz własnego `vitest.config`. Szablon i pomocniki: `docs/agenci-kroki/sonda.md`.
- Fizyka aut: `pnpm car:probe all --ref origin/main --out <scratchpad>/<zadanie>-car-probe` daje werdykt wszystkich rodzin z flagą REGRESJA (ADR-0122 P2); kiedy wołać i co czytać: `docs/agenci-kroki/car-probe.md`.
- `pnpm reach:equal origin/main [--points …] [--steps N] --work <scratchpad>/<zadanie>-reach` sprawdza, czy gra per chunk jest równa refowi co do bitu (12.12, `tools/review-probes`). Obejmuje meble, bariery, latarnie, `gamePropsOf`, auta, zapytania komórek na siatce, kolejność wstecz, chunk sam w świeżym grafie, świat po setup i N krokach oraz `stateHash`. Wypisuje „równe” albo różnice (chunk, czytelnik, pierwszy różny element), ok. 45 s.
- `pnpm ring:edge [origin/main]` sprawdza, czy odczyty renderera wokół rysowanych chunków (zabytki, słupy, schody i reszta) trafiają tylko w kafle pierścienia z `CONTENT_REACH`. Wypisuje braki per punkt i na siatce (oczekiwane 0), zapas zasięgu, a z refem także zmiany pierścienia, ok. 5 s.
- `pnpm tiles:measure [--ref origin/main] [--points …] [--steps 60] --work <scratchpad>/<zadanie>-tiles` mierzy kafle przed i po kroku ADR-0115 (12.12, OPT-3): kafle treści i ruchu oraz bajty przy rozruchu w punkcie, czas otwarcia i sesji, odczyty duchów, kafle dociągnięte i w pamięci po N krokach. Wynik to tabela, a JSON trafia do pliku. Zastępuje ręczne sondy pomiaru.
- `pnpm lublin:pomiary --ref origin/main --out <scratchpad>/<zadanie>-pomiary` puszcza naraz `reach:equal`, `ring:edge`, `tiles:measure`, stertę w node (z `release` i bez, mediana z 2) i skan, i daje jedną tabelę HEAD wobec refu (ADR-0122 P1). Kiedy wołać i co czytać: `docs/agenci-kroki/lublin-pomiary.md`.
- **Sonda aut trzy razy (decyzja użytkownika 12.12).** Przy zmianie fizyki pojazdu puszczasz `pnpm car:probe all --ref origin/main --out <scratchpad>/<zadanie>-probe` (werdykt z flagą REGRESJA, `docs/agenci-kroki/car-probe.md`) przed poprawką, po pierwszym działającym commicie poprawki i na końcu. Każda nowa przewrotka, skok albo różnica zapisu wobec main w drugim przebiegu zatrzymuje dalszą pracę: najpierw ją naprawiasz albo oddajesz liczby w raporcie.
- `pnpm bench:ab <A> <B> --vitest <plik> --name "<test>"` mierzy czas parami przeplatanymi przy niskim obciążeniu.
- `pnpm bench:memo --ref origin/main --out <scratchpad>/<zadanie>-memo` mierzy ns na wywołanie gorących pamięci treści, HEAD wobec refu, z flagą ponad szumem (ADR-0122 P7, `docs/agenci-kroki/bench-memo.md`).
- Pamięć wyników (ADR-0122 P22, `tools/seki-cache`): `car:probe`, `reach:equal` (też w `lublin:pomiary`) i `hashes:check` biorą bazę policzoną wcześniej dla tego samego kodu z `/tmp/seki-cache` i piszą wtedy `baza: z pamięci <klucz>`, więc powtórkę wołasz bez obawy o slot; `--bez-pamieci` wołasz tylko, gdy wątpisz w bazę (np. zmiana poza `packages`, której klucz nie widzi), a stan pamięci pokazuje `pnpm seki-cache`.

## Przegląd mapy
- Po scaleniu #579 kurator zaczyna przegląd od `pnpm topo:review --out <scratchpad>/topo-<zadanie>`.
- `pnpm orto:diff <A> <B> [--cell] [--box]` liczy zmiany nawierzchni na klasach ortofoto, przesunięcia terenu i pomostów (do przeglądu kuratora).
- Zmiana importu, terenu albo pomostów: w raporcie podaj, co i o ile się przesuwa. Idzie to do przeglądu `topography-curator`.
- Zanim wypuścisz kolejną rundę po przeglądzie kuratora, sprawdź te same rodzaje błędów sam: nakładka zmienionych obiektów na ortofoto z cache i kontrole skanu z poprzednich przeglądów (drzewo w budynku, podwójny rząd, latarnia na asfalcie, obiekt na budowie, przy pomoście).
