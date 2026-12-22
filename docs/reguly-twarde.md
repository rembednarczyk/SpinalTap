# Reguły twarde: pełne brzmienie

`CLAUDE.md` trzyma te reguły w skrócie, po jednym zdaniu (ADR-0121 (c)). Tu jest ich pełne brzmienie, przeniesione z `CLAUDE.md` 12.12 bez zmian treści. Zmiana reguły idzie tu i do skrótu w `CLAUDE.md` naraz.

## Granice pakietów (ADR-0001, ADR-0002)
- `core` nie importuje niczego spoza siebie. `sim` tylko `core`. UI nie zna `engine` ani `sim`.
- Babylon importuje wyłącznie `packages/engine/src/babylon.ts`.
- W `core` i `sim`: bez `any`, bez `Math.random`, `Date.now`, `performance.now`. Losowość przez `RandomPort`, czas przez `ClockPort`.
- Kolejność systemów ECS tylko w `createSystems()`.

## Bez god objectów (ADR-0031)
Plik źródłowy do 500 linii, funkcja i komponent do 120 (ESLint pilnuje; wyjątki tylko dla tabel z danymi). Klasa powyżej 20 metod to god object: zapadka `tools/code-health` trzyma listę z bazą, która tylko spada (`GOD_BASELINE=update` w commicie podziału), a nowa klasa ponad limit to czerwony test. Nowa funkcja w app dostaje własny kontroler i prezenter, w UI wąski interfejs intencji i hook, w engine własną część za fasadą `BabylonRenderer`.
Ta sama zapadka trzyma pola klasy (20), pola interfejsu (25), linie wykonywane na poziomie modułu (120) i importy pliku (40): baza zgadza się co do jednego i tylko spada, a przelicza ją komenda z `tools/code-health/README.md`.

## Schemat zapisu
Zmiana schematu zapisu: podbij `SAVE_SCHEMA_VERSION` i dodaj migrację w `packages/persistence/src/migrations.ts` z testem.

## Złoty hash symulacji
Zmiana reguł symulacji zmienia złoty hash podłogi testowej w `packages/sim/test/determinism.test.ts` (mały świat poza miastem: zmiana treści `lublin` ani tablic go nie rusza, a Lublin sprawdza tam test dwóch równych przebiegów bez złotej liczby). Aktualizuj go tylko ręcznie (`vitest -u`) i napisz w commicie, która reguła go zmieniła; `pnpm hashes:check --write` go nie zapisuje.

## Migawka NPR
Zmiana wyglądu NPR: `pnpm build && pnpm exec playwright test e2e/npr-perf.spec.ts --update-snapshots=all`, a nową migawkę obejrzyj przed commitem.

## Teksty dla gracza (ADR-0056)
Angielski domyślny, polski w opcjach. Nowy tekst trafia do katalogów `i18n/{en,pl}` w obu językach, a `core` i `sim` trzymają klucze, nie zdania. Skan `tools/i18n-scan` liczy polskie literały poza katalogami: baza tylko spada (`I18N_BASELINE=update`). Polski katalog zmieniasz tylko świadomie, bo gracz z polskim ustawieniem nie powinien widzieć zmian przy samym tłumaczeniu.

## Plik wejścia (ADR-0121 (c))
`CLAUDE.md` ma najwyżej 4096 B (test `tools/code-health/test/entry-size.test.ts`). Sekcja, która się nie mieści, przechodzi do pliku z tabeli „Gdzie szukać”, a w `CLAUDE.md` zostaje jedna linia odsyłacza.
