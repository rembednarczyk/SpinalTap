# Brief B3c6d3b (ADR-0115): rozruch gry w przeglądarce nad kaflami wokół startu albo zapisu

Łańcuch Lublina B3c6 (polecenie użytkownika 10.12). Scalone: B3c6d3 (#1643, d51094e3): sesja gry umie działać nad kaflami wokół punktu (`openMapTiles(port, at)`, `MapTileStream`, `withTilesAt`, etap „Mapa” ekranu ładowania, wstrzymanie pętli, strażnik leniwej wysokości), ale `boot.ts` w przeglądarce nadal otwiera całe miasto, bo smoke nad `MAP_BOOT_AT` padł na błędzie strony w engine: `gateDogs` w `robodogs.ts` czyta przejścia całego miasta. Ten krok przełącza rozruch w przeglądarce na kafle wokół startu albo zapisu.

## Start
- Gałąź `feat/mapa-kafle-b3c6d3b` od `origin/main` (musi zawierać #1643: `git log origin/main --oneline | grep 1643`).
- Przeczytaj:
  - ADR-0115, sekcja „Wykonanie (B3c6d3, 12.12)” i opis B3c6d3b;
  - `docs/agenci-zasady.md` (zasady 12.12: test granicy każdej stałej progowej z mutacją; wpisy rejestrów ostatnim commitem `docs:`);
  - w scratchpadzie (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad): `skala-b3c6d3-raport.md` (lista czytelników engine, uwagi do B3c7/B3c8) i `v1643-raport.md` (uwagi U1-U4).
- Narzędzia przeglądu: `pnpm reach:equal origin/main`, `pnpm ring:edge origin/main [--points …] [--reach N]`.
- Zasady pracy: nie pushuj; tylko nowe commity, bez amend i reset; Conventional Commits po polsku ze stopką (także w commicie scalenia):
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
  Main wciągasz tylko `git merge origin/main -m "…"` ze stopką (nie `pnpm merge:main`, nie `tools/merge-main.sh`); po merge `pnpm map:bake:terrain`, `pnpm map:bake`, `pnpm tables:check`. Testy z katalogu głównego worktree, ciężkie przez `/home/user/bin/seki-heavy`. Nie używaj `npx`; narzędzia repo przez `pnpm exec`. Nie przełączaj gałęzi w cudzych worktree. Bez `git stash`. `rm` tylko z pełną ścieżką.

## Zakres
1. **Czytelnicy engine nad częścią kafli.** Z raportu B3c6d3: `robodogs.ts` (`gateDogs`), `pavilionsIn` i `planPavilionSigns`, `site-signs`, `site-drones`, `patrol-world`, `shop-geometry`. Każdy czyta tylko kafle w pamięci (przez `holds`/rejestr albo przez to, co już wczytane) i dobudowuje swoją część, gdy kafel wchodzi (`toEnter`), bez odczytu duchów. Engine jest obszarem Rendering; zmieniaj go najmniejszym krokiem i przez istniejące fasady (`BabylonRenderer`), bez nowych importów Babylona poza `packages/engine/src/babylon.ts`.
2. **Przełączenie rozruchu.** `boot.ts` otwiera kafle wokół `MAP_BOOT_AT` (nowa gra) albo punktu zapisu (wczytanie), resztę dociąga strumień. Smoke e2e nad częścią kafli bez błędu strony.
3. **Uwagi weryfikatora v1643 (warunek tego kroku):**
   - U1: kafel, który w grze nie przychodzi, nie może zatrzymać gry bez komunikatu; ponowienia z odstępem (np. wykładniczy backoff z limitem, wzorzec Retry with Exponential Backoff, AWS Architecture Blog / Google SRE) i komunikat z nazwą kafla oraz wyjściem do menu, test sesji z portem, który nie oddaje kafla (liczba żądań w N klatkach ograniczona).
   - U2: skrót `ready`/`pump`, gdy wszystkie kafle są w pamięci (dziś 0,17-0,26 ms na klatkę przy całym mieście).
   - U3: cofnij zbędną zamianę twardej spacji w `loading-screen.tsx`, jeśli nic jej nie wymaga.
4. **Test granicy** każdej nowej stałej (odstęp ponowień, limit) z mutacją: poszerzenie i usunięcie strażnika dają czerwień.
5. **Pomiar przed i po w przeglądarce:** kafle w pamięci po rozruchu w START i przy zapisie w QUAY i NABRZEZE, czas od kliknięcia do gry (smoke), wywołania rysowania i aktywne siatki w punkcie startu (budżety e2e), pamięć JS, jeśli da się zmierzyć.
6. **Limit zakresu** ok. 25 plików. Jeśli za dużo, oddaj spójną część: najpierw czytelnicy engine z testami (przeglądarka nadal całe miasto), przełączenie i U1 jako B3c6d3c w ADR.

**Wzorce:** Unreal World Partition (streaming source, „block on slow streaming”, komunikat i ponowienie przy braku komórki), Spatial Partition (Nystrom), Observer (GoF) dla wejścia kafla do czytelników renderera, Retry with Exponential Backoff, Fail Fast (Shore). Różnice opisz w ADR-0115, w nowej sekcji „Wykonanie (B3c6d3b, 12.12)”.

**Poza zakresem:** zwalnianie kafli (B3c8), GPS jako źródło ładowania (B3c7), zawężanie zasięgów.

**Przegląd:** weryfikator, potem kurator topografii (zmienia się to, co gracz widzi przy rozruchu: rozstawienie, sceny, psy, pawilony, znaki w punktach startu i zapisu).

## Wynik gry równy main
- Złoty hash bez zmian (nie aktualizuj; jeśli się zmienia, opisz i zatrzymaj się). `hashes:check`, test dwóch przebiegów Lublina, `tables:check`, `scan:diff origin/main report` bez nowych miejsc, orto 0, pomosty 19, `reach:equal` równe, zapis bez zmiany schematu (jeśli konieczna, zatrzymaj się i opisz).
- Migawka NPR i budżety e2e w punkcie startu równe main; jeśli migawka się zmienia, zatrzymaj się i opisz (nie aktualizuj sam).
- Świat po rozruchu nad częścią kafli równy grze nad całym miastem w obszarze wczytanym (sesja i, gdzie się da, stan renderera: liczba psów, pawilonów, znaków, dronów w promieniu).

## Testy
- Nowe testy dopisuj do istniejących plików (nowy plik przesuwa shardy CI; wyjątek z uzasadnieniem w commicie). Testy krótkie, miasto raz w `beforeAll`, limitów nie podnosimy. Każdy nowy test czerwony na mutacji. Logikę sprawdzaj testami sesji bez renderera (ADR-0046); przeglądarka tylko do rozruchu, migawki i budżetów.

## Bramki
typecheck, lint, depcheck; `tools/code-health`; `pnpm test:related`; `pnpm hashes:check`; złoty hash bez zmian; test dwóch przebiegów Lublina; `pnpm tables:check`; `pnpm orto:diff` (0); `pnpm scan:diff origin/main report`; `pnpm test:rerun sim core app persistence ui engine` (VITEST_MAX_WORKERS=2, przez seki-heavy); build; e2e lokalnie: `smoke.spec.ts` i `npr-perf.spec.ts` (`pnpm e2e e2e/<spec>.spec.ts`; jeśli przekroczy czas z obciążenia maszyny, powtórz raz i opisz, pełne e2e puści CI). Logi w `scratchpad/b3c6d3b/`.

**Nie kończ pracy, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”. Nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6d3b-raport.md` (jeśli zapis się nie uda, cały raport w wiadomości końcowej):
- pomiar przed i po; czytelnicy engine i dowód (test, mutacja); U1-U3; wzorce i różnice; bramki z logami; czego nie sprawdzono; obszary cudze; uwagi do B3c7 i B3c8;
- wpisy rejestrów sam ostatnim commitem `docs:`: (a) backlog (wpis B3c6d3 na „PR #1643”, nowy stan B3c6d3b) poleceniem `rej.py replace` z dokładnym fragmentem z origin/main; (b) odroczony dopisek przeglądu #1643: `bash /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1643-rej.sh` z katalogu głównego worktree (T-311); (c) własne wpisy T albo G;
- tytuł PR osobno i opis PR jako zwykły markdown, bez bloku kodu, zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM;
- hash commitu. W wiadomości końcowej skrót do 25 linii, po polsku, bez myślników em.
