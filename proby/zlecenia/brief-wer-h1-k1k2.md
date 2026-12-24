# Weryfikacja: H1 K1+K2 (tabela SESSION_PARTS, bez zmiany zachowania)
Najpierw przeczytaj /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Worktree autora (tylko odczyt): /home/user/SpinalTap/.claude/worktrees/agent-a0991762af6b536b8, gałąź refactor/h1-session-parts. Raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/h1-k1k2-raport.md (twierdzenia do sprawdzenia), opis PR-a: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-h1-k1k2.md, plan: docs/plany/plan-h1-reset-22-12.md w origin/main.
Własny worktree pod /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad (usuń po pracy, tylko swój); VITEST_MAX_WORKERS=2, bez pełnych bramek, bez przeglądarki. Maszyna obciążona: jeden przebieg naraz, polecenia krótkie.
Werdykt: PRZYJĘTE albo NIE PRZYJĘTE. Szukaj powodów, by nie przyjąć:
1. K1 (sam plik testu session-order) przechodzi na kodzie sprzed zmiany (origin/main) i po niej, bez edycji.
2. Usunięte drugie `wave1.inbox.clear()` w loadSnapshot: czy `wave1.reset` czyści skrzynkę, i czy cokolwiek między `takeGame` a dawnym miejscem czyszczenia (w tym `render(0)`, zdarzenia z magistrali, gps, hologram, inne kontrolery) może do niej coś włożyć. Napisz własny przypadek: wiadomości w starej grze, wczytanie zapisu, skrzynka pusta; także wczytanie z tytułu i z ekranu śmierci.
3. Przeniesienie `wave1/wave2/gps.reset` przed `HudSync.reset`: czy któryś z nich czyta stan HudSync (w3Mission, faraHolo, district) albo wysyła do renderera coś, co potem kasuje reset.
4. `leaveGame` przy wyjściu do tytułu i ponownie przy następnej grze: drugie wywołanie nic nie robi, nie buduje leniwej symulacji.
5. `difficulty.reset` względem dawnego `sync()` w tym samym miejscu; `this` i metody prywatne (MetroController.leave) nie są wołane przypadkiem.
6. Powody przy wpisach `keeps`: sprawdź w kodzie, czy są prawdziwe. Fałszywy powód to uwaga, a brakujący reset, którego nie ma też dziś, to znana luka z planu (P1–P4) albo nowy glitch do rejestru.
7. Próbne scalenie z origin/main (jest tam #2016) i z origin/fix/g1878-zapis-po-bledzie (#2019): konflikty i testy dotkniętych plików, `tsc` pakietu app.
Raport do 1500 znaków, też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wer-h1-k1k2.md.
