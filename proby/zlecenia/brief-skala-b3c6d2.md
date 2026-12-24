# Brief B3c6d2 (ADR-0115): policja nad częścią kafli (warunki D1–D6)

Polecenie użytkownika z 10.12 dotyczy łańcucha Lublina B3c6. Scalone: B3c6a (#1577), B3c6b1 (#1581), B3c6b2 (#1583), B3c6c (#1589), B3c6d1 (#1594), B3c6d1b (#1599), B3c6d1c (#1603: `setup` nad startem, Nabrzeżem i QUAY bez odczytu duchów, 0/0/0). Ten krok: wezwanie policji, powrót i patrole jednostek oraz pierścień ruchu z wyprzedzeniem wczytania działają nad częścią kafli bez odczytu duchów i bez cichej zmiany zachowania. Wynik gry ma być równy main przy całym mieście.

## Start
- Gałąź `feat/mapa-kafle-b3c6d2` od `origin/main`. Main musi zawierać #1603: `git log origin/main --oneline | grep 1603`.
- Przeczytaj:
  - `docs/backlog.md`, akapit „Cały Lublin”: „Warunki B3c6d dla policji (k1581)” D1–D6 (pełna treść warunków, przeczytaj dokładnie) i uwagę v1564 o kolistym porównaniu `patrolOn` (porównuj z zamrożoną liczbą z main);
  - ADR-0115: wykonanie B3c6b1, B3c6b2, B3c6d1c i „Czego B3c6d1c nie robi (B3c6d1d)”;
  - w scratchpadzie: `k1581` i `k1583` (raporty kuratora, jeśli są), `v1581`/`v1583`, `skala-b3c6d1c-raport.md` (uwagi do B3c6d2), `v1603-raport.md`.
- Zasady pracy:
  - Nie pushuj. Tylko nowe commity, bez amend i reset.
  - Conventional Commits po polsku, ze stopką (także w commicie scalenia):
    `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
    `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
  - Main wciągasz tylko `git merge origin/main -m "…"` ze stopką. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh`; tablice po merge przelicz osobno (`pnpm map:bake`, `pnpm tables:check`).
  - Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`.
  - Bez `git stash`. `rm` tylko z pełną ścieżką.

## Zakres (D1–D6 z backlogu)
1. **Pomiar przed.** Sonda odczytów duchów przy wezwaniu policji, powrocie (`wayBack`), patrolu (`beatOn`) i w `traffic-system` przy przejeździe pieszo i autem przez Krakowskie, Stare Miasto, Podzamcze i Nabrzeże, z kaflami wczytywanymi z opóźnieniem. Tabela czytelników.
2. **Zmiana** według D1–D6:
   - D1 pierścień pod wezwanie z kafli czytanych przez A*, nie z promienia 401 m;
   - D2 odcięcie A* tylko po koszcie f > NEAR_UNIT / v_min (równe main), nigdy po długości;
   - D3 bez `catch` błędu grafu, który zmienia wybór patrolu, `comingIn` albo pomija wezwanie; mutacja czerwona;
   - D4 `wayBack` i `beatOn` jednostki z dalekiego rewiru: kafle drogi powrotnej w pierścieniu albo znikanie poza widokiem z widocznym odcinkiem równym prefiksowi drogi miasta;
   - D5 test: siatka punktów W4 razy wolne patrole po filtrze pudełka; kafle czytane przez `laneRoute`, `startsToward` i `wayBack` w pierścieniu pod wezwanie; zero błędów not loaded;
   - D6 pierścień ruchu z wyprzedzeniem wczytania (zapas liczony z prędkości gracza w aucie i czasu wczytania kafla albo trasa dostępna dopiero z pełną domkniętą `then`), usunięcie przez `then` tylko poza widokiem; test przejazdu z opóźnionymi kaflami: zero usunięć `then` w widoku, zero not loaded, pojazdy w promieniu `SEEN_SHARE` jak nad całym miastem; mutacja bez wyprzedzenia czerwona; wersja indeksu `LaneGraph` jako licznik zmian zamiast `held.size`.
   - Każdy odczyt cały albo błąd ducha z nazwą; nieudane liczenie niczego nie zapamiętuje (k1498), testy z częściową awarią (lekcja #1599).
3. **Limit zakresu.** Ok. 25 plików. Jeśli więcej, oddaj spójną część (np. D1–D5 jako B3c6d2a, D6 jako B3c6d2b), resztę opisz w ADR.

**Wzorce:** A* z dopuszczalną heurystyką i odcięciem po koszcie (Hart, Nilsson, Raphael 1968), World Partition z wyprzedzeniem wczytania (streaming distance / loading range w Unreal World Partition, „prefetch” w strumieniowaniu otwartych światów), Virtual Proxy i duch (GoF, PoEAA), Lazy Load (PoEAA). Różnice opisz w ADR-0115, w sekcji „Wykonanie (B3c6d2)”.

**Poza zakresem:** krawędź pierścienia treści (B3c6d1d), rozruch, `prepare(at)`, ekran błędu, planer dronów (B3c6d3), zwalnianie kafli (B3c8).

**Przegląd:** zmiana dotyka grafu policji i pierścienia ruchu nad kaflami, więc po niej przegląd `topography-curator` (warunki k1581/k1583 są jego).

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
Zapisz do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6d2-raport.md`. Ma zawierać:
- pomiar: tabela czytelników przed i po;
- spełnienie każdego z D1–D6 z dowodem (test i mutacja);
- wzorce i różnice wobec nich;
- bramki z logami w `scratchpad/b3c6d2/`;
- czego nie sprawdzono;
- obszary cudze;
- uwagi do B3c6d1d i B3c6d3;
- gotowe polecenie `rej.py replace`, które dopisuje wynik po wpisie B3c6d1c w akapicie „Cały Lublin”;
- gotowy opis PR zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM.

Odpowiedz krótko: lista commitów i nazwa gałęzi.
