# Brief: G-1209 (S4) obrót „unstuck” pod gazem stawia auto 0,5 m od bloku, na który kierowca wjeżdża znowu

Repo /home/user/SpinalTap, gałąź `fix/g1209-obrot-przy-bloku` od origin/main (po #1610 G-1204 i #1611). Pracujesz w swoim worktree. Tylko nowe commity, bez amend/reset/force; nie pushujesz. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh`; jeśli musisz wciągnąć main: `git merge origin/main -m "…"` ze stopką. Ciężkie komendy przez /home/user/bin/seki-heavy. `rm` z pełną ścieżką. Po polsku, bez myślników em.

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1209 w docs/glitches.md (przeczytaj cały, z dopiskami z G-1202 i z weryfikacji #1570). Auto, którego podłoga zaczepia o blok 0,3 m, dostaje obrót „unstuck” po 3 s pedału bez postępu, ale najbliższe pasujące miejsce leży 0,5 m dalej (fitsAt próbkuje 8 punktów obrysu, blok pod autem niewidoczny), więc przy wciśniętym gazie wjeżdża na blok znowu. Auto prowadzone przy stałym słabym gazie wpada w pętlę: obrót co ok. 3-4 s i powrót na blok (limit prób gaveUp nie dotyczy auta prowadzonego). Sonda 96 przypadków, gaz 0,3, 12 s: utknięte 19. Próbkowanie wnętrza obrysu 5x5 daje tylko 19 -> 17.

Pokrewne w rejestrze (nie naprawiaj ich tu, ale nie pogarszaj): G-1210 (stoczenie przez krawędź po obrocie), G-1212 (szukanie miejsca trzyma kurs), G-1236 (odliczanie przewracania od nowa po dotknięciu koła).

Kontekst ostatnich zmian w packages/sim/src/world/vehicle/ (przeczytaj, nie psuj): G-1227 (#1597, pary lustrzane), G-1233 (#1602, keptContact i groundStillAt), G-1230 (#1605, ogranicznik bez odbicia), G-1204 (#1610, edgeNormal w body-ground.ts).

## Zadanie
1. Najpierw ustal przyczynę pomiarem: czemu obrót wybiera miejsce, z którego kierowca wraca na blok (co widzi fitsAt, gdzie leży blok względem nowego miejsca, w którą stronę patrzy auto po obrocie, co robi kierowca z gazem). Podnoszenie progów testów nie jest poprawką.
2. Wzorzec: podaj nazwę i źródło (np. „unstuck”/respawn w grach wyścigowych i GTA: wybór miejsca z najbliższego punktu nawigacji i kursu wzdłuż drogi; histereza i cooldown w maszynach stanów; occupancy test pełnym obrysem) i opisz, czym się różnimy i dlaczego.
3. Test w istniejącym pliku (tam, gdzie są testy G-1201/G-1202, np. vehicle-righting*.test.ts; nie twórz nowego pliku). Test z rejestru: blok 0,3 m pod kołem FR, gaz 0,3 przez 12 s, 4 modele, trzy ziarna: auto po jednym obrocie odjeżdża > 3 m (mediana). Test pada bez poprawki i przechodzi z nią (pokaż oba wyniki).
4. Warunki twarde (zmierz na main i na HEAD, podaj tabele):
   - sonda 96 przypadków z G-1201 (scratchpad v1549/ albo g1201/, jeśli są; inaczej odtwórz z opisu): utkniętych mniej niż na main (19);
   - sonda G-1202 264 przypadków: przewrotek na bok i liczby obrotów nie więcej niż na main;
   - siatka uskoków 1188 (1188/1188), sonda 1440 rów/garb/niecka (9/0/0), krawężnik 0,3 m (144/144);
   - testy G-1198, G-1201, G-1202, G-1203, G-1204, G-1227, G-1230, G-1233 przechodzą;
   - spoczynek i jazda wolna po płaskim bit w bit jak na main.
5. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz w raporcie, która reguła go zmienia; decyduje użytkownik.
6. Jeśli pomiar pokaże, że poprawka kosztuje więcej, niż daje, napisz to z liczbami i nie wciskaj jej na siłę.

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `test:rerun sim` (cały pakiet sim, VITEST_MAX_WORKERS=2), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1209/bramki.*.log. Plik w changelog.d/.

Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1209-raport.md: przyczyna z pomiaru, wzorzec, zmiana, tabele sond main/HEAD, dowód testu, bramki, czego nie sprawdzono, polecenia `python3 -I tools/rejestry/rej.py` (g-note, ewentualne g-new) i gotowy opis do PR jako zwykły tekst markdown, bez bloku kodu i bez linii „Tytuł:” (tytuł podaj osobno), zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. Hash commitu w raporcie.
