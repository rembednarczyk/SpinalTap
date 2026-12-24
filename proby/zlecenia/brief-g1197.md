# Brief: G-1197 (glitch-fixer)

Wpis w `docs/glitches.md` (### G-1197): ślizg potrąconego wjeżdża po stromym brzegu bez limitu wzniosu. `strike-track.ts` ok. l. 226: `p.y = floor + LYING`, więc ciało wjeżdża po brzegu basenu W-3 2,5-3 m w górę na odcinku 1,5 m. Test przyjęcia: rzut z dna W-3 w stronę nabrzeża: ciało nie wznosi się ponad 0,5 m na metr ślizgu.

Wzorzec: limit wzniosu jak „step offset / slope limit” kontrolera postaci (Unity CharacterController `stepOffset`, `slopeLimit`; Ericson, „Real-Time Collision Detection” 5.5 dla ruchu próbkowanego). Wyższy stopień niż limit działa jak ściana: ślizg staje (albo odbija się z utratą prędkości). Dopasuj do tego, co już robi ślizg przy krawędziach (G-1185, G-1196, wspólne `onFloor`, `LEVEL` 0,5 m) i opisz różnicę.

Zasady:
- Pakiet sim. Najpierw test, który pada na main, potem poprawka. Test z progiem: mediana co najmniej trzech ziaren.
- Sprawdź, czy ciało przy uskoku w dół nadal spada (nie wolno go zatrzymać na krawędzi w dół) i czy rzut na płaskim i po rampie P-1 bez zmian (porównanie przed/po).
- Zmiana reguł symulacji może zmienić złoty hash w `packages/sim/test/determinism.test.ts`. Nie aktualizuj go; jeśli się zmienia, zgłoś to w raporcie z liczbą i powodem.
- Bramki: `pnpm test:related`, `pnpm typecheck`, `pnpm lint`, testy pakietu sim. Ciężkie przez `/home/user/bin/seki-heavy`, z katalogu worktree.
- Tylko nowe commity, bez amend/reset. Nie pushujesz. Nie kończ, dopóki każda bramka nie da wyniku.
- Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1197-raport.md` (dowód pada/przechodzi, liczby przed/po, wzorzec, skutki uboczne, polecenie `g-status` dla orkiestratora). Odpowiedź krótko po polsku, bez myślników em.
