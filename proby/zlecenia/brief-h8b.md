# Podział god objectów H8, kroki b do d: main.tsx (packages/app)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (przeczytaj najpierw). Umiejętność glitch-triage nie jest potrzebna: to refaktor. Baza origin/main; zanotuj sha. Źródło: /home/user/SpinalTap/.claude/worktrees/rejestr-1374/docs/plany/god-object-hunt-22-12.md i ADR-0031 (ograniczenia refaktoru). Zachowanie się nie zmienia: te same testy przechodzą bez zmiany asercji, złoty hash i migawka NPR bez zmian. Błąd znaleziony po drodze opisz w raporcie, nie poprawiaj. Krok a (lista modeli, city-prop-files.ts) jest zrobiony.
main.tsx ma 323 linie instrukcji na poziomie modułu, 50 zależności i 7 zmiennych let. Osobne commity, w tej kolejności:
b. 7 subskrypcji efektów gry (main.tsx ok. 395–405) do presenters/gameplay-fx.ts, z testem na atrapie portu: każde zdarzenie daje ten sam efekt co dziś, kolejność subskrypcji zachowana. Linia z HeatChanged to miejsce G-1520 i poświaty pościgu po wczytaniu: nie poprawiaj, opisz.
c. klawisze do hotkeys.ts, z testem.
d. parametry adresu do boot-params.ts, tryb referencyjny do reference-mode.ts, podpięcie debug do debug-wiring.ts.
W main.tsx zostaje kompozycja i pętla klatki. Podaj liczby przed i po (linie, zależności, let).
Kolizje: PR #1991 (szyby aut), fix/g1875-stan-po-wczytaniu; sprawdź, czy dotykają main.tsx.
Bramki: `pnpm gates` (VITEST_MAX_WORKERS=2, z korzenia worktree, ≥ 3500 s); nowy worktree: najpierw `pnpm install --offline --frozen-lockfile`. Nie kończ, dopóki każda bramka nie da wyniku. Małe commity, bez pusha, bez changelogu (gracz nic nie widzi), nie edytuj rejestru. Po pracy zmiana idzie do weryfikatora.
Raport do 1500 znaków też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/h8b-raport.md.
