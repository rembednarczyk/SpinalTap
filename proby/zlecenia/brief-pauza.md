# G-1941, G-2091, G-2036, G-2037: pauza bez drżenia, światło drona, dwie luki testów ruchu
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/pauza, gałąź fix/pauza z origin/main (baza porównań: `git merge-base HEAD origin/main`). Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-1941` (tylko odczyt). Praca LEKKA: jeden vitest naraz, przeglądarka najwyżej raz.

## Osobny commit i test na wpis
Najpierw odtwórz błąd na bazie. Czego nie da się odtworzyć, zostaje bez poprawki, z opisem próby.
1. **G-1941** W pauzie obraz drży o krok symulacji, kroki bohaterki dalej słychać, z kodu wygasają też lasery snajperów. Opis i sonda: `docs/plany/audyt-kodu-22-12-postacie-kamera.md`, K3. Cel: dopóki symulacja stoi, dwa kolejne kadry są takie same co do położenia ludzi, aut, dronów, kamery i efektów walki, a dźwięki świata nie odmierzają czasu. Wznowienie bez skoku i bez nadrabiania. Znajdź wszystkie stany, w których symulacja stoi (menu pauzy, okna zatrzymujące grę, czekanie na kafle przez `holding()`, tryb zdjęć lub zamrożenie e2e, jeśli jest) i zrób to jedną drogą, bez listy wyjątków w każdym widoku. Rzeczy, które w pauzie mają żyć (animacja menu, podgląd postaci w ekwipunku, muzyka), żyją dalej. Sprawdź też obrót kamery w pauzie i zmianę wielkości okna. Pogoda i neony: ustal, co robią dziś, i nie zmieniaj ich bez powodu; napisz w raporcie.
2. **G-2091** `DroneViews.hide()` nie gasi światła reflektora sceny. Do tego brakujące testy z wpisu: kadr drona ciaśniejszy o 0,3 m, plama na stopniu, czyszczenie zakresów w `Fleet.rebuild`.
3. **G-2036** Dwie sceny testowe: wrak przy miejscu pojawiania auta oraz strzał i panika w zwolnionym świecie. Kod jest dobry, zmieniasz tylko testy; dowodem są mutacje opisane we wpisie.
4. **G-2037** `test:related` przy zmianie `traffic-system`, `traffic-yield`, `traffic-spawn` i `traffic-clock` wybiera `traffic.test` i `vehicle-traffic-struck`. Nie podnoś limitu 40 plików i nie rób listy ręcznej, jeśli wybór da się poprawić u źródła; pokaż, co wypada z wyboru dla pięciu innych zmian przed i po.

## Warunki
Złoty hash bez zmian. Każdy test ≤ 50 % limitu, długie sceny dzielone. Zdarzenie nazwane w ponad 20 plikach testów psuje `tools/test-related`. Zanim napiszesz nowy plik testu, sprawdź, czy nie istnieje.

## Dowód
Test każdego wpisu pada bez poprawki. Mutacje docs/mutacje/pauza.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, plus wszystkie testy packages/app w tle. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-pauza.md: pierwszy wiersz „Naprawia: …” tylko wpisy domknięte, zakończenie jak w S/pr-p1d-2c.md; plik w changelog.d.

## Kolizje
`okna3` zmienia okna `packages/ui`, `hud.tsx`, `save-controller.ts`, `traffic-push.ts` i może ruszyć `session-loop.ts` przy tle tytułu (G-2166): zmieniaj tam jak najmniej linii. `tulow` zmienia `packages/engine/src/renderer/character-*` i ruch postaci, `malunek` ściany: nie ruszaj ich, a jeśli pauza wymaga zmiany w widoku postaci, zrób ją jedną linią z zewnątrz (czas równy 0). Rejestru nie edytujesz; znaleziska poboczne w raporcie.
