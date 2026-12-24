Dwie zmiany z decyzji użytkownika 12.12 o tańszych przeglądach (OPT-3).

**`pnpm tiles:measure`** (`tools/review-probes`). Pomiar „przed i po” kroku ADR-0115, który dotąd każdy autor pisał od nowa. W każdym punkcie mierzy:
- kafle treści i ruchu oraz bajty przy rozruchu (`openMapTiles(port, at)`);
- czas otwarcia i `new GameSession` do ekranu gry;
- odczyty chunków spoza pamięci przez setup i N kroków;
- kafle pobrane po rozruchu i kafle w pamięci po krokach.

Z `--ref` sonda idzie też w worktree refu (jak `reach:equal`), a tabela pokazuje `ref→HEAD`. Pełne dane idą do JSON. Kod 1 przy odczycie ducha albo błędzie sesji. Odtwarza tabelę B3c6d3 co do bajta: START 16→12 kafli, (2800; 400) 16→4, NABRZEZE 16→9, (2300; 240) 16→12. Zastępuje 10 tur ręcznych sond (ok. 34 tys. znaków wejścia i wyniku) jednym poleceniem z ok. 1,4 tys. znaków wyniku.

**`docs/tory/lublin-kod.md`**. Mapa kodu toru Lublina w 80 liniach:
- gdzie co leży (plik i funkcja);
- niezmienniki z testami: `CONTENT_REACH`, `RENDER_READERS`, leniwe wysokości ze strażnikiem, histereza, duchy;
- narzędzia przeglądu;
- stan łańcucha B3c;
- jak ją aktualizować.

Opisuje origin/main d51094e3, a B3c6d3b zaktualizuje część o rozruchu i rendererze. Wzorzec: ARCHITECTURE.md (Kladov, 2021) obok ADR.

Kod gry bez zmian. Bramki: typecheck, lint, depcheck, code-health, test narzędzia i build.

Sprostowanie: treść commita 23c79e7d podaje 82 nazwy w backtickach, a mapa ma 187 unikalnych, każda znaleziona grepem w packages i tools.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
