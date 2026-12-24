Potrącenia pieszych, etap 1 (ADR-0118, decyzja użytkownika 5.12): deterministyczny moduł potrąceń w sim.

- Klasa toru ciała według Ravaniego (1981), odległość rzutu w paśmie Searle'a (30 km/h 6,9 m, 50 km/h 15,4 m, 70 km/h 22,8 m z saltem).
- Ryzyko śmierci z krzywej Tefta (2011), los ze strumienia ziarna `strike:<id>:<tick>` (1000 ziaren w granicy 3σ); przejechanie kołami i uderzenie w ścianę podnoszą ryzyko.
- Auto traci pęd i dostaje obrażenia nadwozia; przejechanie leżącego: każde koło raz na przejazd, podskok auta.
- Przechodzień tła po potrąceniu staje się pełną postacią (100 HP, ofiara i świadek), nie wraca w tej sesji.
- Kontrakt core: `Transform.struck` (`StruckPose`), `VehicleRanOver` z `kind` i `at`, nowe `VehicleRanOverBody`, `DamageDealt.dir`.
- Poprawki przy okazji: śmierć od auta liczy się jako morderstwo (`noteViolence`); staczające się auto bez kierowcy nie daje graczowi napaści.

Renderer dostaje nowe pola, ale ich jeszcze nie używa: ragdoll po torze to etap 2. Złote hashe bez zmian. Dowód: z `world-car.ts` z main pada 5 z 6 testów `vehicle-strike`; sondy mutacyjne 12/12.

Do decyzji: zabity potrącony jest tylko obrazem (zwłoki w sim zgodnie z ADR-0075 tylko po ogłuszeniu), a decyzja 5.12 pkt 2 wymienia zwłoki.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
