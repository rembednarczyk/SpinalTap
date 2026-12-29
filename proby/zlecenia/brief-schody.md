# Schody miasta: jasne stopnie, zakryte boki, poziome podesty (G-850, G-847, G-849)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/schody, gałąź fix/schody-jasne z origin/main 3879501b8. Praca LEKKA: zdjęcia przez GitHub (S/zdjecia-ci.md), lokalnie najwyżej pojedyncze kadry `pnpm podglad`.

## Stan
Pełne wpisy: `awk "/^### G-850 /{f=1;print;next} /^### /{f=0} f" docs/glitches.md`, tak samo G-847 i G-849. Zgłoszenie użytkownika z 15.11: na zdjęciach Placu Zamkowego schody są z jasnego granitu, w grze ciemne. Kod: kolory `packages/engine/src/npr/toon-city.ts:217` (`tread`, `riser`), biegi `packages/engine/src/renderer/mapcity/{steps-flight,steps-plan}.ts`, normy `packages/core/src/world/step-norm.ts`, teren `packages/sim/src/content/lublin/{terrain,breaklines}.ts` (PADS). Decyzja 18.12 (G-1544, „2a”): grunt pod biegiem trzyma się biegu.

## Zakres, każdy glitch osobnym commitem z własnym testem
1. **G-850 kolor.** Stopnica jak granit placu (luminancja ok. 141, stosunek do `square`), podstopień ciemniejszy przede wszystkim od światła. Krawędzie stopni mają zostać czytelne w dzień, nocą i w `?look=full` (mrok): sprawdź kontrast stopnica/podstopień liczbą, przed i po. Zmierz, czy jaśniejsze stopnie nie świecą nocą mocniej niż plac obok.
2. **G-847 boki.** Policzki zamykające przerwę między biegiem a terenem (do 0,40 m), bez nowych kolizji, o które Seki się potknie, i bez zmiany kontroli podstopni. Koszt trójkątów podaj; budżety `tools/perf-budgets.json` zostają.
3. **G-849 podesty.** Poziome podesty na schodach zamkowych i niskie stopnie na placu zgodnie z OSM (65 stopni, id w wpisie). Zmiana terenu tylko w obrysie schodów i podestów; przejście pieszych, kryjówki, latarnia na murku (decyzja 5.12, `docs/decyzje.md` ok. linii 53) i trasy zadań bez zmian. Tabele mapy przelicza `pnpm map:przelicz`, nie ręka. Jeśli okaże się, że to wymaga przebudowy placu albo zmienia złoty hash poza spodziewanym miejscem, zatrzymaj punkt 3, oddaj 1 i 2, a w raporcie daj pomiar.
Kontrole skanu z wpisów (steps-albedo-drift, steps-count-osm) dodaj, jeśli mieszczą się w ok. 60 liniach każda.

## Kolizje
PR #2212 (`zabytki`) zmienia 14 kafli mapy i `index.json`: przed `map:przelicz` w punkcie 3 sprawdź `git fetch origin main` i scal main, jeśli #2212 już wszedł; plików generowanych nie rozwiązuj ręcznie. `zdobienia` pracuje na `renderer/mapcity/facade2077`, `ruch` na `renderer/clips`: nie ruszaj. Rejestru glitchy nie edytujesz; propozycje do `docs/topografia.md` oddaj w raporcie.

## Koniec
Zdjęcia przed i po: schody Placu Zamkowego z dołu, z góry i z boku, w dzień i o 22:00, bez parametru i z `?look=full`, plus jedne inne schody w mieście. Bramki zielone, `pnpm dowod` dla każdego glitcha, mutacje `--auto-linie`, opis PR w S/pr-schody.md (do 1500 znaków), wpis w `changelog.d/`. W raporcie: co zmieniło się w migawkach e2e.
