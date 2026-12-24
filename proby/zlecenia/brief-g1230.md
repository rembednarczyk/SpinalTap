# Brief: G-1230 (S3) krótkie auta przewracają się przez maskę

Repo /home/user/SpinalTap, gałąź `fix/g1230-przewrotka-przez-maske` od origin/main (po #1597 i #1598). Pracujesz w swoim worktree. Tylko nowe commity, bez amend/reset/force; nie pushujesz. Ciężkie komendy przez /home/user/bin/seki-heavy. `rm` z pełną ścieżką. Po polsku, bez myślników em.

## Glitch
Wpis G-1230 w docs/glitches.md (przeczytaj cały). Po G-1227 (#1597: pary lustrzane punktów nadwozia rozwiązywane razem, blokowy solver Box2D, restytucja pary 0,4 od 1 m/s, packages/sim/src/world/vehicle/body-ground.ts i contact.ts) wywrotki w nieckach to pochylenie przód-tył:
- hatchback w niecce 0,6 x 7 m przy 20 m/s, każde ziarno;
- hatchback na garbie 0,6 x 7 m przy 25 m/s, 3 z 3 ziaren (przed #1597 zostawał na kołach, to regresja #1597);
- datsun w rowie 0,6 x 6 m przy 15 m/s z ziarnami ±(0,021; 0,011); tu restytucja pary współprzyczynia (z e = 0 nie przewraca się).
Hatchback w niecce przewraca się też z e = 0 (5 z 7 ziaren), więc mechanizm główny to uderzenie zderzaka w przeciwległe zbocze (pochylenie ok. -3 rad/s), potem tył i tylne zawieszenie dają +2 rad/s.

Materiały: raport autora G-1227 /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1227-raport.md, raport weryfikatora /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1597-raport.md, sondy autora /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1227/probes/ (w tym sonda 1440 grup rów/garb/niecka i sonda krawężnika 576 przypadków).

## Zadanie
1. Najpierw ustal przyczynę pomiarem (ślad impulsów i prędkości kątowej pochylenia krok po kroku), dopiero potem poprawka. Podnoszenie progów testów nie jest poprawką.
2. Wzorzec: podaj nazwę i źródło (np. sposób, w jaki PhysX Vehicles, Bullet btRaycastVehicle albo Box2D traktują uderzenie nadwozia, restytucję progową, rozdział impulsu między nadwozie a zawieszenie) i opisz, czym się różnimy i dlaczego.
3. Test: w istniejącym pliku packages/sim/test/vehicle-bank.test.ts (nie twórz nowego pliku). Test z rejestru: hatchback w niecce 0,6 x 7 m przy 20 m/s, hatchback na garbie 0,6 x 7 m przy 25 m/s, datsun w rowie 0,6 x 6 m przy 15 m/s zostają na kołach (mediana minUp >= 0,5, 3 ziarna, w tym ±(0,021; 0,011)). Zdejmij też wyjątek dla hatchbacka z testu G-1227 w tym pliku, jeśli poprawka na to pozwala. Test pada bez poprawki i przechodzi z nią (pokaż oba wyniki).
4. Warunki twarde (zmierz na main i na HEAD, podaj tabele):
   - sonda 1440 grup: w żadnej rodzinie (rów, garb, niecka) więcej wywrotek niż na main (main po #1597: 14 / 1 / 6);
   - sonda krawężnika: wjazdów 0,3 m nie mniej niż na main (137/144), a celem jest powrót do 140/144 (G-1231, ten sam mechanizm odbicia nadwozia; jeśli twoja poprawka naprawia G-1231 przy okazji, napisz to, ale nie rozszerzaj zmiany specjalnie dla niego);
   - testy G-1198, G-1201, G-1202, G-1203, G-1213, G-1217, G-1218, G-1220, G-1226, G-1227 przechodzą;
   - spoczynek i jazda wolna po płaskim bit w bit jak na main, energia nie rośnie.
5. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz w raporcie, która reguła go zmienia; decyduje użytkownik.

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `test:rerun sim` (cały pakiet sim), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1230/bramki.*.log. Plik w changelog.d/.

Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1230-raport.md: przyczyna z pomiaru, wzorzec, zmiana, tabele sond main/HEAD, dowód testu, bramki, czego nie sprawdzono, polecenia `python3 -I tools/rejestry/rej.py` (g-status, g-note, ewentualne g-new) i gotowy opis do PR (zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM). Hash commitu w raporcie.
