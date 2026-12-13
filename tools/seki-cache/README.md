# tools/seki-cache: pamięć wyników ciężkich narzędzi (ADR-0122 P22)

Bazę, którą narzędzie policzyło raz dla danego kodu, następny przebieg bierze z pamięci zamiast zajmować slot `seki-heavy`.

```
pnpm seki-cache [--narzedzie <nazwa>] [--wyczysc] [--help]
```

- Klucz: narzędzie, drzewo kodu, hash plików narzędzia (`toolVersion`, z plikiem `src/cache.ts`) i argumenty. Drzewo to poddrzewa `CODE_PATHS` (`packages`, `tools/osm-import`, `tools/city-cache`, `pnpm-lock.yaml`, `vitest.config.ts`, `tsconfig.base.json`) z `git ls-tree`, nie commit: scalenie albo commit z samą dokumentacją trafia w pamięć. Dla `HEAD` drzewo checkoutu z niezacommitowanymi i nieśledzonymi plikami (`workTreeOf`, kopia indeksu, indeks wołającego bez zmian). Pliki ignorowane przez git nie wchodzą do klucza.
- Katalog `$SEKI_CACHE/<narzędzie>/<klucz>.json` (domyślnie `/tmp/seki-cache`, poza repo, wspólny dla worktree). `SEKI_CACHE=off` wyłącza pamięć. Zapis przez plik tymczasowy i `rename`. Wpis zepsuty albo z innym kluczem jest usuwany i liczony od nowa. Powyżej `SEKI_CACHE_MB` (500) znikają najdawniej czytane.
- Użytkownicy: `car:probe` (każda rodzina, obie strony), `reach:equal` i przez niego `lublin:pomiary` (strona refu), `hashes:check` (wynik drzewa). Każdy ma flagę `--bez-pamieci` (liczy od nowa i nadpisuje wpis) i przy trafieniu pisze `baza: z pamięci <klucz 8>`.
- Bez pamięci: `bench:ab`, `bench:memo`, sterta i kafle w `lublin:pomiary`, bo niosą czasy (`tools/bench-ab/README.md`, „Bez pamięci wyników”).
- Test `test/cache.test.ts` (atrapa liczenia zlicza wywołania), mutacje miary w `docs/mutacje/adr0122-e14.json` (8/8 czerwone).

Pomiar zysku na dzienniku `seki-heavy` z 12.12 (od 20:24Z, 32 przebiegi tych narzędzi, 2940 s): 8 trafiłoby w pamięć w całości, czyli 6 z 19 `hashes:check` i 2 z 6 `car:probe --ref`, razem ok. 380 s mniej.
