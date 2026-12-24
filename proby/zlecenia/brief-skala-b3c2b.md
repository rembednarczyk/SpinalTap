# Brief: ADR-0115 B3c2b (sim): czytelnicy całego miasta na polach `props` i `street` chunka startu

Repo: /home/user/SpinalTap, własny worktree, gałąź `feat/mapa-kafle-b3c2b` od origin/main (B3c2 scalony w #1463, fb09f615). Nie pushujesz. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c2b-raport.md, logi i sondy w scratchpad/b3c2b/.

## Najpierw przeczytaj
- CLAUDE.md (reguły twarde, testy ADR-0046, god objecty ADR-0031, topografia).
- ADR-0115: tabela „Plan B3c” (wiersz B3c2b), „Wykonanie (B3c2)”, „Plan dalej (dopisany w B3c2)” i „Dług B3c (dopisany w B3c2)”.
- Raporty B3c2: scratchpad/skala-b3c2-raport.md, kurator k1463-raport.md, weryfikator v1463-raport.md.

## Zakres (wiersz B3c2b)
- `PASSAGES` per chunk (przejście leży pod budynkiem chunka, zasięg jak `BUILDING_OVERHANG`): budynki chunka w `city.ts`, `inPassage` i `keepClear` w `street-props`.
- Rzeczy gry per scena: `MAP_GAME_PROPS` w mapie świata i `gameClearance` w `street-props` biorą sceny po ich terenie jak `cleared-buildings` (W-3, M0, kanał, targ Alchemii), zamiast liczyć `GAME_PROPS` całego miasta.
- `flights` w `barrier-room` per chunk (siatka schodów).
- Test: pole `props` chunka startu nad rejestrem wokół startu bez odczytu duchów (sonda szpiega z B3c2); po wejściu reszty kafli wynik równy całemu miastu. `street` czeka na B3c4 i B3c5, nie ruszaj aut ani sieci ruchu.
- Wynik dla gracza równy main (skróty treści, symulacji i zapisu jak w B3c2; złoty hash bez zmian; `scan:diff` bez zmian).

## Uwagi z przeglądów B3c2 do zrobienia przy okazji
- v1463: zapas zapytania o gospodarza latarni w `lamp-hosts.ts` (potrzeba `FURNITURE_ROOM` + 0,65 m, zapytanie daje + 1,0 m) nie ma testu granicznego; dopisz krótki test, który pada przy zwężeniu zapasu poniżej potrzeby.
- k1463: `W3_CLEARED` to `CLEARED_BUILDINGS` bez `CAR_WASH_AREA`, więc nowy prostokąt w `CLEARED_BUILDINGS` wpadnie do obszaru W-3. Jeśli przy okazji rzeczy gry per scena wyjdzie naturalny podział per scena, zrób go; inaczej dopisz do długu w ADR.

## Równoległa praca
Agent ogólny buduje etap 5 ADR-0116 (wezwania radiowozów: traffic-system, kierowca AI, zapis). Nie dotykaj ruchu ani pojazdów. Inny agent naprawia G-1141 (wysokość jazdy nad basenem W-3, driveHeightAt/waterAt); jeśli dotkniesz tych samych plików, napisz o tym w raporcie.

## Wzorzec
Lazy Load i Spatial Partition (Game Programming Patterns), streaming świata kafelkami; Proxy (GoF) dla niewczytanych chunków. Opisz w sekcji „Wykonanie (B3c2b)” ADR-0115, czym się różnimy.

## Lekcje repo
- `lazyArray`/`lazyRecord` to Proxy; w gorących pętlach zwykłe tablice albo funkcje z własną pamięcią (Proxy w sieci ruchu kosztowało +4,7% na krok). `keepClear`, `inPassage` i siatka schodów są blisko ścieżek tłumu: zmierz.
- Pole rekordu dodawane warunkowo spreadem daje dwie mapy V8; pola zawsze w literale.
- Leniwe miasto przenosi koszt do pierwszego testu pliku: oprawa `beforeAll(buildCity, CITY_BUILD_MS)` ze `story-helpers.ts` w app. Nowy test do 50% z 20 s (bramka czasu, #1451); każdy nowy test krótki. Grupuj dane miasta raz (mapa po komórkach), nie filtruj całego miasta w pętli.
- Pomiar w parach `bench:ab` dla kroku miasta i sesji, gdy zmieniasz czytelników w ścieżce symulacji.
- Vitest uruchamiaj z katalogu repo (`pnpm exec vitest run packages/sim/test/...`), z pakietu brak instalacji kafli.

## Bramki
`pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, testy sim/core/persistence i engine/app, `pnpm hashes:check`, `pnpm tables:check`, skan glitchy i `pnpm scan:diff origin/main report`, `tools/code-health`, `pnpm build`. Ciężkie komendy przez /home/user/bin/seki-heavy. Brak node_modules: `/home/user/bin/seki-heavy pnpm install --frozen-lockfile --offline`. Zmiana dotyka treści `lublin`, więc orkiestrator zleci przegląd `topography-curator`.

## Commity
Conventional Commits po polsku, małe; stopka każdego commita (także merge):
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu w treści. Nigdy amend, force-push, gołe `git stash`; `rm` z pełną ścieżką. Nie pushuj. Jeśli zakres przekroczy ok. 25 plików, podziel i opisz podział w ADR.

## Raport (po polsku, wprost, bez myślników em)
Gałąź i SHA, commity, co zrobione, liczby przed i po (odczyty duchów przy imporcie, czasy importu, paczka, bench:ab), dowody testów (mutacje), bramki z logami, czego nie sprawdzono, znaleziska w formacie `rej.py g-new` (z `--status zgłoszone`).
