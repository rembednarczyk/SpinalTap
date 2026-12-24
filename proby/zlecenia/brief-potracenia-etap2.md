# Brief: potrącenia pieszych, etap 2 (engine): ragdoll po torze z symulacji

Repo: /home/user/SpinalTap (pracujesz w swoim worktree; gałąź `feat/potracenia-ragdoll` od origin/main). Nie pushujesz. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/potracenia-etap2-raport.md.

## Najpierw przeczytaj
- CLAUDE.md (reguły twarde, testy ADR-0046, NPR i migawka, god objecty ADR-0031: plik do 500 linii, funkcja do 120, klasa do 20 metod).
- `docs/adr/0118-potracenia-pieszych.md` w całości, zwłaszcza „Etap 2 (engine, osobny PR): ragdoll po torze” i „Runda 2 po weryfikacji” §3 (hold last frame, `CharacterDeaths.lie`, który etap 2 ma podmienić).
- `docs/adr/0075-chwyt-ragdoll-zwloki.md` §4 (werlety: 14 cząstek, ok. 26 więzów, budżety 3 telefon / 6 komputer, najstarszy zamarza).
- Kod etapu 1 (w main od #1427): `packages/core/src/ports/struck.ts` (`Transform.struck`: `track`, `t`, `hits`, `spin`, `rest`, `up`/`fatal`), `packages/sim/src/world/vehicle/strike*.ts`, `packages/engine/src/renderer/character-deaths.ts`, `character-views.ts`, `clips/car-clips.ts` (klip „thrown”, „getup”, `poseAtCar`, `leaveCar` z #1431).

## Zakres (jeden PR, engine)
1. Ragdoll na werletach w `packages/engine/src/renderer/ragdoll/` za fasadą `BabylonRenderer` (nowa część, własne pliki; nie dokładaj metod do istniejących dużych klas).
2. Prowadzenie po torze z symulacji dokładnie jak w ADR-0118 „Etap 2”: miednica kinematyczna w fazach `carried`, `flight`, `slide` (interpolacja `track` w czasie `t`); kończyny swobodne; impulsy w chwilach `hits`; `spin` w locie; po `rest.t` swobodne ciało, zasypia, leżenie z `rest.yaw`.
3. Przejście do wstawania (`up`): mieszanie pozy ragdolla do pierwszej klatki „getup” w 0,3 s. Zabity (`fatal`): leży po `despawn("removed")`, zapada się po `DEATH_LINGER` jak dziś (`deathSink`); podmień tym „hold last frame” z rundy 2.
4. Ziemia z NMT, ściany z prostokątów chunku (to co engine już ma do kamery i rysowania; bez nowych zależności engine → sim).
5. Budżety: 3 aktywne na telefonie (jakość low), 6 na komputerze, najstarszy zamarza w bieżącej pozie. Bez nowych siatek i wywołań rysowania (sterujesz kośćmi istniejącego riga/modelu).
6. Tłum (`crowd`) bez ragdolla: od runda 2 potrącony mieszkaniec jest już cywilem z rigiem.

Poza zakresem: zwłoki w symulacji (zasada śmierci E1, osobny ADR), `settle-body` (ADR-0075 etap 4), sim i zapis (nie zmieniaj złotego hasha), dźwięk.

## Wzorzec
Verlet integration z więzami odległości i relaksacją (Jakobsen 2001, „Advanced Character Physics”, Hitman: Codename 47), z prowadzeniem kinematycznym części ciała (powered/kinematic ragdoll, blending animacji i fizyki jak w active ragdoll i „ragdoll blending” np. Euphoria/NaturalMotion w uproszczeniu). Opisz w ADR-0118 (nowa sekcja „Wdrożenie etapu 2”), czym się różnimy (miednica prowadzona torem z sim zamiast siłami, deterministyczny krok renderera, budżet zamrażania).

## Testy (ADR-0046, bez przeglądarki)
- Testy engine na NullEngine (wzór: `packages/engine/test/car-leave-pose.test.ts`, `character-deaths.test.ts`, `car-pulled-head.test.ts`):
  - miednica w fazach prowadzonych leży na torze z sim (błąd < 5 cm);
  - po `rest.t` ciało zasypia na ziemi (żadna cząstka pod ziemią, energia maleje do zera w skończonym czasie), poza leżenia z `rest.yaw`;
  - `up`: ciągłość pozy przy przejściu do „getup” (skok kości < progu);
  - `fatal`: po `removed` zostaje w miejscu spoczynku, głowa nie idzie w górę (jak test rundy 2), potem zapada się;
  - budżet: 7. ragdoll na komputerze zamraża najstarszego; na low 4. zamraża;
  - stabilność: brak NaN i wybuchów więzów przy dużym `dt` (np. 0,1 s) i przy ścianie.
- e2e tylko spec swojej zmiany, jeśli w ogóle potrzebny (budżety: `npr-perf` jako raport); migawka NPR nie powinna się zmienić (ragdoll nie jest w kadrze migawki); jeśli się zmieni, nie aktualizuj bez opisu w raporcie.
- Każda poprawka błędu, który znajdziesz po drodze: test pada bez niej.

## Bramki przed oddaniem
`pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, potem testy engine i app (`pnpm test:rerun app engine` albo jak w repo), `pnpm build`, `tools/code-health`. Ciężkie komendy przez /home/user/bin/seki-heavy. Vitest uruchamiaj z katalogu repo (kafle mapy).

## Commity
Conventional Commits po polsku, małe; stopka każdego commita (także merge):
```
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
```
Bez identyfikatora modelu w treści. Nigdy amend, force-push, gołe `git stash`. Scalanie main: `git merge -m "…" origin/main` ze stopką. Plik w `changelog.d/` (zmiana widoczna dla gracza: potrącony leci i układa się jak bezwładne ciało).

## Raport (po polsku, wprost)
Gałąź i SHA, lista commitów, co zrobione, dowody testów (pada bez / przechodzi z), wyniki bramek z logami w scratchpad/potracenia-etap2/, czego nie sprawdzono (przeglądarka, telefon), ryzyka i znaleziska poboczne w formacie do `rej.py g-new`.
