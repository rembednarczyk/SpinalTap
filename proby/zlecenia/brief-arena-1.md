# Arena mechanik, krok 1: jeden wspólny sposób uruchomienia gry i próba w Node

S=/tmp/claude-0/s/999399459739/scratchpad. Najpierw S/brief-rules.md. Plan: S/plan-sandbox-razem.md (PR 1 i PR 5; PR 2-4 zastąpił `pnpm podglad`, nie rób ich). Decyzja użytkownika: docs/decyzje.md:777 pkt 6: plac z przeciwnikami, osłoną, schodami i autem, gotowe sytuacje, także pod linkiem na telefon, przed paczką nóg.
Worktree /home/user/SpinalTap/.claude/worktrees/arena, gałąź feat/arena-1, baza origin/main. Pakiety zainstalowane.

## Po co arena
Ruch (nogi, ręce, tułów, osłona, cios) ocenia się dziś w pełnej grze: start 60-100 s i trudno powtórzyć tę samą chwilę. Arena to osobna strona tej samej gry: mały plac, ta sama symulacja, ten sam render, sytuacja odtwarzana identycznie za każdym razem.

## Krok 1a: próba bez kodu w repo (najpierw, do ok. 30 minut)
W Node, bez przeglądarki: własny świat przez `chunks` (`packages/sim/src/simulation.ts:148,160-168`, wzór `packages/app/test/melee-stage.ts`): płaski plac, schody i pochylnia, Seki i dwóch gangerów, 60 s symulacji. Sprawdź, czy da się bez błędu „tile is not loaded” (`sim/src/content/lublin/tile-registry.ts:48`), jakie kafle są minimalnie potrzebne i czy dwa przebiegi z tym samym ziarnem dają te same pozycje. Podaj czas startu i kroku. Gdy się nie da, opisz przyczynę i najmniejszą zmianę, zanim napiszesz cokolwiek dalej.

## Krok 1b: wspólne wydzielenia w `packages/app`, gra bez zmian
Tylko to, co arena naprawdę weźmie:
- opcje renderera z `main.tsx` → `game-renderer.ts`;
- pora dnia z `controllers/hud-sync.ts` → `presenters/time-of-day.ts`;
- wywołanie `renderSync.sync` z `session-loop.ts:66` → `world-view.ts`;
- rozdział stron po kaflach startu → `boot.ts`.
Każde wydzielenie osobnym commitem. Czego arena nie potrzebuje, zostaw na miejscu. Krótki ADR (następny wolny numer; sprawdź `docs/adr/README.md`): czym jest arena, czego nie rozstrzyga (ostateczna ocena zawsze z pełnej gry), dlaczego osobna strona, jak pilnowana zgodność.

## Dowód
- Test w Node: nagrywający `RenderPort` dostaje te same wywołania przed wydzieleniem i po nim, na tym samym ziarnie, dla startu gry, zmiany pory dnia, wczytania zapisu i 5 s ruchu. Test pada, gdy usunie się porę dnia albo jeden z argumentów `sync`.
- Złoty hash bez zmian. Zachowanie w przeglądarce sprawdza e2e w CI.
- Mutacje na GitHubie: S/mutacje-ci.md. `pnpm gates` raz na końcu.

## Kolizje
Farba (worktree `farba`) zmienia `packages/app/src/boot-params.ts` i test do niego: nie ruszaj ich. Nie ruszaj też `packages/engine/src/renderer/{character-animation,arm-*,sheet-*}.ts`, `packages/engine/src/npr/*`, `mapcity/superstructure/*`. Arena nie może wejść do zwykłej gry: żadnego nowego kosztu startu, pobierania ani menu.

## Poza zakresem (następny krok, osobny PR)
Strona `?arena`, sytuacje `stop`, `chod`, `cios`, pasek klatek; potem osłona, auto, panel i link na telefon.

## Oddajesz
Commity, opis PR w S/pr-arena-1.md (bez linii tytułu, z końcówką jak w innych opisach S/pr-*.md), wynik próby 1a z liczbami oraz listę plików i kolejność prac dla strony areny, żeby następny krok mógł ruszyć od razu.
