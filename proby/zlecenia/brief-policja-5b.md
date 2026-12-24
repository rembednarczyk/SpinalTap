# Brief: ADR-0116 etap 5b (zapis jednostek w akcji i załoga)

Cel: jednostka policji na wezwaniu przeżywa zapis i wczytanie co do bitu, a w `dismount`/`engage` z radiowozu wysiada dwóch `tessen_guard`.

Wejścia (tylko to, budżet startu 30 tys.):
- `docs/adr/0116-hovercar-tessen-radiowoz.md`: §2 linia 77 (v56, lista `police` w zapisie), §4 linie 118-139 (stany, załoga, deptaki), „Wykonanie (etap 5a)” linie 491-532 (stan po 5a, odstępstwa do 5b).
- `docs/glitches.md`: wpis G-1211 (grep `### G-1211`), test przyjęcia i przyczyna.
- Mapa kodu `docs/tory/lublin-kod.md` (sekcja policji/zapisu, grep).
- Kod 5a: `packages/sim/src/world/police-lanes.ts`, `police-driver.ts`, system wezwań (grep `stage` / `police` w `packages/sim/src`), testy `packages/sim/test/police-call*.test.ts`.
- Zapis: `packages/core/src/save/save-snapshot.ts` (dziś `SAVE_SCHEMA_VERSION = 58`), `packages/persistence/src/migrations.ts`, `validate.ts`.
- Kroki: `docs/agenci-kroki/bramki.md`, `dowod.md`.

Zakres:
1. Zapis `session.police` (jednostki w akcji: bryła jak `CarSnapshot`, `stage`, `left`, cel, postęp drogi, liczniki LOD i objazdu, klucze załogi `security:<n>@<tick>`, G-202). Wersja 59, migracja 58→59 z pustą listą i testem. Patrol na rozkładzie zostaje poza zapisem.
2. Załoga: 2× `tessen_guard` wysiada w `dismount`, w `engage` jako wsparcie ochrony ADR-0029 (zapis z nim, licznik `HEAT_REINFORCEMENTS`), wsiada w `remount`. Walka przez istniejące AI ADR-0089, bez nowej. Deptaki: załoga pieszo po polu nawigacji od najbliższego punktu jezdni. Klipy wsiadania jak ADR-0097, jeśli są w sim; inaczej odstępstwo w raporcie.
3. Test przyjęcia G-1211: wezwanie daleko od gracza i blisko gracza (z ciałem), zapis i wczytanie w trakcie dojazdu oraz w `engage`: hash `session.police` i encji police/załogi po 120 i 600 krokach równy grze ciągłej, ziarna 3, 404 i trzecie. Ruch uliczny poza zakresem (zamierzone, ADR-0050).
4. Dowód `pnpm dowod` (test pada na origin/main), mutacje `pnpm mutate` (pominięte pole zapisu, brak migracji, załoga bez zapisu).
5. ADR: sekcja „Wykonanie (etap 5b)” krótko; G-1211 przez `python3 -I tools/rejestry/rej.py` (status w PR). Changelog `pnpm changelog:nowy` jeśli gracz widzi załogę.

Limity i zasady:
- Limit 25 plików, twardy. Gdy załoga nie mieści się razem z zapisem, oddaj zapis (5b1) z zielonymi bramkami, a załogę opisz jako 5b2.
- Złote hashe: jeśli się zmieniają, zatrzymaj się i podaj powód w raporcie (zmiana tylko decyzją użytkownika).
- Nie podnoś limitów, bez wyjątków `tools/test-time`; nowy test do 50% swojego limitu przy tempie main.
- Bramki: `pnpm gates --pkgs core,sim,persistence --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/policja-5b-gates`, czekanie `pnpm gates --wait`. Pełne test:rerun tylko CI.
- Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Nie pushuj. Najpierw `pnpm narzedzia`.
- Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
- Gałąź: `feat/adr0116-5b-zapis-zaloga`. Commity Conventional Commits po polsku ze stopką z pliku /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopka.txt.

Raport (do 2500 znaków) zapisz też do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/policja-5b-raport.md: co zrobione, liczby dowodu i mutacji, bramki, odstępstwa, czego nie sprawdzono.
