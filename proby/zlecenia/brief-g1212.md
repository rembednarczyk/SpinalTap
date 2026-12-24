# Brief: G-1212 (S4) szukanie miejsca obrotu trzyma kurs auta: auto ukośnie w wąskiej alejce zostaje narożnikami w ścianach

Repo /home/user/SpinalTap, gałąź `fix/g1212-kurs-przy-obrocie` od origin/main (po #1616 G-1210 i #1618). Pracujesz w swoim worktree. Tylko nowe commity, bez amend/reset/force; nie pushujesz. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh`; jeśli musisz wciągnąć main: `git merge origin/main -m "…"` ze stopką. Ciężkie komendy przez /home/user/bin/seki-heavy. `rm` z pełną ścieżką. Po polsku, bez myślników em.

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1212 w docs/glitches.md (z dopiskiem z weryfikacji #1570). `spotsIn` w righting.ts sprawdza tylko kurs, z jakim auto leży. Auto na dachu obrócone o kilka stopni w alejce szerszej od auta o 0,1 m z każdej strony nie mieści się w 5 m, więc ostatnie rozluźnienie stawia je narożnikami w ścianach, a collideSolids pcha je tam i z powrotem (7-12 m łącznie w 20 s). Tak samo na main. Z #1570: ridgeL alley 0,6 m hatchback, pchnięcie po obrocie 0,73 m (main) -> 2,05 m (po G-1202).

Pokrewne (nie naprawiaj ich tu, nie pogarszaj): G-1236 (odliczanie przewracania od nowa), G-1239 (auto na bloku traci udział kół w ciężarze), G-1240 (porzucony van na tarce), G-1241 (auto na hamulcu w bryle walczy z nią, kotwica postoju), G-1242 (trzymanie po obrocie po krótkim gazie).

Kontekst ostatnich zmian w packages/sim/src/world/vehicle/ (przeczytaj, nie psuj): G-1227 (#1597), G-1233 (#1602), G-1230 (#1605), G-1204 (#1610, edgeNormal), G-1209 (#1612, floorUnder, standsAt całym obrysem, atCap), G-1210 (#1616, setDown, holdStill trzyma auto postawione obrotem, pushAside przesuwa kotwicę). righting.ts ma ok. 486 linii: limit pliku 500, więc nowy kod szukania wydziel do osobnego pliku, jeśli potrzeba.

## Zadanie
1. Najpierw ustal przyczynę pomiarem: jakie kursy i miejsca przegląda spotsIn w alejce, czemu żadne nie przechodzi, czy kurs wzdłuż osi alejki (albo kurs z najbliższej ściany) by przeszedł, ile kosztuje dodatkowy kurs (heightAt, czas kroku). Podnoszenie progów testów nie jest poprawką.
2. Wzorzec: podaj nazwę i źródło (np. respawn/unstuck w grach wyścigowych z kursem wzdłuż drogi, oriented bounding box fitting, wybór orientacji z normalnej najbliższej ściany, próbkowanie kursów w planowaniu ruchu) i opisz, czym się różnimy i dlaczego.
3. Test w istniejącym pliku (tam, gdzie są testy G-1202 i ścian, np. vehicle-righting-solids.test.ts; nie twórz nowego pliku). Test z rejestru: auto na dachu z kursem 0,1 rad w alejce szerszej o 0,1 m z każdej strony: po obrocie 0 narożników w ścianie, pchnięcia <= 0,1 m (3 modele, mediana trzech kursów). Test pada bez poprawki i przechodzi z nią (pokaż oba wyniki).
4. Warunki twarde (zmierz na main i na HEAD, podaj tabele):
   - sonda G-1202 264 przypadków: przewrotek na bok, liczby obrotów i sumy pchnięć nie więcej niż na main, przypadków gorszych 0;
   - sonda miasta 54 (scratchpad/g1201-city.test.ts): drugi obrót 0/54 jak po G-1210;
   - sonda 96 przypadków z G-1209 (blok 0,3 m, gaz 0,3): utkniętych nie więcej niż na main;
   - siatka uskoków 1188 (1188/1188), sonda 1440 rów/garb/niecka (9/0/0), krawężnik 0,3 m (144/144);
   - testy G-1198, G-1201, G-1202, G-1203, G-1204, G-1209, G-1210, G-1227, G-1230, G-1233 przechodzą;
   - spoczynek i jazda wolna po płaskim bit w bit jak na main;
   - koszt szukania obrotu (czas kroku, liczba heightAt) w otwartym terenie bez zmian, w alejce podaj liczby; limit SWEEP.reads nie rośnie bez uzasadnienia.
5. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz w raporcie, która reguła go zmienia; decyduje użytkownik.
6. Jeśli pomiar pokaże, że poprawka kosztuje więcej, niż daje, napisz to z liczbami i nie wciskaj jej na siłę.

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `test:rerun sim` (cały pakiet sim, VITEST_MAX_WORKERS=2), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1212/bramki.*.log. Plik w changelog.d/.

Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1212-raport.md: przyczyna z pomiaru, wzorzec, zmiana, tabele sond main/HEAD, dowód testu, bramki, czego nie sprawdzono, polecenia `python3 -I tools/rejestry/rej.py` (g-note, ewentualne g-new) i gotowy opis do PR jako zwykły tekst markdown, bez bloku kodu i bez linii „Tytuł:” (tytuł podaj osobno), zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. Hash commitu w raporcie.
