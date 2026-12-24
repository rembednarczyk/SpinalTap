# Brief: G-1202 (glitch-fixer)

Wpis w `docs/glitches.md` (### G-1202): szukanie miejsca obrotu na koła (`fitsAt`, szukanie miejsc w `packages/sim/src/world/vehicle/righting.ts`) i test drogi biorą tylko `heightAt`. Bryły i budynki odpycha dopiero potem `collideSolids` w `vehicle-system`. Auto obracane przy murku, donicy albo budynku może wylądować częściowo w bryle i zostać z niej wypchnięte (przesunięcie do 2,5-5 m). Od G-1198 (#1549) i G-1201 (#1561) obrót wyzwala się w większej liczbie sytuacji.

Kontekst: raporty w scratchpadzie `g1198-raport.md`, `v1549-raport.md` (skąd zgłoszenie), `g1201-raport.md` i `v1561-raport.md` (warunek utknięcia, sondy). Pokrewne G-1209 (miejsce obrotu 0,5 m od bloku: `fitsAt` próbkuje 8 punktów obrysu, blok pod autem niewidoczny): nie naprawiaj go tu, ale jeśli rozwiązanie próbkowania obrysu naturalnie je obejmuje, zmierz i opisz wpływ na sondzie G-1209 (gaz 0,3 w przód na blok, 96 przypadków, utknięte 19).

Wzorzec: zapytanie o wolne miejsce przed teleportem/respawnem (overlap test / „spawn point validation” w silnikach: Unity `Physics.CheckBox`, Unreal `EncroachingBlockingGeometry` przed `TeleportTo`), na prymitywach kolizji sim (bryły, budynki, te same co w `collideSolids`). Opisz różnice (np. test tylko w 2D obrysu na wysokości podwozia).

Zasady:
- Pakiet sim. Najpierw test, który pada na main: auto na podwoziu przy stopniu 0,3 m obok bryły (murek, donica albo ściana budynku z treści miasta): po obrocie żaden narożnik obrysu nie jest w bryle, a `collideSolids` w kolejnym kroku nie przesuwa auta więcej niż 0,1 m. Kilka modeli i geometrii, mediana trzech ziaren.
- Bez regresji: testy `vehicle-high-centred.test.ts` (G-1198, G-1201), `vehicle-bank.test.ts`, `vehicle-righting.test.ts`; liczba obrotów na sondach G-1201 bez wzrostu; miejsce zawsze się znajduje albo auto zostaje na miejscu (bez pętli obrotów, limit prób `gaveUp`).
- Koszt: szukanie miejsca idzie rzadko, ale zmierz czas kroku przy obrocie (bez wzrostu limitów testów, nowy test poniżej 50% limitu, ADR-0083).
- Zapis i wczytanie w trakcie obrotu deterministyczne; nowe pole stanu zgłoś przed dodaniem.
- Złoty hash w `determinism.test.ts`: nie aktualizuj, zgłoś liczbę i powód, jeśli się zmienia.
- Bramki z worktree: `pnpm test:related`, `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:rerun sim` (przez /home/user/bin/seki-heavy, z wystarczającym limitem czasu), code-health. Plik w `changelog.d`, jeśli widoczne dla gracza.
- Tylko nowe commity, bez amend/reset. Nie pushujesz. Nie kończ, dopóki każda bramka nie da wyniku.
- Gałąź `fix/g1202-obrot-w-bryle` od origin/main. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1202-raport.md` (dowód pada/przechodzi, liczby przed/po, wzorzec i różnice, skutki uboczne, polecenia rejestru). Odpowiedź krótko po polsku, bez myślników em.
