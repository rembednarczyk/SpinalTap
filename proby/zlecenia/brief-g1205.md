# Brief: G-1205 (glitch-fixer)

Wpis w `docs/glitches.md` (### G-1205, z notatką po G-1206): ciało rzucone w szczelinę przy zachodniej krawędzi rampy P-1 (x 409,4-410, z -5..2) ląduje na krawędzi placu (y ok. -0,9) zamiast na dnie wykopu (-4,96). Po G-1206 ślizg już nie skacze, ale zostaje wypchnięcie przez ścianę rampy (`hitWall`) na krawędź i wyskok ok. 1,4 m w locie przy lądowaniu.

Kontekst: tor rzutu i ślizgu `packages/sim/src/world/vehicle/strike-track.ts` (G-1197 #1554, G-1206 #1565: Coulomb po zboczu, wznios kosztuje 2g·rise), pokrewne `strike.ts`, `strike-run.ts`, `run-over.ts`. Raporty w scratchpadzie: `g1197-raport.md`, `g1206-raport.md` (z „Runda 2”, sonda przemiatania przy Alchemii), `v1565-raport.md`. Pokrewny G-1200.

Wzorzec: rozwiązanie kolizji z wyborem najkrótszego wektora wypchnięcia (minimum translation vector, Ericson „Real-Time Collision Detection” rozdz. 5; ciągła detekcja zamiast wypychania po fakcie, swept test). Zbadaj, czemu `hitWall` wypycha ciało na górną krawędź zamiast zostawić je w wykopie albo odbić w bok. Opisz różnice wobec wzorca.

Zasady:
- Pakiet sim. Najpierw test, który pada na main: rzut z (414,-10) na płd.-zach. i z (404,-10) na płn.-wsch. (ziarna i kąty z notatki: a1 s7, a3 s7, mediana trzech ziaren): ciało kończy w wykopie (y w pobliżu dna) albo przy ścianie, bez wyskoku ponad 0,5 m na metr w locie i ślizgu, i nie ląduje na krawędzi placu 4 m wyżej.
- Bez regresji G-1197 (odbicie od stromej skarpy przy kontakcie), G-1199, G-1206 (testy ślizgu po zboczu). Sonda przemiatania przy Alchemii przed i po: liczba skoków > 0,5 m/m i liczba ciał w ścianie albo pod terenem.
- Ciało nie może skończyć w bryle ani pod terenem.
- Zapis i wczytanie w trakcie lotu deterministyczne; nowe pole stanu zgłoś przed dodaniem.
- Złoty hash w `determinism.test.ts`: nie aktualizuj, zgłoś liczbę i powód, jeśli się zmienia.
- Bramki: `pnpm test:related`, `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:rerun sim` (przez /home/user/bin/seki-heavy), code-health. Z katalogu worktree. Plik w `changelog.d`, jeśli widoczne dla gracza. Limitów czasu i budżetów nie podnosisz. Nowy test krótki (bramka czasu: nowy test poniżej 50% limitu).
- Tylko nowe commity, bez amend/reset. Nie pushujesz. Nie kończ, dopóki każda bramka nie da wyniku.
- Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1205-raport.md` (dowód pada/przechodzi, liczby przed/po, wzorzec i różnice, skutki uboczne, polecenie `g-status` i ewentualne `g-new`). Gałąź `fix/g1205-szczelina-p1`. Odpowiedź krótko po polsku, bez myślników em.
