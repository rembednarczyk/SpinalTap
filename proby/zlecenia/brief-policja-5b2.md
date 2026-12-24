# Brief: ADR-0116 etap 5b2 (wsiadanie i wysiadanie załogi radiowozu z animacją i drzwiami)

Rola: feature-builder. Prośba użytkownika 13.12: „policjanci nie mają animacji wsiadania/wysiadania i otwierania zamykania drzwi — dodaj”. Gałąź `feat/adr0116-5b2-drzwi-zalogi`, baza origin/main 24994c54 (po scaleniu #1709) (etap 5b: załoga 2× tessen_guard, `dismount`/`remount`, `CREW_WAIT`). Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/policja-5b2-raport.md`. Budżet startu 30 tys.

## Wejścia
- ADR-0116 (etapy 5a, 5b „Wykonanie”), raport 5b `scratchpad/policja-5b-raport.md` (odstępstwo: brak klipów wsiadania NPC, drzwi się nie otwierają).
- Klip graczki: `session.carAct` (`packages/sim/src/systems/vehicle-system.ts`, `startAct`, `approachPath`), jak to rysuje renderer i aplikacja (grep `carAct` w app/engine).
- Drzwi: `packages/engine/src/renderer/vehicle-door.ts` (drzwi nożycowe ADR-0097, `poseDoor`), `vehicle-door-shell.ts`, `vehicle-closeups.ts`; sprawdź, czy radiowóz w akcji ma bliski model z drzwiami, a jeśli nie, co trzeba.
- Granice pakietów: CLAUDE.md „Własność pakietów” i reguły twarde (sim bez engine; kolejność systemów tylko w `createSystems()`; nowy typ zdarzenia/kontraktu w core z ADR-em, jeśli zmienia granice).

## Zadanie
1. Sim: stan aktu załogi (podejście do drzwi, otwarcie, wsiadanie/wysiadanie, zamknięcie) jako dane deterministyczne, czytane przez renderer; ta sama logika co akt graczki, gdzie się da (wspólna funkcja zamiast kopii). Zapis: jeśli stan aktu wchodzi do zapisu, wersja zapisu i migracja z testem; złoty hash zmienia się tylko decyzją użytkownika (stop i raport, gdy by się zmienił).
2. Engine: klip wsiadania i wysiadania dla NPC (ten sam co graczki albo jego wariant), drzwi radiowozu otwierane i zamykane w rytmie aktu, po stronie danego strażnika.
3. Testy bez przeglądarki (sim: kolejność etapów aktu, drzwi zamknięte po odjeździe, zapis w trakcie aktu równy co do bitu); jeden spec e2e albo zrzut (`pnpm e2e --bg --out <scratchpad>/policja-5b2-e2e e2e/<spec>.spec.ts`, potem `pnpm czekaj …/e2e.json`). Zmiana wyglądu NPR: nowa migawka `e2e/npr-perf.spec.ts` tylko jeśli dotknięta, obejrzana.
4. ADR-0116: sekcja „Wykonanie (5b2, data)”; plik w `changelog.d/` (`pnpm changelog:nowy`); dowod, mutacje, bramki `pnpm gates --skip test:rerun`.

## Zasady
- Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Nie pushuj. Commity po polsku ze stopką z `scratchpad/stopka.txt`.
- Nowe testy do 50% limitu w tempie main (CI ok. 5× wolniej niż lokalnie pod obciążeniem). Bez podnoszenia limitów i wyjątków.
- Rejestr: przed `rej.py g-new` sprawdź najwyższy numer G na origin/main i w otwartych PR-ach, bierz następny wolny.
- Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
