# Brief: weryfikacja PR #1657 (ADR-0115 B3c7, strona GPS jako źródło kafli)

Rola: change-verifier. Gałąź `feat/mapa-kafle-b3c7`, head fdb52c62, worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-abeda06fe44584aab` (tylko czytaj, nie przełączaj gałęzi; własne próby rób w swoim worktree: `git fetch origin feat/mapa-kafle-b3c7 && git checkout -b v1657 FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1657-raport.md`.

## Wejścia
- Diff: `git diff origin/main...FETCH_HEAD` (17 plików).
- ADR-0115, sekcja „Wykonanie (B3c7)” (grep), G-1117 i G-1262 grepem po ID w `docs/glitches.md`.
- Mapa kodu toru: `docs/tory/lublin-kod.md`.
- Bramki autora: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c7-gates` (nie powtarzaj). CI: `gh api "repos/rembednarczyk/SpinalTap/commits/fdb52c6206913609ea42e86d66f98d946c171e2c/check-runs?per_page=100"`.
- Raport autora w razie wątpliwości: `scratchpad/skala-b3c7-raport.md`.

## Sprawdź
1. Dowód: trzy nowe testy padają z kodem GPS z main i przechodzą z gałęzią (marsz do doków 9 zalewów → 1; wczytanie nad QUAY z koi_back zostaje na „loading”; plasterek raz na klatkę).
2. Ryzyka zgłoszone przez autora: postój gry na 1-2 klatki, gdy kafel dociągnięty przez GPS w pasie histerezy czeka na warstwę ruchu; pętla bez strażnika, gdy kafle przyszły, a punkt dalej nie jest w pamięci. Sonda albo test, czy to realne.
3. Czy dociąganie kafli przez GPS nie zmienia gry: `pnpm reach:equal`, `pnpm ring:edge`, złoty hash.
4. Czy G-1117 i G-1262 są rzeczywiście zamknięte (odczyt wysokości z kafla spoza pamięci).

Pytania o topografię i pierścień kafli (GPS poza pierścieniem rysowania) idą do kuratora osobno, nie oceniaj ich.

## Zasady
Nie edytujesz kodu. Bez npx (`pnpm exec`). Testy z katalogu głównego swojego worktree. Nie kończ, dopóki każde sprawdzenie nie da wyniku, i nie kończ tury z „czekam na wynik”.
