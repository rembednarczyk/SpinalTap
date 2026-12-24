# Brief B3c6d1c (ADR-0115): `setup` nad startem i Nabrzeżem bez odczytu duchów

Polecenie użytkownika z 10.12 dotyczy łańcucha Lublina B3c6. Scalone: B3c6a (#1577), B3c6b1 (#1581), B3c6b2 (#1583), B3c6c (#1589), B3c6d1 (#1594), B3c6d1b (#1599). Po B3c6d1b odczyty duchów przy `setup` (start / Nabrzeże / QUAY) to 141 / 431 / 0. Ten krok ma dać 0 / 0 / 0 na prawdziwym rejestrze z duchami zamkniętymi od początku. Wynik gry ma być równy main przy całym mieście.

## Start
- Gałąź `feat/mapa-kafle-b3c6d1c` od `origin/main`. Main musi zawierać #1599: `git log origin/main --oneline | grep 1599`.
- Przeczytaj:
  - ADR-0115: „Wykonanie (B3c6d1b, 11.12)” i „Czego B3c6d1b nie robi (B3c6d1c)” (lista i propozycje), sekcję 6 o szwach i pomostach;
  - `docs/backlog.md`: akapit „Cały Lublin”;
  - w scratchpadzie: `skala-b3c6d1b-raport.md` (tabela czytelników, „Uwagi na dalsze kroki”), `v1599-raport.md`, `k1599-raport.md`, `k1594-raport.md` (uwaga o `bridges`).
- Zasady pracy:
  - Nie pushuj. Tylko nowe commity, bez amend i reset.
  - Conventional Commits po polsku, ze stopką (także w commicie scalenia):
    `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
    `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
  - Main wciągasz tylko `git merge origin/main -m "…"` ze stopką. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh` (nie dodają stopki); tablice po merge przelicz osobno (`pnpm map:bake`, `pnpm tables:check`).
  - Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`.
  - Bez `git stash`. `rm` tylko z pełną ścieżką.

## Zakres (lista z ADR, B3c6d1c)
1. **Pomiar przed.** Sonda duchów (`p-setup` autora B3c6d1b) z rejestrem zamkniętym od początku, bez rozgrzewki, nad startem, Nabrzeżem i QUAY. Tabela czytelników, którzy jeszcze czytają duchy.
2. **Zmiana.**
   - Miejsca tłumu per chunk (`crowdSpotsOf(chunk)`) z kotwicą i pieczonym zasięgiem przesunięcia, `chunkSpots` z `ACTIVITY_SPOTS` (jak `nearGame` w B3c6d1b); bez pieczenia listy punktów całego miasta.
   - `CROWD_BLOCKS` i bloki scen przy miejscu sceny.
   - Zasięg treści chunka przez szwy, rampy i pomosty, pieczony z danych; pierścień treści czyta tylko chunki z całym zasięgiem w kaflach (albo kafle zasięgu dociągane razem), bez ręcznej listy. Meble `inBuilding`/`inPassage` sąsiada w tym samym zasięgu.
   - `bridges` jako pośrednik per most z pudełkiem z `GroundPlan.decks`, bez nowego członka `GroundField` (limit 20).
   - Każdy odczyt jest cały albo kończy się błędem ducha z nazwą; nigdy mniej obiektów. Leniwe liczenie nie zapamiętuje nieudanego wyniku (k1498); test pada przy mutacji „zapamiętaj przed odczytem” i przy częściowej awarii jednej listy (lekcja z #1599: fikstura psująca wszystkie listy naraz nie łapie przestawionej kolejności).
   - Pamiętaj o sprzątaniu przy zwrocie chunka (lekcja v1594: wczesny return pominął `resident.delete`).
3. **Test integracyjny:** zero odczytów duchów przy `setup` nad startem, Nabrzeżem i QUAY z rejestrem zamkniętym od początku. Mutacja „czytelnik sięga po całe miasto” daje czerwony wynik.
4. **Limit zakresu.** Ok. 25 plików. Jeśli więcej, oddaj zrobioną część, resztę opisz w ADR (B3c6d1d). `StreamCatalog` ma 20 członków: następny wymaga podziału.

**Wzorce:** World Partition (Unreal, warstwa „always loaded” dla pieczonych danych), Virtual Proxy i duch (GoF, PoEAA), Spatial Partition („Game Programming Patterns”), Lazy Load z „gotowe dopiero po udanym liczeniu” (PoEAA), pieczenie z testem równości. Różnice opisz w ADR-0115, w sekcji „Wykonanie (B3c6d1c)”.

**Poza zakresem:** policja i pierścień ruchu D1–D6 (B3c6d2); rozruch, `prepare(at)`, ekran błędu, planer dronów (B3c6d3); zwalnianie kafli (B3c8).

**Przegląd:** zmiana dotyka zasięgu treści `lublin` i terenu, więc po niej przegląd `topography-curator`; zadbaj, żeby orto i skan dały wynik w logach.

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
Zapisz do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6d1c-raport.md`. Ma zawierać:
- pomiar: tabela czytelników przed i po;
- zmiany z dowodami i mutacjami;
- wzorce i różnice wobec nich;
- bramki z logami w `scratchpad/b3c6d1c/`;
- czego nie sprawdzono;
- obszary cudze;
- uwagi do B3c6d2 i B3c6d3;
- gotowe polecenie `rej.py replace`, które dopisuje wynik po wpisie B3c6d1b w akapicie „Cały Lublin”;
- gotowy opis PR zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM.

Odpowiedz krótko: lista commitów i nazwa gałęzi.
