# Brief: G-1210 (S4) auto obrócone na koła przy krawędzi uskoku stacza się przez nią i dostaje drugi obrót

Repo /home/user/SpinalTap, gałąź `fix/g1210-staczanie-po-obrocie` od origin/main (po #1612 G-1209 i #1615). Pracujesz w swoim worktree. Tylko nowe commity, bez amend/reset/force; nie pushujesz. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh`; jeśli musisz wciągnąć main: `git merge origin/main -m "…"` ze stopką. Ciężkie komendy przez /home/user/bin/seki-heavy. `rm` z pełną ścieżką. Po polsku, bez myślników em.

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1210 w docs/glitches.md. Z G-1201 (sonda v1549, ziemia miasta 70,-50 z nałożonym uskokiem 1,5 albo 3 m, sedan/hatchback/van, 3 kursy, 3 gazy, 54 przypadki): w 21 z 54 przypadków auto po pierwszym obrocie stoi ok. 1,9 m od krawędzi na spadku ok. 4% w jej stronę, bez hamulca stacza się, zawisa przodem za krawędzią i dostaje drugi obrót. Źródło sondy: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1201-city.test.ts (skopiuj do swojego worktree jako plik tymczasowy, nie commituj; wyniki v1549r2-bench.txt w tym samym katalogu).

Pokrewne (nie naprawiaj ich tu, nie pogarszaj): G-1212 (szukanie miejsca trzyma kurs), G-1236 (odliczanie przewracania od nowa po dotknięciu koła), G-1239 (auto na bloku traci udział kół w ciężarze w postoju), G-1240 (porzucony van na tarce, obrót za obrotem).

Kontekst ostatnich zmian w packages/sim/src/world/vehicle/ (przeczytaj, nie psuj): G-1227 (#1597), G-1233 (#1602, keptContact, groundStillAt), G-1230 (#1605), G-1204 (#1610, edgeNormal w body-ground.ts), G-1209 (#1612, floorUnder, standsAt całym obrysem, atCap w righting.ts).

## Zadanie
1. Najpierw ustal przyczynę pomiarem: gdzie obrót stawia auto względem krawędzi, jaki jest spadek pod nim, czy auto po obrocie ma prędkość albo hamulec postojowy, czemu wybrane miejsce leży 1,9 m od krawędzi (co sprawdza `standsAt`/`fitsAt`, czy patrzy na nachylenie i odległość od uskoku). Podnoszenie progów testów nie jest poprawką.
2. Wzorzec: podaj nazwę i źródło (np. respawn/unstuck w grach wyścigowych: miejsce z marginesem od krawędzi i na płaskim, test nachylenia jak `walkable slope` w nawigacji, hamulec postojowy po teleporcie, uśpienie ciała po resecie w silnikach fizyki) i opisz, czym się różnimy i dlaczego.
3. Test w istniejącym pliku (tam, gdzie są testy G-1201/G-1209, np. vehicle-righting*.test.ts; nie twórz nowego pliku). Test z rejestru: ta sama sonda (albo jej reprezentatywny podzbiór z przypadkami, które na main dają dwa obroty): jeden obrót i auto stoi po nim na kołach. Test pada bez poprawki i przechodzi z nią (pokaż oba wyniki).
4. Warunki twarde (zmierz na main i na HEAD, podaj tabele):
   - sonda 54 przypadków: drugi obrót w 0/54 (main 21-22/54), auto stoi na kołach;
   - sonda 96 przypadków z G-1209 (blok 0,3 m, gaz 0,3): utkniętych nie więcej niż na main;
   - sonda G-1202 264 przypadków: przewrotek na bok i liczby obrotów nie więcej niż na main;
   - siatka uskoków 1188 (1188/1188), sonda 1440 rów/garb/niecka (9/0/0), krawężnik 0,3 m (144/144);
   - testy G-1198, G-1201, G-1202, G-1203, G-1204, G-1209, G-1227, G-1230, G-1233 przechodzą;
   - spoczynek i jazda wolna po płaskim bit w bit jak na main;
   - koszt szukania obrotu (czas kroku, liczba heightAt) nie większy niż na main o więcej niż 20%.
5. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz w raporcie, która reguła go zmienia; decyduje użytkownik.
6. Jeśli pomiar pokaże, że poprawka kosztuje więcej, niż daje, napisz to z liczbami i nie wciskaj jej na siłę.

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `test:rerun sim` (cały pakiet sim, VITEST_MAX_WORKERS=2), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1210/bramki.*.log. Plik w changelog.d/.

Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1210-raport.md: przyczyna z pomiaru, wzorzec, zmiana, tabele sond main/HEAD, dowód testu, bramki, czego nie sprawdzono, polecenia `python3 -I tools/rejestry/rej.py` (g-note, ewentualne g-new) i gotowy opis do PR jako zwykły tekst markdown, bez bloku kodu i bez linii „Tytuł:” (tytuł podaj osobno), zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. Hash commitu w raporcie.
