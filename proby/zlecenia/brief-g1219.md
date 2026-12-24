# Brief: G-1219 (S4) ślizg potrąconego wspina się po skosie stromszym niż 0,5 m/m w wykopie W-3

Repo /home/user/SpinalTap, gałąź `fix/g1219-slizg-pod-gore` od origin/main (po #1627 G-1216, jeśli już scalony; jeśli nie, wciągnij origin/main przed raportem, bo #1627 zmienia strike.ts). Pracujesz w swoim worktree. Tylko nowe commity, bez amend/reset/force; nie pushujesz. Nie przełączaj gałęzi w cudzych worktree. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh`; jeśli musisz wciągnąć main: `git merge origin/main -m "…"` ze stopką. Ciężkie komendy przez /home/user/bin/seki-heavy. `rm` z pełną ścieżką. Nie używaj `npx` (pobiera obce pakiety z sieci); narzędzia repo uruchamiaj przez `pnpm exec`. Testy uruchamiaj z katalogu głównego worktree (z `packages/sim` padają na „map tiles are not installed”). Po polsku, bez myślników em.

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1219 w docs/glitches.md. Z G-1213 (#1580): w przeglądzie wykopów W-3 ciało w ślizgu wspina się po skosie powyżej 0,5 m/m (klasa G-1197). Zastane na main. Rzuty: 2484,414,6; 2499,429; 2474,424. Sondy: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1205/, g1214/ i raport G-1213 (szukaj w scratchpadzie `g1213`) (kopiuj do worktree jako pliki tymczasowe, nie commituj).

Kontekst: tor rzutu i ślizgu `packages/sim/src/world/vehicle/strike-track.ts`, `strike.ts`, `strike-run.ts`, `run-over.ts`; G-1197 (#1554) wprowadził ograniczenie wznoszenia ślizgu, sprawdź, czemu nie działa w wykopie (teren NMT z wykopem budowy, `TERRAIN_BAKE`, łaty, bryły skarpy?). Ostatnie zmiany (nie psuj): G-1197 (#1554), G-1206 (#1565), G-1205 (#1574), G-1213 (#1580), G-1220 (#1586), test G-1214 (#1621), G-1215 (#1624, podparcie leżącego ciała Hold), G-1216 (#1627, stopień tylko z prześwitem, roomOver).

Pokrewne (nie naprawiaj ich tu, nie pogarszaj): G-1221, G-1222, G-1223, G-1247.

## Zadanie
1. Najpierw ustal przyczynę pomiarem: po czym ciało się wspina (teren, łata terenu, bryła skarpy, krawędź wykopu), jaki jest skos w tym miejscu i czemu ograniczenie z G-1197 go nie łapie (np. skos liczony z próbek terenu co krok, a nie z kierunku ruchu; wspinanie po bryle zamiast terenu). Co byłoby fizycznie poprawne: ślizg na skosie stromszym niż kąt tarcia hamuje i zsuwa się w dół, nie wznosi się. Jeśli przyczyna jest w danych terenu (np. pionowa ściana wykopu jako skos), napisz to z liczbami i zaproponuj zgłoszenie zamiast poprawki w torze. Podnoszenie progów testów nie jest poprawką.
2. Wzorzec: podaj nazwę i źródło (np. ślizg po pochyłości z tarciem Coulomba i kątem tarcia; „walkable slope” i slope limit w kontrolerach postaci: Unreal CharacterMovementComponent WalkableFloorAngle, Unity CharacterController slopeLimit; rzut prędkości na płaszczyznę styku) i opisz, czym się różnimy i dlaczego.
3. Test w istniejącym pliku z testami ślizgu (np. tym od G-1197; nie twórz nowego pliku). Test z rejestru: rzuty sondy G-1213 w W-3 (2484,414,6 i dwa pozostałe), ziarna 3: ślizg nie wznosi się ponad 0,5 m na metr. Test pada bez poprawki i przechodzi z nią (pokaż oba wyniki). Test krótki (poniżej 50% limitu czasu).
4. Warunki twarde (zmierz na main i na HEAD, podaj tabele):
   - sonda wykopów W-3 z G-1213: wznoszenia ślizgu > 0,5 m/m -> 0; ciała w bryle i pod terenem 0;
   - sonda przemiatania przy Alchemii (2960) i r2 (16960), Zamek, Shinsekai A: bez pogorszeń (w bryle, pod terenem, zawieszone na wąskim wierzchu 0, skoki nie więcej niż na main);
   - testy G-1197, G-1199, G-1205, G-1206, G-1213, G-1214, G-1215, G-1216, G-1220 przechodzą;
   - zapis i wczytanie w trakcie lotu i ślizgu deterministyczne; nowe pole stanu zgłoś przed dodaniem.
5. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz w raporcie, która reguła go zmienia; decyduje użytkownik.
6. Jeśli poprawka zmienia wynik rzutu gdzie indziej (inny cios, inne miejsce spoczynku), wypisz takie rzuty z liczbami (cios, ryzyko śmierci przed i po).

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `test:rerun sim` (cały pakiet sim, VITEST_MAX_WORKERS=2), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1219/bramki.*.log. Plik w changelog.d/, jeśli zmiana widoczna dla gracza.

Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1219-raport.md (jeśli harness nie pozwala zapisać pliku, podaj cały raport w odpowiedzi): przyczyna z pomiaru, wzorzec, zmiana, tabele sond main/HEAD, dowód testu, bramki, czego nie sprawdzono, polecenia `python3 -I tools/rejestry/rej.py` (g-note, ewentualne g-new) i gotowy opis do PR jako zwykły tekst markdown, bez bloku kodu i bez linii „Tytuł:” (tytuł podaj osobno), zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. Hash commitu w raporcie.
