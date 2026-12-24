# Brief: G-1214 (S4) ciało rzucone autem kończy w bryle przy (347,6; -20,0) i (355,8; 43,4) w Alchemii

Repo /home/user/SpinalTap, gałąź `fix/g1214-cialo-w-bryle` od origin/main (po #1619 G-1212 i #1620). Pracujesz w swoim worktree. Tylko nowe commity, bez amend/reset/force; nie pushujesz. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh`; jeśli musisz wciągnąć main: `git merge origin/main -m "…"` ze stopką. Ciężkie komendy przez /home/user/bin/seki-heavy. `rm` z pełną ścieżką. Nie używaj `npx` (pobiera obce pakiety z sieci); narzędzia repo uruchamiaj przez `pnpm exec`. Po polsku, bez myślników em.

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1214 w docs/glitches.md. Z G-1205 (sonda przemiatania przy Alchemii, 2960 rzutów): 2 rzuty kończą spoczynkiem wewnątrz bryły: pryzmat 345,6-352,6, y -2,1..1,4 przy (347,6; -20,0) (rzut 354,-20 a4 s8) i drugi przy (355,8; 43,4) (rzut 354,40 a1 s6). Identycznie na main, mechanizm nieustalony. Sondy G-1205 w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1205/ (g1205-sweep.test.ts, g1205-r2-sweep.test.ts, g1205-r2-trace.test.ts: skopiuj do worktree jako pliki tymczasowe, nie commituj). Raporty: g1205-raport.md, g1206-raport.md, g1213-raport.md, g1220-raport.md, v1574-raport.md, v1580-raport.md, v1586-raport.md (jeśli są).

Kontekst: tor rzutu i ślizgu `packages/sim/src/world/vehicle/strike-track.ts`, `strike.ts`, `strike-run.ts`, `run-over.ts`, podłoga rzutu `strikeWorld.floor` (foothold). Ostatnie zmiany w tym torze (nie psuj): G-1197 (#1554), G-1206 (#1565), G-1205 (#1574, strop w locie), G-1213 (#1580, sklepienia, BESIDE), G-1220 (#1586, niesienie przy ścianie).

Pokrewne (nie naprawiaj ich tu, nie pogarszaj): G-1215 (ciało na wierzchu małej bryły), G-1216 (wypchnięcie z płyty od spodu przesuwa w bok), G-1219, G-1221, G-1222, G-1223.

## Zadanie
1. Najpierw ustal przyczynę pomiarem: ślad obu rzutów krok po kroku (pozycja, faza lot/ślizg/spoczynek, które bryły widzi kolizja i podłoga w tym miejscu), w którym kroku ciało wchodzi w bryłę i czemu wypchnięcie albo sprawdzenie spoczynku tego nie łapie (np. bryła nie trafia do zapytania o sąsiedztwo, test punktu zamiast obrysu ciała, spoczynek ustalony przed sprawdzeniem brył). Podnoszenie progów testów nie jest poprawką.
2. Wzorzec: podaj nazwę i źródło (np. rozwiązanie kolizji z najkrótszym wektorem wypchnięcia, Ericson „Real-Time Collision Detection” rozdz. 5; ciągła detekcja kolizji, swept test; sprawdzenie spoczynku jako ograniczenie niepenetracji w silnikach fizyki) i opisz, czym się różnimy i dlaczego.
3. Test w istniejącym pliku z testami rzutów (tam, gdzie są testy G-1205/G-1213; nie twórz nowego pliku). Test z rejestru: rzuty 354,-20 a4 s8 i 354,40 a1 s6 sondy G-1205: spoczynek poza bryłą. Test pada bez poprawki i przechodzi z nią (pokaż oba wyniki). Test krótki (poniżej 50% limitu czasu).
4. Warunki twarde (zmierz na main i na HEAD, podaj tabele):
   - sonda przemiatania przy Alchemii (2960 rzutów): ciała w bryle 2 -> 0, pod terenem 0, skoki > 0,5 m/m nie więcej niż na main, rozkład miejsc spoczynku poza tymi dwoma rzutami bez zmian albo wyjaśniony;
   - testy G-1197, G-1199, G-1205, G-1206, G-1213, G-1220 przechodzą;
   - zapis i wczytanie w trakcie lotu i ślizgu deterministyczne; nowe pole stanu zgłoś przed dodaniem.
5. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz w raporcie, która reguła go zmienia; decyduje użytkownik.
6. Jeśli pomiar pokaże, że poprawka kosztuje więcej, niż daje (np. przyczyna w danych bryły, nie w torze), napisz to z liczbami i zaproponuj zgłoszenie zamiast wciskać poprawkę.

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `test:rerun sim` (cały pakiet sim, VITEST_MAX_WORKERS=2), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1214/bramki.*.log. Plik w changelog.d/, jeśli zmiana widoczna dla gracza.

Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1214-raport.md (jeśli harness nie pozwala zapisać pliku, podaj cały raport w odpowiedzi): przyczyna z pomiaru, wzorzec, zmiana, tabele sond main/HEAD, dowód testu, bramki, czego nie sprawdzono, polecenia `python3 -I tools/rejestry/rej.py` (g-note, ewentualne g-new) i gotowy opis do PR jako zwykły tekst markdown, bez bloku kodu i bez linii „Tytuł:” (tytuł podaj osobno), zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. Hash commitu w raporcie.
