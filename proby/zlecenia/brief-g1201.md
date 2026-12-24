# Brief: G-1201 (glitch-fixer)

Wpis w `docs/glitches.md` (### G-1201): obrót „unstuck” wyzwala się dla auta z jednym kołem na stopniu 0,3 m, które samo by wyjechało. Wykrycie utknięcia (G-1198, PR #1549, `packages/sim/src/world/vehicle/righting.ts`) bierze nacisk kół < 0,75·m·g·up (BEARS) i prędkość < 0,5 m/s (STILL.v). Jedno koło na bloku 0,3 m daje nacisk 53-66%, więc wszystkie 4 modele dostają po 3 s obrót na koła (1-2 razy, podwójny w 22/54 przypadków) i przesuwają się o 0,3-0,6 m, choć wstecz wyjechałyby same. Auto pełznące poniżej 0,5 m/s też dostaje obrót.

Kontekst: raporty w scratchpadzie `g1198-raport.md` (sekcja „Runda 2”, wzorzec „unstuck”), `v1549-raport.md` (sondy: pas 0,3 m między kołami to słuszne wyzwolenie; jedno koło na bloku 0,3 m wątpliwe; krawężnik 0,15 m; stopień 0,3 m jedną stroną). Testy: `vehicle-high-centred.test.ts`, `vehicle-bank.test.ts`, `vehicle-righting.test.ts`.

Wzorzec: „unstuck” z gier wyścigowych (wykrycie braku postępu przy próbie jazdy, np. respawn/reset po N s bez postępu przy gazie; Unreal ChaosVehicle i gry Codemasters/Forza używają „no progress while throttle”). Kandydaci z weryfikacji: test postępu pod gazem albo nacisk tylko kół napędzanych zamiast samego nacisku. Auta bez kierowcy (zaparkowane, porzucone) nie mają gazu, więc dla nich zostaje kryterium nacisku: opisz, jak to łączysz, i czym różnimy się od wzorca.

Zasady:
- Pakiet sim. Najpierw test, który pada na main: jedno koło na stopniu 0,3 m, gaz wstecz: auto wyjeżdża bez obrotu na koła (4 modele, mediana trzech ziaren). Przypadki, które muszą zostać jak są: pas 0,3 m między kołami (obrót i odjazd), 18/18 aut z krawędzi uskoku 1,5 m (G-1198) wyjeżdża, brak fałszywych wyzwoleń na zboczach do 35%, krawężnikach 0,15 m, progu 0,12 m. Brak podwójnego obrotu tam, gdzie wystarczy jeden.
- Zapis i wczytanie w trakcie odliczania deterministyczne; jeśli dodajesz pole stanu, sprawdź, czy wchodzi do zapisu (zmiana schematu wymaga podbicia SAVE_SCHEMA_VERSION i migracji: zgłoś, zanim to zrobisz).
- Złoty hash w `determinism.test.ts`: nie aktualizuj, zgłoś liczbę i powód, jeśli się zmienia.
- Bramki: `pnpm test:related`, `pnpm typecheck`, `pnpm lint`, `pnpm test:rerun sim` (przez seki-heavy), code-health. Z katalogu worktree. Plik w `changelog.d`, jeśli widoczne dla gracza.
- Tylko nowe commity, bez amend/reset. Nie pushujesz. Nie kończ, dopóki każda bramka nie da wyniku.
- Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1201-raport.md` (dowód pada/przechodzi, liczby przed/po na sondzie v1549, wzorzec i różnice, skutki uboczne, polecenie `g-status`). Odpowiedź krótko po polsku, bez myślników em.
