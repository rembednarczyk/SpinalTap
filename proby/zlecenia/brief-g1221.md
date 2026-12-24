# Brief: G-1221 (S4) przykrycie rampy P-1 schodzi stopniami 0,3 m co 2 m, lot wzdłuż stropu dostaje czołowe ciosy

Repo /home/user/SpinalTap, gałąź `fix/g1221-przykrycie-rampy` od origin/main (po #1630 G-1219 i #1631). Pracujesz w swoim worktree. Tylko nowe commity, bez amend/reset/force; nie pushujesz. Nie przełączaj gałęzi w cudzych worktree. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh`; jeśli musisz wciągnąć main: `git merge origin/main -m "…"` ze stopką. Ciężkie komendy przez /home/user/bin/seki-heavy. `rm` z pełną ścieżką. Nie używaj `npx` (pobiera obce pakiety z sieci); narzędzia repo uruchamiaj przez `pnpm exec`. Testy uruchamiaj z katalogu głównego worktree (z `packages/sim` padają na „map tiles are not installed”). Po polsku, bez myślników em.

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1221 w docs/glitches.md. Z v1580: spód przykrycia rampy P-1 w Alchemii to segmenty schodzące po 0,3 m co 2 m, więc lot wzdłuż pochyłego stropu uderza czołowo w kolejne progi (do 17,9 m/s) zamiast muśnięcia. Zgodne z bryłami, ale groźniejsze niż pochyły strop. Rzuty ok. 90-100 km/h na wylocie rampy P-1. Pokrewny G-1248 (punkty toru w bryle przy rampie P-1: 414,-10 a3 50 roof; 414,10 a1 70 i a2 100 somersault), sprawdź, czy ma tę samą przyczynę; jeśli tak, opisz to, ale napraw tylko G-1221 (G-1248 osobnym commitem tylko wtedy, gdy ta sama zmiana go naprawia i test G-1248 to pokazuje).
Sondy: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1205/, g1214/, g1216/, v1627/ (kopiuj do worktree jako pliki tymczasowe, nie commituj).

Kontekst: bryły przykrycia rampy P-1 (`packages/sim/src/content/lublin/.../parking.ts`, szukaj P-1 i rampy), tor rzutu `packages/sim/src/world/vehicle/strike-track.ts`, `strike.ts` (wall, roomOver z G-1216, strop w locie z G-1205). Ostatnie zmiany (nie psuj): G-1197, G-1205, G-1213, G-1215 (#1624), G-1216 (#1627), G-1219 (#1630, hitSteep), G-1220.

Pokrewne (nie naprawiaj ich tu, nie pogarszaj): G-1222, G-1223, G-1247, G-1249, G-1250.

## Zadanie
1. Najpierw ustal przyczynę pomiarem i zdecyduj, gdzie jest błąd: w danych (przykrycie rampy modelowane schodkami zamiast pochyłej płyty: wtedy poprawka w bryle, np. pryzmat pochyły albo jedna płyta wzdłuż spadku; to obszar treści `lublin`, więc wymaga przeglądu topography-curator i zgodności z docs/zasady-lokacji.md) czy w torze (cios liczony z czołowej ściany progu 0,3 m, choć ciało przesuwa się wzdłuż stropu). Porównaj koszt obu dróg i wybierz tańszą, która daje fizycznie poprawny wynik; opisz wybór z liczbami. Podnoszenie progów testów nie jest poprawką.
2. Wzorzec: podaj nazwę i źródło (np. kolizja z siatką schodkową a „ghost collisions” i wygładzanie krawędzi wewnętrznych: Box2D chain shapes, Bullet btAdjustInternalEdgeContacts; albo modelowanie pochyłych powierzchni jednym prymitywem) i opisz, czym się różnimy i dlaczego.
3. Test w istniejącym pliku z testami rzutów (np. strike-solid-top.test.ts; nie twórz nowego pliku). Test z rejestru: rzut 90 km/h wzdłuż rampy P-1: brak czołowego uderzenia w próg przykrycia ponad 5 m/s. Test pada bez poprawki i przechodzi z nią (pokaż oba wyniki). Test krótki (poniżej 50% limitu czasu).
4. Warunki twarde (zmierz na main i na HEAD, podaj tabele):
   - sonda wylotu rampy P-1 (90-100 km/h, kilkaset rzutów): czołowe ciosy w progi przykrycia > 5 m/s -> 0; ciała w bryle i pod terenem 0; punkty toru w bryle nie więcej niż na main;
   - sondy Alchemia r1 (2960), r2 (16960), pod 1. piętrem (3000), P-1 (2400), W-3, Zamek, Shinsekai A: bez pogorszeń;
   - testy G-1197, G-1199, G-1205, G-1206, G-1213, G-1214, G-1215, G-1216, G-1219, G-1220 przechodzą;
   - jeśli zmieniasz bryły: pojazdy dalej przejeżdżają rampą P-1 (testy ruchu aut i rampy), skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`), `tables:check`, `pnpm rooms:write` dla karty P-1, jeśli dotyczy;
   - zapis i wczytanie w trakcie lotu i ślizgu deterministyczne; nowe pole stanu zgłoś przed dodaniem.
5. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz w raporcie, która reguła go zmienia; decyduje użytkownik.
6. Wypisz rzuty, w których zmienia się cios albo miejsce spoczynku, z liczbami (cios, ryzyko śmierci przed i po).

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `test:rerun sim` (cały pakiet sim, VITEST_MAX_WORKERS=2), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1221/bramki.*.log. Plik w changelog.d/, jeśli zmiana widoczna dla gracza.

Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1221-raport.md (jeśli harness nie pozwala zapisać pliku, podaj cały raport w odpowiedzi): przyczyna z pomiaru, wzorzec, zmiana, tabele sond main/HEAD, dowód testu, bramki, czego nie sprawdzono, polecenia `python3 -I tools/rejestry/rej.py` (g-note, ewentualne g-new) i gotowy opis do PR jako zwykły tekst markdown, bez bloku kodu i bez linii „Tytuł:” (tytuł podaj osobno), zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. Hash commitu w raporcie.
