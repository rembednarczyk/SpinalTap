# Brief: G-1215 (S4) potrącony leży na wierzchu kosza albo słupka 0,4 m obok podestu

Repo /home/user/SpinalTap, gałąź `fix/g1215-cialo-na-slupku` od origin/main (po #1619 G-1212, #1620 i, jeśli scalony, #1621 test G-1214). Pracujesz w swoim worktree. Tylko nowe commity, bez amend/reset/force; nie pushujesz. Nie przełączaj gałęzi w cudzych worktree. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh`; jeśli musisz wciągnąć main: `git merge origin/main -m "…"` ze stopką. Ciężkie komendy przez /home/user/bin/seki-heavy. `rm` z pełną ścieżką. Nie używaj `npx` (pobiera obce pakiety z sieci); narzędzia repo uruchamiaj przez `pnpm exec`. Testy uruchamiaj z katalogu głównego worktree. Po polsku, bez myślników em.

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1215 w docs/glitches.md. Z G-1205: podłoga rzutu bierze wierzch bryły według foothold chodzącego, a mała bryła 0,42 m przy podeście 0,42 m niżej uchodzi za stopień; ciało 1,7 m leży na niej środkiem. Pomiar na main 3ce04d01 (g1214-raport.md, Runda 2):
- 404,-10 a2 s5 roof: spoczynek (404,000; -0,070; -7,222), plecy na -0,220 = wierzch bryły 403,69-404,11 × -7,60..-7,11 (0,42 × 0,49 m, y -0,69..-0,22); podest placu -0,64, grunt -1,16.
- 404,0 a6 s6 roof: spoczynek (404,020; -0,040; -4,000), plecy na -0,190 = wierzch bryły 403,81-404,23 × -4,01..-3,59 (0,42 × 0,42 m).
Sondy: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1205/ i g1214/ (kopiuj do worktree jako pliki tymczasowe, nie commituj).

Kontekst: tor rzutu i ślizgu `packages/sim/src/world/vehicle/strike-track.ts`, `strike.ts`, `strike-run.ts`, `run-over.ts`, podłoga rzutu `strikeWorld.floor` (foothold chodzącego, BESIDE w sklepieniach z G-1213). Ostatnie zmiany (nie psuj): G-1197 (#1554), G-1206 (#1565), G-1205 (#1574), G-1213 (#1580), G-1220 (#1586), test G-1214 (#1621).

Pokrewne (nie naprawiaj ich tu, nie pogarszaj): G-1216 (ciało na cienkiej płycie pod stropem 1. piętra Alchemii, wypchnięcie w bok do 4,6 m), G-1219, G-1221, G-1222 (wąski próg poza sklepieniami nie trzyma ciała: przeciwny kierunek błędu, uważaj, żeby poprawka G-1215 nie pogorszyła G-1222), G-1223.

## Zadanie
1. Najpierw ustal przyczynę pomiarem: którą podłogę bierze rzut w miejscu spoczynku, czemu wierzch małej bryły uchodzi za podłogę ciała leżącego (foothold liczony punktem środka zamiast obrysem leżącego ciała 1,7 m), co byłoby fizycznie poprawne (ciało zsuwa się z wierzchu węższego niż jego podparcie na podest albo leży w poprzek opierając się częściowo). Podnoszenie progów testów nie jest poprawką.
2. Wzorzec: podaj nazwę i źródło (np. support polygon i warunek stabilności ciała w spoczynku, test podparcia obrysem w ragdollach i „settle” w silnikach fizyki; step height i walkable ledge w kontrolerach postaci, Unity CharacterController stepOffset) i opisz, czym się różnimy i dlaczego.
3. Test w istniejącym pliku z testami rzutów (np. strike-solid-top.test.ts; nie twórz nowego pliku). Test z rejestru: rzut 404,-10 a2 s5 i 404,0 a6 s6 sondy G-1205: ciało nie leży na wierzchu bryły węższej niż 0,5 m bez sąsiedniej podłogi na tej wysokości. Test pada bez poprawki i przechodzi z nią (pokaż oba wyniki). Test krótki (poniżej 50% limitu czasu).
4. Warunki twarde (zmierz na main i na HEAD, podaj tabele):
   - sonda przemiatania przy Alchemii (2960 rzutów) i r2 (16960): ciała na wierzchu brył węższych niż 0,5 m -> 0, ciała w bryle i pod terenem 0, ciała na bryle (dziś 124) policz i wyjaśnij zmianę, skoki > 0,5 m/m nie więcej niż na main;
   - wąskie progi i sklepienia (G-1213, G-1222): ciało na progu 0,25 m z podestem obok nadal leży na progu albo podeście, nie spada niżej;
   - testy G-1197, G-1199, G-1205, G-1206, G-1213, G-1214, G-1220 przechodzą;
   - zapis i wczytanie w trakcie lotu i ślizgu deterministyczne; nowe pole stanu zgłoś przed dodaniem.
5. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz w raporcie, która reguła go zmienia; decyduje użytkownik.
6. Jeśli pomiar pokaże, że poprawka kosztuje więcej, niż daje (np. przyczyna w danych bryły, nie w torze), napisz to z liczbami i zaproponuj zgłoszenie zamiast wciskać poprawkę.

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `test:rerun sim` (cały pakiet sim, VITEST_MAX_WORKERS=2), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1215/bramki.*.log. Plik w changelog.d/, jeśli zmiana widoczna dla gracza.

Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1215-raport.md (jeśli harness nie pozwala zapisać pliku, podaj cały raport w odpowiedzi): przyczyna z pomiaru, wzorzec, zmiana, tabele sond main/HEAD, dowód testu, bramki, czego nie sprawdzono, polecenia `python3 -I tools/rejestry/rej.py` (g-note, ewentualne g-new) i gotowy opis do PR jako zwykły tekst markdown, bez bloku kodu i bez linii „Tytuł:” (tytuł podaj osobno), zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. Hash commitu w raporcie.
