# Brief: G-1206 (glitch-fixer)

Wpis w `docs/glitches.md` (### G-1206): ślizg potrąconego ciała (po rzucie, faza po kontakcie z ziemią) trzyma ciało na podłodze bez składowej ciężaru wzdłuż zbocza. Pod górę nie hamuje szybciej, w dół nie przyspiesza. Stan sprzed G-1197.

Kontekst: tor rzutu i ślizgu w `packages/sim/src/world/vehicle/strike-track.ts` (G-1197, PR #1554, `hitBank`, look-ahead 1 m, BODY_R 0,25), pokrewne `strike.ts`, `strike-run.ts`, `run-over.ts` (G-1199). Raporty w scratchpadzie: `g1197-raport.md` (z „Runda 2”), `v1554-raport.md`. Testy: szukaj `strike-track`, `run-over-slope.test.ts`, `strike*.test.ts` w `packages/sim/test`.

Wzorzec: ślizg ciała po równi pochyłej z tarciem Coulomba (a = g·(sin θ − μ·cos θ) wzdłuż spadku; Ericson / każdy podręcznik dynamiki, w grach np. „slope sliding” w kontrolerach postaci Unity/Unreal: składowa grawitacji rzutowana na płaszczyznę podłoża). Opisz, czym się różnimy (np. ślizg w 2D po wysokości z heightAt zamiast pełnego ciała sztywnego, normalna z próbek terenu).

Zasady:
- Pakiet sim. Najpierw test, który pada na main: rzut w dół zbocza 0,3 m/m sięga dalej niż ten sam rzut na płaskim, w górę krócej (ten sam pęd startowy). Mediana trzech ziaren, jeśli rzut ma losowość.
- Bez regresji G-1197 (odbicie od stromej skarpy przy kontakcie, nie wcześniej), G-1199 (ciało na zboczu pod kołem), G-1205 nie naprawiaj (osobny glitch), ale nie pogarszaj: zmierz liczbę skoków wysokości > 0,5 m/m na sondzie przemiatania przy Alchemii (z g1197-raport.md), przed i po.
- Ciało nie może na płaskim i na zboczu poniżej kąta tarcia ślizgać się w nieskończoność (zatrzymuje się, gdy tan θ < μ). Ciało nie może wjechać na ścianę.
- Zapis i wczytanie w trakcie ślizgu deterministyczne; nowe pole stanu zgłoś przed dodaniem (schemat zapisu, migracja).
- Złoty hash w `determinism.test.ts`: nie aktualizuj, zgłoś liczbę i powód, jeśli się zmienia.
- Bramki: `pnpm test:related`, `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:rerun sim` (przez /home/user/bin/seki-heavy), code-health. Z katalogu worktree. Plik w `changelog.d`, jeśli widoczne dla gracza. Limitów czasu i budżetów nie podnosisz.
- Tylko nowe commity, bez amend/reset. Nie pushujesz. Nie kończ, dopóki każda bramka nie da wyniku.
- Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1206-raport.md` (dowód pada/przechodzi, liczby przed/po, wzorzec i różnice, skutki uboczne, polecenie `g-status` i ewentualne `g-new`). Gałąź `fix/g1206-slizg-zbocze`. Odpowiedź krótko po polsku, bez myślników em.
