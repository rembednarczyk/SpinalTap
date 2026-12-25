# ADR-0136 etap 4b: zderzenia liczone z prędkości widocznych
Zasady: S/brief-rules.md, gdzie S = /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad.
ADR: docs/adr/0136-auta-potracaja-seki.md: wiersz etapu 4, „Etap 4a zrobiony” (ostatni akapit: co zostało), „Ryzyka: Zderzenia w zwolnionym czasie”, „Zapis i złoty hash”.
Worktree: /home/user/SpinalTap/.claude/worktrees/zderzenia, gałąź fix/adr0136-e4b-zderzenia, załóż z fix/g1863-czas-aut (PR #2081 z etapem 4a jest w CI). Gdy #2081 wejdzie do main (squash), scal origin/main przed bramkami; przy konflikcie w plikach z #2081 bierz stronę main i nałóż własną zmianę. Najpierw `pnpm install --offline --frozen-lockfile`.

## Stan po 4a
`car.vel` i `car.ang` to prędkości własne auta w jego czasie; widoczna to własna × `carPace` (jej auto 1, reszta `worldTimeScale`). `car-pair.ts` (`pairImpulse`) i `collideTraffic` w `world-car.ts` liczą zbliżanie z własnych, więc w zwolnieniu jej auto za radiowozem przy 15 i 15 m/s daje 0 zamiast 6 m/s, a czołowo 30 zamiast 24.

## Zakres, osobne commity
1. **Para aut z fizyką** (`car-pair.ts`): gdy auta mają różne tempo, impuls (z tarciem i obrotem) liczy się w prędkościach widocznych (`vel` i `ang` × tempo), a zmianę oddaje się każdemu w jego czasie (÷ tempo). Para o tym samym tempie (dwa radiowozy, wszystko przy skali 1) idzie dzisiejszą drogą i ma ten sam wynik co do bitu. Zdecyduj i uzasadnij w ADR, co wtedy znaczą `speed` i `energy` dwóch aut świata w zwolnieniu (dziś własne: ta sama stłuczka oglądana wolniej).
2. **Ruch uliczny** (`collideTraffic`): prędkość pojazdu ruchu `st.v` jest w czasie świata. Dla jej auta bierz widoczną, dla radiowozu bez zmian (oba w czasie świata). `own` (czyn Seki, ADR-0130 §6) i `rammedPolice` liczą się z tego samego układu co `speed`.
3. **Reszta styków jej auta w zwolnieniu:** sprawdź `collideBodies` i `contactOf` (prędkość pieszego: własna czy widoczna?), `parked-crash.ts`, `run-over.ts`, `strike.ts`, `police-ram.ts`, `crash-deeds.ts`. Gdzie układy się mieszają, popraw w tym PR-ze, jeśli to jedna linia i test; większe opisz do rejestru. W ADR tabela miejsc: dziś, po, powód.
4. **Ryzyko z ADR-u, zmierz przed oddaniem:** zmiana oddana radiowozowi w jego czasie jest przy skanerze 1,67 raza większa niż widoczna (przy przyspieszeniu 3,3), więc po końcu zwolnienia auto może ruszyć skokiem. Zmierz widoczną prędkość i drogę radiowozu przed końcem i po końcu zwolnienia dla najechania z tyłu, czoła i boku (5, 15, 25 m/s) i porównaj z tą samą stłuczką bez zwolnienia. Granica: po końcu zwolnienia radiowóz nie jedzie szybciej niż po tej samej stłuczce, w tych samych prędkościach widocznych, przy skali 1, więcej niż o 10%. Jeśli granica nie wychodzi, zaproponuj regułę (np. ograniczenie oddanej zmiany do tej ze skali 1), wprowadź ją z testem i opisz jako odstępstwo.

5. **Pozostałości z kontroli 4a** (osobny commit, każda z testem, który pada):
   - `world/police-pit-approach.ts`, `occupantsOf`, pętla po `body`: prędkość pieszego NPC jest w czasie świata, więc trzeba ją pomnożyć przez `worldTimeScale` jak widoczną prędkość aut. Wzór pomiaru: Lubartowska, pieszy 4 m/s, skaner czyta 62 m zamiast 73, przyspieszenie 122 zamiast 160.
   - `systems/police-stages.ts`, `obstacles()`: kod dobry, brakuje testów na podwójne skalowanie dla innego radiowozu, auta ruchu i pieszego przecinającego drogę przy skanerze (trzy mutacje przechodzą, S/v-e4a-mut.json).
   - `systems/vehicle-system.ts`: `runLocator` zostaje w czasie gracza, a mutacja na `dt` przechodzi; test z zabranym radiowozem, z którego Seki wysiadła, przy skanerze.
   - `traffic-player-cars.ts`: ruch uliczny czyta jej auto z `car.vel` bez przeliczenia na czas świata, więc w zwolnieniu przewiduje jej przejazd za późno. Zmierz; popraw przez `inWorldTime`, jeśli przy skali 1 nic się nie zmienia.

## Testy przyjęcia
- Jej auto dogania zwolniony radiowóz i auto ruchu przy 0,6 i 0,3: zbliżanie równe widocznemu (co do 1%), uszkodzenia obu według tabeli mas z tej prędkości. Pada bez zmiany. To samo czołowo i bokiem.
- Równe prędkości widoczne: brak uderzenia, brak `VehicleHit`.
- Po odbiciu auta się rozchodzą w prędkościach widocznych, bez zakleszczenia i bez serii uderzeń co krok (policz `VehicleHit` na jedno zderzenie: tyle co przy skali 1).
- Pęd w prędkościach widocznych zachowany w parze (bez tarcia opon) co do 1%.
- Skala 1: oba złote hashe, police-unit-golden, traffic-golden i car-pair.test.ts identyczne. Zmiana którejś wartości oznacza błąd: znajdź przyczynę, sam nie aktualizuj.
- Wejście i wyjście ze skanera w trakcie styku: bez skoku położenia.
- Schemat zapisu bez zmian.

## Poza zakresem
`Striker`, potrącenia Seki pieszo, rzut pieszego w czasie auta (etap 5), tempo pościgu (ADR-0116 6i), to, że PIT w zwolnieniu nie trafia.

## Oddanie
Bez przeglądarki. ADR: status 4b, tabela, pomiar z pkt 4 i odstępstwa; usuń ryzyko, które zmierzono. Changelog: jedna linia dla gracza w changelog.d/. Mutacje: docs/mutacje/adr0136-e4b.json, progi w obie strony. Opis PR: S/pr-0136-e4b.md (bez linii z tytułem, stopka jak w S/pr-0136-e4a.md).
