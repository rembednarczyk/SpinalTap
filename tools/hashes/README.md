# tools/hashes: skróty testów złotych po scaleniu main

Stałe narzędzie zamiast ręcznego przepisywania skrótów (backlog 13.11, punkt 8).

```
pnpm hashes:check [--write [--bare]] [--out plik.json]
```

Użycie: po `git merge origin/main` w gałęzi puść `pnpm hashes:check`. Gdy wynik jest zrozumiały, puść `pnpm hashes:check --write`, a potem w commicie napisz, dlaczego skrót się zmienił (`docs/agenci-zasady.md`).

- Testy: `packages/engine/test/ground-cut.test.ts` (`CUT_BEFORE`), `packages/engine/test/map-ground-golden.test.ts`, `packages/sim/test/determinism.test.ts`, `packages/sim/test/determinism-cars.test.ts` (auta z fizyką na jezdni: zderzenie brył i PIT, G-1826).
- Narzędzie nie zmienia semantyki testów. Każdy plik biegnie raz jako kopia obok (`*.hashes-check.test.ts`), w której każde `expect(` to `expect.soft(`, więc jeden przebieg pokazuje wszystkie padające asercje, nie tylko pierwszą w teście. Kopie znikają na końcu, także po błędzie i Ctrl-C. Nie puszczaj w tym czasie całego `pnpm test` w tym checkoucie, bo zbierze też kopie.
- Reporter Vitest (`src/reporter.ts`) zbiera dla każdej asercji linię, `expected` i `actual`. `src/values.ts` rozkłada je na skróty (8 cyfr szesnastkowych, też po liczbie, jak `"6 408ae390"`), liczby (cięcia, siatki, wierzchołki) i resztę. Werdykty:
  - `liczby bez zmian`: różnią się tylko skróty, a liczby są te same. Tylko to `--write` zapisuje;
  - `bez liczb w teście`: sam skrót. Narzędzie zapisuje go tylko z `--write --bare`, bo nie ma czego porównać;
  - `LICZBY ZMIENIONE`: inna liczba albo inny zestaw kluczy. Narzędzie odmawia i wypisuje różnicę;
  - `nie skrót`: pada inna asercja (np. `tick` w determinism). Wtedy w całym pliku nic nie jest zapisywane.
- Skrótów determinizmu (`packages/sim/test/determinism.test.ts`, `packages/sim/test/determinism-cars.test.ts`) i gruntu (`packages/engine/test/map-ground-golden.test.ts`) narzędzie nie zapisuje nigdy, także z `--bare` (`BY_HAND` w `src/values.ts`, decyzja użytkownika 16.11, ADR-0088). Każdy liczy się na własnej podłodze testowej (`packages/sim/test/fixtures/determinism-floor.ts`, `packages/engine/test/fixtures/ground-floor.ts`), bez tablic Lublina (migawka aut na scenie PIT `packages/sim/test/police-pit-scene.ts`, z hashem stanu aut, jednostek policji i flag, nie zapisu), więc zmienia się tylko ze zmianą reguły (symulacji albo budowy gruntu), nie treści mapy: ręcznie (`vitest -u` albo edycja), z nazwaną regułą w commicie. Narzędzie je sprawdza i wypisuje z odmową.
- Nowy skrót trafia do linii asercji. Gdy jej tam nie ma (`CUT_BEFORE`), trafia w jedyne miejsce w pliku. Skrót niejednoznaczny narzędzie odrzuca. Po zapisie puszcza zapisane pliki jeszcze raz.
- Kod 0, gdy nic nie pada albo wszystko zapisano i testy przechodzą. W przeciwnym razie kod 1. `--out` zapisuje całość w JSON.
- Liczba wątków: `VITEST_MAX_WORKERS` (tools/test-rerun).
- Pamięć wyników (`tools/seki-cache`, ADR-0122 P22): wynik drzewa kodu sprawdzonego wcześniej (checkout z niezacommitowanymi plikami: `packages`, instalator kafli, lockfile, konfiguracja testów; źródła `tools/hashes/src`) narzędzie bierze z pamięci bez puszczania testów, z dopiskiem `[baza: z pamięci <klucz>]` w pierwszej linii. `--bez-pamieci` puszcza testy.
