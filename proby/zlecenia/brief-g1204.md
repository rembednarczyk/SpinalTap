# Brief: G-1204 (S4) auto wisi na krawędzi uskoku pod kątem ok. 45 st. bez kół na ziemi

Repo /home/user/SpinalTap, gałąź `fix/g1204-zawis-na-krawedzi` od origin/main (po #1605 G-1230 i #1607). Pracujesz w swoim worktree. Tylko nowe commity, bez amend/reset/force; nie pushujesz. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh`; jeśli musisz wciągnąć main: `git merge origin/main -m "…"` ze stopką commitów. Ciężkie komendy przez /home/user/bin/seki-heavy. `rm` z pełną ścieżką. Po polsku, bez myślników em.

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1204 w docs/glitches.md (przeczytaj cały). Z G-1198: hatchback z uskoku 1,5 m, gaz 0,5, kurs -0,3: auto balansuje na krawędzi z up 0,67 (ok. 48 st.), wszystkie koła w powietrzu, aż do obrotu na koła. Tarcie SCRAPE 0,5 nie powinno utrzymać ciała na podłodze pochylonej ponad atan(0,5) ≈ 27 st. Hipoteza z rejestru: kontakt krawędź-ściana (SAT) bierze normalną ziemi zamiast normalnej ściany pudła, a wayOut daje pion albo bok. To hipoteza, potwierdź albo obal pomiarem.

Kontekst ostatnich zmian w packages/sim/src/world/vehicle/ (przeczytaj, nie psuj):
- G-1227 (#1597): pary lustrzane punktów nadwozia rozwiązywane razem (body-ground.ts, contact.ts);
- G-1233 (#1602): keptContact i groundStillAt w suspension.ts (koło trzyma poprzedni styk, puszcza go, gdy podłoże opada);
- G-1230 (#1605): ogranicznik zawieszenia bez odbicia (REBOUND 0,2 m/s), restytucja pary 0,4 -> 0,1.
Testy tych glitchy są w vehicle-bank.test.ts, vehicle-high-centred.test.ts i pokrewnych.

## Zadanie
1. Najpierw ustal przyczynę pomiarem: ślad krok po kroku dla przypadku z rejestru (normalne kontaktów, siła tarcia, prędkość styczna, wayOut). Podnoszenie progów testów nie jest poprawką.
2. Wzorzec: podaj nazwę i źródło (np. kontakt krawędź-ściana i wybór normalnej w SAT/GJK-EPA, Box2D b2CollidePolygons i reference face, Coulomb z warunkiem stożka tarcia) i opisz, czym się różnimy i dlaczego.
3. Test w istniejącym pliku (tam, gdzie są testy G-1198, prawdopodobnie vehicle-high-centred.test.ts; nie twórz nowego pliku). Test z rejestru: auto na krawędzi z podłogą pochyloną ponad atan(SCRAPE) zsuwa się z niej w ciągu 2 s, trzy kursy (np. -0,3, 0, +0,3), mediana. Test pada bez poprawki i przechodzi z nią (pokaż oba wyniki).
4. Warunki twarde (zmierz na main i na HEAD, podaj tabele):
   - siatka uskoków 1188 przypadków z G-1233: na kołach nie mniej niż na main (1188/1188);
   - sonda 1440 grup (rów / garb / niecka, sondy z /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1227/probes/ i raportu g1230-raport.md): w żadnej rodzinie więcej wywrotek niż na main;
   - sonda krawężnika: wjazdów 0,3 m nie mniej niż na main (144/144);
   - testy G-1198, G-1201, G-1202, G-1203, G-1227, G-1230, G-1233 przechodzą;
   - spoczynek i jazda wolna po płaskim bit w bit jak na main.
5. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz w raporcie, która reguła go zmienia; decyduje użytkownik.
6. Jeśli pomiar pokaże, że zawis jest rzadki i poprawka kosztuje więcej, niż daje (ryzyko dla sond z punktu 4), napisz to w raporcie z liczbami i nie wciskaj poprawki na siłę.

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `test:rerun sim` (cały pakiet sim), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1204/bramki.*.log. Plik w changelog.d/.

Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1204-raport.md: przyczyna z pomiaru, wzorzec, zmiana, tabele sond main/HEAD, dowód testu, bramki, czego nie sprawdzono, polecenia `python3 -I tools/rejestry/rej.py` (g-status, g-note, ewentualne g-new) i gotowy opis do PR (zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM). Hash commitu w raporcie.
