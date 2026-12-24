# Brief B3c6d1 (ADR-0115): świat symulacji przy `setup` nad częścią kafli

Polecenie użytkownika 10.12: łańcuch Lublina B3c6 (a–d). Scalone: B3c6a (#1577), B3c6b1 (#1581), B3c6b2 (#1583), B3c6c (#1589). Wiersz B3c6d w planie ADR-0115 obejmuje sim, app, core, ui i engine, więc dzielę go na trzy kroki:
- **B3c6d1 (ten brief, sim):** świat symulacji przy `setup` i tablice pierwszego użycia bez odczytu duchów.
- B3c6d2 (sim): policja i pierścień ruchu, warunki D1–D6 z backlogu.
- B3c6d3 (app, engine, ui, core): rozruch z częścią miasta, etap `tiles` w `prepare(at)`, `toEnter` co klatkę, ekran błędu z ponowieniem, wspólna miara kafla i scenerii (k1453, G-1150), planer dronów, klatka wczytania przy nowej kamerze.

Wynik gry równy main przy całym mieście.

## Start
- Gałąź `feat/mapa-kafle-b3c6d1` od `origin/main` (zawiera #1589).
- Przeczytaj:
  - ADR-0115:
    - wykonania B3c6a, B3c6b1, B3c6b2 i B3c6c, w tym listy „Czego … nie robi”;
    - wiersze B3c6d i B3c8 planu;
    - punkty o `groundY` (`terrain.ts`) i `GroundField`.
  - `docs/backlog.md`: akapit „Cały Lublin”.
  - W scratchpadzie:
    - `skala-b3c6c-raport.md`, sekcja „Uwagi dla B3c6d”;
    - `v1589-raport.md`;
    - `k1589-raport.md`;
    - `skala-b3c6b2-raport.md`.
- Nie pushuj. Tylko nowe commity, bez amend i reset. Conventional Commits po polsku, ze stopką:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
- Testy uruchamiaj z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`. `rm` tylko z pełną ścieżką.

## Zakres
1. **Pomiar przed.** Sonda duchów, jak w B3c6b2 i B3c6c (`scratchpad/b3c6b2/probe/`, `scratchpad/b3c6c/`): `setup` świata symulacji nad pierścieniami startu, Nabrzeża i QUAY, z duchami zamkniętymi od początku i bez rozgrzewki.

   Tabela czytelników:
   - `GroundField` (pierwszy);
   - `crowd`, `parked-cars` i `barrier-room` (`use`, `ownWay`, `tilesNear`);
   - `byLane`, `onCarLane` i `nearCarLane` przy `setup`;
   - szwy i teren `stitchedChunk` (rampy, pomosty);
   - `lamp-hosts`;
   - `GAME_ACTORS`, `district-m0`;
   - `groundY`;
   - meble `furnitureNear`, `propsOf` i `inPassage` (przechodnio do 513 m);
   - `clearOfFurniture` i `clearOfGame`.

   Dla każdego czytelnika: liczba odczytów duchów i najdalszy chunk.
2. **Zmiana.** `setup` i tablice pierwszego użycia czytają tylko chunki wczytanych kafli. Każdy odczyt jest cały albo kończy się błędem ducha z nazwą chunka (Virtual Proxy, jak w B3c6b1). Nigdy mniej aut, ludzi czy barier.

   Wymagania szczegółowe:
   - `groundY` szuka chunka po siatce, jak `chunkAt`, zamiast przechodzić po wszystkich chunkach.
   - Leniwe liczenie nie zapamiętuje nieudanego wyniku nad duchem (k1498).
   - Gdzie czytelnik sięga za kafel, zasięg wczytania liczysz z danych (największy zasięg zapisany w treści chunka albo pieczony przez `pnpm map:bake` pod `tables:check`). Ręcznej listy nie piszesz.
3. **Limit zakresu.** Jeśli zakres przekracza ok. 25 plików, oddaj część zrobioną i opisz resztę w ADR-0115 jako B3c6d1b.

**Wzorce:**
- World Partition: aktor należy do jednej komórki.
- Virtual Proxy i duch (GoF, PoEAA).
- Indeks po siatce (Spatial Partition, „Game Programming Patterns”).
- Liniowe odniesienie ISO 19148, gdzie dotyczy ulic.

Różnice wobec tych wzorców opisz w ADR-0115, w sekcji „Wykonanie (B3c6d1)”.

**Poza zakresem:**
- policja i pierścień ruchu (D1–D6, B3c6d2);
- rozruch, `prepare(at)`, ekran błędu i planer dronów (B3c6d3);
- zwalnianie kafli (B3c8).

**Przy okazji, jeśli dotykasz tych plików:** uwagi v1589 do B3c8. Kierunek `at(nearest.s)` w wierzchołku łańcucha opisz w ADR i dodaj test w `road-chain-refs`. Dodaj też test `bayCars` i placu z całą ulicą na poziomie aut. Jeśli tych plików nie dotykasz, zostaw te uwagi.

## Wynik gry równy main
- Złoty hash bez zmian. Nie aktualizuj go. Jeśli się zmienia, opisz to i zatrzymaj się.
- `hashes:check` zielony.
- Test dwóch równych przebiegów Lublina zielony.
- `tables:check` zielony. Nowe tablice pieczesz przez `pnpm map:bake`, kolejność zielona w jednym przebiegu.
- `scan:diff origin/main report` bez nowych miejsc.
- orto 0.
- Zapis bez zmian.
- Tłum, auta i bariery po `setup` mają id, miejsca i kolejność równe main.

## Testy
- Nowe testy dopisuj do istniejących plików. Nowy plik testów przesuwa podział shardów CI (ADR-0083, ADR-0109). Fikstury z danymi są w porządku.
- Nowe testy mają być krótkie: bramka „Unit test time” dopuszcza nowy test do 50% limitu.
- Miasto budujesz raz, w `beforeAll(buildCity, CITY_BUILD_MS)`. Każdy hook, który buduje miasto inaczej (np. `session.newGame()`), też dostaje `CITY_BUILD_MS`. Limitów nie podnosimy.
- Test `setup` nad duchami uzbraja pułapkę od początku, bez rozgrzewki. O to chodzi w tym kroku.
- Każdy nowy test ma być czerwony na mutacji. Sondy trzymaj w scratchpadzie, wynik wpisz do raportu.

## Bramki
- typecheck, lint, depcheck;
- `tools/code-health`;
- `pnpm test:related`;
- `pnpm hashes:check`;
- złoty hash bez zmian;
- test dwóch przebiegów Lublina;
- `pnpm tables:check`;
- `pnpm orto:diff` (0);
- `pnpm scan:diff origin/main report`;
- `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2, przez seki-heavy);
- build.

**Nie kończ pracy, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”. Nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
Zapisz go do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6d1-raport.md`. Ma zawierać:
- pomiar: tabelę czytelników przed i po;
- zmiany z dowodami i mutacjami;
- wzorce i różnice wobec nich;
- bramki z logami (`scratchpad/b3c6d1/`);
- czego nie sprawdzono;
- obszary cudze;
- uwagi do B3c6d2 i B3c6d3;
- gotowe polecenie rejestru: `rej.py replace` dopisujące wynik po wpisie B3c6c w akapicie „Cały Lublin”.

Odpowiedz krótko: commity i nazwa gałęzi.
