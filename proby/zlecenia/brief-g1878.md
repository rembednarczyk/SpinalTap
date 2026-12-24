# Paczka: zapis podnosi się po błędzie bazy (G-1878, G-1881)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (przeczytaj najpierw). Wpisy: /home/user/SpinalTap/.claude/worktrees/rejestr-1374/docs/glitches.md (grep po numerze). Uzasadnienie: docs/plany/paczki-glitchy-22-12.md punkt 4; audyt docs/plany/audyt-kodu-22-12.md (Z3, D1). Gałąź fix/g1878-zapis-po-bledzie od świeżego origin/main; zanotuj sha.
Sedno: indexed-db-store.ts trzyma w this.db ??= openDB(...) także odrzuconą obietnicę i nie obsługuje zerwanego połączenia (terminated, versionchange, close), a flush w autosave-controller.ts czyści oczekujące wyzwalacze i przesuwa sinceTick przed wynikiem zapisu. Część G-1881 (ponowienie przy ukryciu karty) weszła już w #2002: najpierw sprawdź w kodzie, co zostało, i nie rób tego drugi raz.
Kolejność: G-1878, potem G-1881. Każdy: test, który pada przed poprawką, osobny commit z numerem.
Pilnuj:
- jeden błąd otwarcia, zerwanie połączenia w trakcie zapisu i w trakcie odczytu: następna próba otwiera bazę od nowa i się udaje; trwała awaria dalej daje jasny błąd, bez pętli ponowień co klatkę;
- lista slotów nie pokazuje „brak zapisów”, gdy odczyt się nie udał: to ma być błąd, a nie pustka. Nowy tekst dla gracza tylko w i18n/{en,pl}, jeśli potrzebny;
- nieudany zapis nie nadpisuje i nie kasuje dobrego slotu; dwa zapisy naraz (ręczny i autozapis);
- nieudany autozapis zachowuje wyzwalacz i ponawia z rozsądnym odstępem, udany nie dubluje;
- tryb prywatny i brak IndexedDB: zachowanie jak dziś.
Schemat zapisu bez zmian, złote hashe bez zmian (zgody na nie nie ma).
Kolizje: #2017 (okna i HUD: app/controllers, main.tsx), plan H1 etap P4 (docs/plany/plan-h1-reset-22-12.md w worktree rejestru) zmieni potem autosave-controller.ts i save-controller.ts: numer gry i G-1994 zostaw dla niego, ale nie utrudniaj mu pracy. Strażnik z #2013 mierzy pola klas i kod modułu.
changelog.d z numerami, zwykłym językiem.
Bramki: `pnpm gates` (VITEST_MAX_WORKERS=2, z korzenia worktree, timeout ≥ 3500 s, w tle); nowy worktree: najpierw `pnpm install --offline --frozen-lockfile`. Dowód i mutacje według brief-rules. Maszyna obciążona innymi agentami: jeden przebieg naraz. Nie kończ, dopóki każda bramka nie da wyniku. Bez pusha, bez amend, nie edytuj rejestru; znaleziska poboczne do raportu. Zapowiedź „do potwierdzenia na urządzeniu” (Safari) zostaw w sekcji Niesprawdzone.
Opis PR-a: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-g1878.md (bez nagłówka z tytułem i bez linii Co-Authored-By). Raport do 1200 znaków, też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1878-raport.md.
