# Brief: G-1213 i G-1218 (glitch-fixer), dwa commity, jedna gałąź

Wpisy w `docs/glitches.md`:
- **G-1213 (S3):** lot potrąconego ciała nie zna ścian gruntu (`hitBank` działa tylko w ślizgu). Gdy podłoga przed ciałem rośnie ponad nie (wykop, bieg schodów w dół bez bryły ściany), lądowanie stawia je na koronie ściany kilka metrów wyżej (Alchemia 425,4; 22,6; rzut 424,10 a1 s4: skok 3,0 m).
- **G-1218 (S4, wprowadzone w #1574):** `hitCeiling` ustawia `p.y = under - CROWN`, a `hitWall` liczy `high = p.y + CROWN`; przy (u-0,3)+0,3 > u strop wypada jako ściana. Poprawka: porównanie z tolerancją. Osobny, mały commit `fix(sim)` z testem jednostkowym (siatka 0,01 spodów płyt w [0,10]).

Kontekst: `packages/sim/src/world/vehicle/strike-track.ts` (G-1197 `hitBank`, G-1206 Coulomb, G-1205 strop w locie i wierzch bryły), `strike.ts` (`strikeWorld`, `floor`, `ceiling`). Raporty w scratchpadzie: `g1205-raport.md` (z „Runda 2”), `v1574-raport.md` (obie rundy, sondy w `v1574r2/`), `g1206-raport.md`, `g1197-raport.md`.

Wzorzec: ciągła detekcja kolizji w locie (swept test po odcinku kroku, Ericson „Real-Time Collision Detection” rozdz. 5 i 9; w kontrolerach postaci „step height” odróżnia stopień od ściany). Ściana gruntu w locie to wzrost podłogi na kroku ponad wysokość stopnia przy ciele niżej niż jej korona: ciało ma uderzyć w nią (cios `wall`, odbicie jak w `hitBank`), a nie wskoczyć na koronę. Opisz różnice wobec wzorca.

Zasady:
- Pakiet sim. Najpierw test, który pada na main: rzut z (424,10) na płn.-wsch. 40 km/h, ziarna 4..6 (mediana): wysokość ciała po szczycie lotu nie rośnie ponad 0,5 m na metr i ciało nie kończy na koronie ściany.
- Bez regresji G-1197, G-1199, G-1205 (testy `strike-solid-top`), G-1206 (`strike-slope`), G-1202. Ciało nie może utknąć w ścianie ani pod terenem. Przemiatanie przy Alchemii (z sond G-1205: 30/50/70/100 km/h) przed i po: skoki w locie > 0,5 m/m, ciała w bryle, pod terenem, nad stropem.
- Zapis i wczytanie w trakcie lotu deterministyczne; nowe pole stanu zgłoś przed dodaniem.
- Złoty hash w `determinism.test.ts`: nie aktualizuj, zgłoś liczbę i powód, jeśli się zmienia.
- Bramki: `pnpm test:related`, `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:rerun sim` (przez /home/user/bin/seki-heavy), code-health. Z katalogu worktree. Plik w `changelog.d`, jeśli widoczne dla gracza. Limitów czasu i budżetów nie podnosisz. Nowe testy krótkie.
- Tylko nowe commity, bez amend/reset. Nie pushujesz. Nie kończ, dopóki każda bramka nie da wyniku.
- Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1213-raport.md` (dowód pada/przechodzi dla obu, liczby przed/po, wzorzec i różnice, skutki uboczne, polecenia `g-status` i ewentualne `g-new`). Gałąź `fix/g1213-sciana-gruntu-w-locie`. Odpowiedź krótko po polsku, bez myślników em.
