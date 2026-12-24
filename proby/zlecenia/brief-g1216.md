# Brief: G-1216 (S4) wypchnięcie z płyty pod stropem przesuwa ciało o kilka metrów w bok

Repo /home/user/SpinalTap, gałąź `fix/g1216-plyta-pod-stropem` od origin/main (po #1624 G-1215 i #1625). Pracujesz w swoim worktree. Tylko nowe commity, bez amend/reset/force; nie pushujesz. Nie przełączaj gałęzi w cudzych worktree. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh`; jeśli musisz wciągnąć main: `git merge origin/main -m "…"` ze stopką. Ciężkie komendy przez /home/user/bin/seki-heavy. `rm` z pełną ścieżką. Nie używaj `npx` (pobiera obce pakiety z sieci); narzędzia repo uruchamiaj przez `pnpm exec`. Testy uruchamiaj z katalogu głównego worktree (z `packages/sim` padają na „map tiles are not installed”). Po polsku, bez myślników em.

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1216 w docs/glitches.md (przeczytaj cały, z dopiskiem pomiaru na main 3ce04d01). Skrót: przy 100 km/h pod 1. piętrem Alchemii 4/3000 rzutów ma wypchnięcie z płyty > 0,5 m (do 4,61 m: 419,30 a7 somersault s116; 419,20 a7 roof s114, somersault s115, s117); P-1 0/2400. Mechanizm z pomiaru: ciało ląduje na płycie 424,2-427,8 × 12,3-22,7 (y 1,41..1,56) 0,39 m pod spodem stropu 1. piętra (1,95). Leżące ciało ma 0,45 m, więc się nie mieści, a `wall` wypycha je z płyty w bok do krawędzi stropu.
Sondy: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1205/ i g1214/ (kopiuj do worktree jako pliki tymczasowe, nie commituj).

Kontekst: tor rzutu i ślizgu `packages/sim/src/world/vehicle/strike-track.ts`, `strike.ts`, `strike-run.ts`, `run-over.ts`, podłoga rzutu `strikeWorld.floor` (foothold z podparciem leżącego ciała `Hold` z G-1215), strop w locie z G-1205. Ostatnie zmiany (nie psuj): G-1197 (#1554), G-1206 (#1565), G-1205 (#1574), G-1213 (#1580), G-1220 (#1586), test G-1214 (#1621), G-1215 (#1624).

Pokrewne (nie naprawiaj ich tu, nie pogarszaj): G-1219, G-1221, G-1222 (wąski próg poza sklepieniami), G-1223, G-1247 (luka testów stopy chodzącego).

## Zadanie
1. Najpierw ustal przyczynę pomiarem. Co to za płyta 0,39 m pod stropem (dane bryły: mebel, antresola, błąd modelu)? Czemu ciało na nią trafia (podłoga rzutu nie sprawdza prześwitu nad wierzchem?). Co byłoby fizycznie poprawne: wierzch bez prześwitu na leżące ciało nie jest podłogą, więc ciało zostaje pod płytą albo zsuwa się obok, a wypchnięcie idzie najkrótszą drogą, nie do krawędzi stropu. Jeśli przyczyna jest w danych (płyta w złym miejscu albo o złej grubości), napisz to z liczbami i zaproponuj zgłoszenie zamiast poprawki w torze. Podnoszenie progów testów nie jest poprawką.
2. Wzorzec: podaj nazwę i źródło (np. test prześwitu przy wyborze podłogi, „capsule fits” i „step up with headroom” w kontrolerach postaci: Unreal CharacterMovementComponent, Unity CharacterController; minimalny wektor wypchnięcia z penetracji, MTV, Ericson „Real-Time Collision Detection” rozdz. 5) i opisz, czym się różnimy i dlaczego.
3. Test w istniejącym pliku z testami rzutów (np. strike-solid-top.test.ts; nie twórz nowego pliku). Test z rejestru: rzut 100 km/h pod płytą 1. piętra Alchemii (np. 419,30 a7 somersault s116 i 419,20 a7 roof s114): przesunięcie przy wypchnięciu z płyty najwyżej 0,5 m, ciało nie w bryle. Test pada bez poprawki i przechodzi z nią (pokaż oba wyniki). Test krótki (poniżej 50% limitu czasu).
4. Warunki twarde (zmierz na main i na HEAD, podaj tabele):
   - sonda 100 km/h pod 1. piętrem Alchemii (3000) i w P-1 (2400): wypchnięcia > 0,5 m -> 0; ciała w bryle i pod terenem 0; skoki > 0,5 m/m nie więcej niż na main;
   - sonda przemiatania przy Alchemii (2960) i r2 (16960): ciała zawieszone na wąskim wierzchu 0 (jak po G-1215), w bryle i pod terenem 0, liczbę „na bryle” wyjaśnij, jeśli się zmienia;
   - wąskie progi i sklepienia (G-1213, G-1222) bez zmian;
   - testy G-1197, G-1199, G-1205, G-1206, G-1213, G-1214, G-1215, G-1220 przechodzą;
   - zapis i wczytanie w trakcie lotu i ślizgu deterministyczne; nowe pole stanu zgłoś przed dodaniem.
5. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz w raporcie, która reguła go zmienia; decyduje użytkownik.
6. Jeśli poprawka zmienia wynik rzutu poza Alchemią (inny cios, inne miejsce spoczynku), wypisz takie rzuty z liczbami (cios, ryzyko śmierci przed i po), tak jak w G-1215.

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `test:rerun sim` (cały pakiet sim, VITEST_MAX_WORKERS=2), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1216/bramki.*.log. Plik w changelog.d/, jeśli zmiana widoczna dla gracza.

Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1216-raport.md (jeśli harness nie pozwala zapisać pliku, podaj cały raport w odpowiedzi): przyczyna z pomiaru, wzorzec, zmiana, tabele sond main/HEAD, dowód testu, bramki, czego nie sprawdzono, polecenia `python3 -I tools/rejestry/rej.py` (g-note, ewentualne g-new) i gotowy opis do PR jako zwykły tekst markdown, bez bloku kodu i bez linii „Tytuł:” (tytuł podaj osobno), zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. Hash commitu w raporcie.
