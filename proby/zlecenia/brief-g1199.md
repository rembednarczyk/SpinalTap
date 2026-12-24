# Brief: G-1199 (glitch-fixer)

Wpis w `docs/glitches.md` (### G-1199): koniec ciała leżącego wzdłuż stromego spadku nie daje garbu ani ciosu koła. `bumpyGround` i `runOverLying` porównują podłogę koła z `l.y`, czyli wysokością środka ciała. Na spadku 0,7 koło nie trafia od 0,85 m od środka, na spadku 1,13 (brzeg W-3) od 0,5 m. Test przyjęcia: ciało wzdłuż spadku 1,13: koło na każdym odcinku ciała daje garb i cios.

Kontekst: G-1196 (archiwum, PR #1546) wprowadził wspólne `onFloor` (`LEVEL` 0,5 m) z podłogą próbkowaną z wysokości mocowania sprężyny; G-1197 (PR #1554, w toku, plik `strike-track.ts`, nie ruszaj go) zmienia ślizg rzutu. Raporty: scratchpad `g1196-raport.md`, `v1546-raport.md`.

Wzorzec: ciało jako kapsuła/odcinek (Ericson, „Real-Time Collision Detection” 4.5 i 5.1.9, najbliższy punkt na odcinku), więc wysokość ciała w punkcie koła to wysokość najbliższego punktu osi ciała (interpolacja między głową a stopami albo podłoga pod tym punktem + LYING), a nie wysokość środka. Opisz, czym różni się nasze rozwiązanie.

Zasady:
- Pakiet sim. Najpierw test, który pada na main (spadek 0,7 i 1,13, koło na każdym odcinku ciała, mediana trzech ziaren tam, gdzie jest losowość), potem poprawka.
- Nie psuj G-1196: ciało pod rampą P-1 albo wiaduktem nadal nie jest najeżdżane, ciało na płaskim i na rampie jak na main (porównanie przed/po, sondy jak w v1546).
- Garb i cios mają zostać spójne (to samo `onFloor`).
- Zmiana reguł może zmienić złoty hash w `packages/sim/test/determinism.test.ts`: nie aktualizuj, zgłoś liczbę i powód.
- Bramki: `pnpm test:related`, `pnpm typecheck`, `pnpm lint`, testy pakietu sim (`pnpm test:rerun sim`), code-health. Ciężkie przez `/home/user/bin/seki-heavy`, z katalogu worktree. Plik w `changelog.d`, jeśli zmiana widoczna dla gracza.
- Tylko nowe commity, bez amend/reset. Nie pushujesz. Nie kończ, dopóki każda bramka nie da wyniku.
- Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1199-raport.md` (dowód pada/przechodzi, liczby przed/po, wzorzec, skutki uboczne, koszt na krok, polecenie `g-status` dla orkiestratora). Odpowiedź krótko po polsku, bez myślników em.
