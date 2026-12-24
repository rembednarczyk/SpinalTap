# ADR-0133 etap P2b1 (ruch według prawa drogowego)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (przeczytaj najpierw). ADR: docs/adr/0133-ruch-wedlug-prawa-drogowego.md (pkt „P2b”, „Test przyjęcia”, „Ryzyka”). Baza: origin/main (P2a scalone w #1970).
P2b dzielę na dwie partie. Ta partia (P2b1):
1. G-1849: mayLand i pojawianie się obok (traffic-system.ts ok. :622, :641) liczą odstęp bez v·T; nowe auto ma dostać odstęp Gippsa (s0 + v·T profilu), żeby nie hamowało ostro po pojawieniu się.
2. G-1850: lookAhead z far = reach + v·T dłużej trzyma `beside` przy graczce przed autem; zasięg decyzji o zjeździe obok ma nie rosnąć z v·T (albo wracać na środek pasa jak przed P2a). Test pokazujący czas powrotu na środek pasa przed i po.
3. Omijanie z odstępem bocznym 1 m (`PASS_ROOM`, także wraki), z odsyłaczem do przepisu (art. 24 ust. 2 PoRD dla pojazdów; dla przeszkody stałej „reguła gry”).
4. Odsyłacze do przepisu albo dopisek „reguła gry” w pozostałych stałych `traffic-*.ts`.
5. Sondy G-1647 i G-1648 w ziarnach 1–8 (wynik w raporcie), `pnpm bench:ab origin/main` (krok symulacji; P2a dało +5–6%, ta partia nie może dodać więcej niż kolejne +3%; jeśli więcej, zgłoś i zaproponuj).
Poza partią (P2b2): T trolejbusu 1,5 s, 10% agresywnych cywilów, strefa zamieszkania.
Twarde: nie luzuj testów ani limitów; testy wielu ziaren mediana trzech ziaren; nowy test < 5 s lokalnie i ≤ 50% limitu; liczba postojów G-1597 nie rośnie (pomiar przed/po). Złoty hash: podłoga nie ma ruchu, więc nie powinien się zmienić; jeśli się zmieni, zatrzymaj się i podaj przyczynę.
Kolizje: w PR #1963 (6g, testy policji sim), #1961 (engine), #1971, #1972 (ADR-0110), #1973 (ui); gotowe bez PR: ADR-0125 4b1 (melee), G-1826 (packages/sim/test/determinism-cars.test.ts, scena PIT), ADR-0110 3a (contract-*). Nie zmieniaj police-pit.ts ani car-pair.ts.
Dowód: `pnpm dowod` dla nowych testów; mutacje w docs/mutacje/adr0133-p2b1.json (`pnpm mutate`, też `--auto-progi --base origin/main`). Bramki: `pnpm gates` (VITEST_MAX_WORKERS=2, z korzenia worktree, limit czekania ≥ 3500 s). Nie kończ, dopóki każda bramka nie da wyniku. Stan etapu w ADR, wpis w changelog.d. Tylko nowe commity, bez pusha, nie edytuj rejestru.
Raport do 1500 znaków zapisz też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0133-p2b1-raport.md.
