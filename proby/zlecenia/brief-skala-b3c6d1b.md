# Brief B3c6d1b (ADR-0115): reszta świata symulacji przy `setup` nad częścią kafli

Polecenie użytkownika z 10.12 dotyczy łańcucha Lublina B3c6. Scalone są już B3c6a (#1577), B3c6b1 (#1581), B3c6b2 (#1583), B3c6c (#1589) i B3c6d1 (#1594).

B3c6d1 oddał teren symulacji, `groundY` po siatce i warstwę pasów (tłum, auta, bariery). Resztę ADR-0115 opisuje jako B3c6d1b w sekcji „Czego B3c6d1 nie robi”. Ten krok domyka `setup` bez odczytu duchów.

Wynik gry ma być równy main przy całym mieście.

## Start
- Gałąź `feat/mapa-kafle-b3c6d1b` od `origin/main`. Main musi zawierać #1594: sprawdź `git log origin/main --oneline | grep 1594`.
- Przeczytaj:
  - ADR-0115: wykonanie B3c6d1 i sekcję „Czego B3c6d1 nie robi (B3c6d1b)”, wiersze B3c6d i B3c8 planu;
  - `docs/backlog.md`: akapit „Cały Lublin”;
  - w scratchpadzie:
    - `skala-b3c6d1-raport.md` (sekcje „Uwagi do kolejnych kroków” i „Runda 2”);
    - `v1594-raport.md`;
    - `k1594-raport.md` (uwaga o `bridges`).
- Zasady pracy:
  - Nie pushuj. Tylko nowe commity, bez amend i reset.
  - Conventional Commits po polsku, ze stopką:
    `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
    `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
  - Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`.
  - Bez `git stash`. `rm` tylko z pełną ścieżką.

## Zakres (lista z ADR)
1. **Pomiar przed.** Sonda duchów z rejestrem zamkniętym od początku, bez rozgrzewki. Pierścienie: start, Nabrzeże, QUAY. Autor B3c6d1 zmierzył 141 / 431 / 305 odczytów.
   Pozycje do tabeli:
   - W-3 w `StreamCatalog` liczony od razu;
   - nawigacja Alchemii `worldNav()` w konstruktorze streamera;
   - `CROWD_SPOTS`, `SEAT_SPOTS` i `ACTIVITY_SPOTS` jako całe listy;
   - `clearOfGame` (miejsca gry, bloki `district-m0`, myjnia);
   - `CROWD_BLOCKS`;
   - meble czytane przechodnio (do 723 m);
   - zasięg szwów terenu (`groundY` przy pierwszym pytaniu czyta sąsiadów przez szwy);
   - `bridges` przy strzale i `deckLanding`.
2. **Zmiana.** Każdy z tych czytelników czyta tylko chunki wczytanych kafli albo pieczoną tablicę pod `tables:check` (`pnpm map:bake`). Każdy odczyt jest cały albo kończy się błędem ducha z nazwą. Nigdy mniej obiektów.
   - Leniwe liczenie nie zapamiętuje nieudanego wyniku (k1498). Na to test z mutacją „zapamiętaj przed odczytem”.
   - Zasięgi bierz z danych, bez ręcznych list.
3. **Test integracyjny:** zero odczytów duchów przy `setup` nad trzema pierścieniami, z rejestrem zamkniętym od początku. Mutacja „czytelnik sięga po całe miasto” ma dać czerwony wynik.
4. **Limit zakresu.** Jeśli zakres przekroczy ok. 25 plików, oddaj zrobioną część, a resztę opisz w ADR (np. B3c6d1c).

**Wzorce:**
- World Partition;
- Virtual Proxy i duch (GoF, PoEAA);
- Spatial Partition („Game Programming Patterns”);
- Lazy Load z „gotowe dopiero po udanym liczeniu” (PoEAA).

Różnice wobec wzorców opisz w ADR-0115, w sekcji „Wykonanie (B3c6d1b)”.

**Poza zakresem:**
- policja i pierścień ruchu, D1–D6 (B3c6d2);
- rozruch, `prepare(at)`, ekran błędu, planer dronów (B3c6d3);
- zwalnianie kafli (B3c8).

## Wynik gry równy main
- Złoty hash bez zmian. Nie aktualizuj go. Jeśli się zmienia, opisz to i zatrzymaj się.
- `hashes:check` zielony.
- Test dwóch równych przebiegów Lublina zielony.
- `tables:check` zielony, a nowe tablice zielone w jednym przebiegu.
- `scan:diff origin/main report` bez nowych miejsc.
- Orto 0.
- Zapis bez zmian.
- Świat po `setup` i po N krokach równy main co do skrótu, nad co najmniej trzema punktami.

## Testy
- Nowe testy dopisuj do istniejących plików, bo nowy plik przesuwa shardy CI.
- Testy mają być krótkie (do 50% limitu).
- Miasto budujesz raz, w `beforeAll(buildCity, CITY_BUILD_MS)`. Każdy hook, który buduje miasto inaczej, też dostaje `CITY_BUILD_MS`.
- Limitów nie podnosimy.
- Każdy nowy test ma być czerwony na mutacji.
- Gdy zmieniasz test, który nie jest twój, wyjaśnij to w commicie i pokaż, że mutacja, która dawała czerwony wynik na main, nadal go daje.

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
Zapisz do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6d1b-raport.md`. Ma zawierać:
- pomiar: tabela czytelników przed i po;
- zmiany z dowodami i mutacjami;
- wzorce i różnice wobec nich;
- bramki z logami w `scratchpad/b3c6d1b/`;
- czego nie sprawdzono;
- obszary cudze;
- uwagi do B3c6d2 i B3c6d3;
- gotowe polecenie `rej.py replace`, które dopisuje wynik po wpisie B3c6d1 w akapicie „Cały Lublin”.

Odpowiedz krótko: lista commitów i nazwa gałęzi.
