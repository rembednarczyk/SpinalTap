## Co
ADR-0116 etap 8a: kradzież auta, którą widzi załoga radiowozu Tessenu, daje zgłoszenie kanałem `patrol`, heat 1 i pościg według 6b.
- `carTheft` w `Offence` (sim/world/context.ts), ustawiany przez `breakIn`, `takeCar`, `takePolice`.
- `crewWitness` w `police-sight.ts`: radiowóz na trasie albo jednostka na wezwaniu z załogą w środku, wzrok `crewSight` (reguła patrolu).
- `witness` (crime-system.ts) po kamerze i pieszym patrolu sprawdza załogę; jeden czyn daje jedno zgłoszenie.
- `CrimeKind`, `CRIME_HEAT`, `WitnessChannel` i zapis bez zmian; toast „Patrol widział: kradzież auta” już był. ADR: plan i wykonanie 8a, `changelog.d/`.

## Etap 8b w tym PR-ze (radiowóz dołącza do pościgu)
- Przy pościgu Tessenu patrol na trasie, którego załoga widzi graczkę (`crewSight`), dołącza jako jednostka pościgu (`joinHunt` w `police-call-system.ts`), ponad `CHASE_UNITS` poziomu, do `MAX_UNITS`; flaga domeny `tessen-joined:<id>` (bez zmiany schematu).
- Kontrakt: zdarzenie `PoliceJoined { vehicleId, at }` w `core/events` (tylko prezentacja), toast radia `heat.radioJoined` en/pl, `changelog.d/`.
- Test `police-join` (4 przypadki, dowód 3/4 pada bez zmiany); `police-chase` „on foot, seed 9” czyta jednostkę poziomu zamiast `units[0]` (weryfikator: nie luzuje testu). Weryfikator 8b: PRZYJĘTE.

## Sprawdzone
- `pnpm gates` 7/7; złote hashe bez zmian.
- Test `police-car-theft.test.ts` (4 przypadki, w tym zapis i wczytanie); `pnpm dowod`: bez zmiany padają 2.
- Weryfikator: PRZYJĘTE (jedno zgłoszenie przy kamerze i załodze, pusty i własny radiowóz nie są świadkami, 9 plików testów zależnych 89/89).

## Znane ograniczenia (rejestr)
- G-1390 załoga nie widzi graczki w środku szeregu aut (wzrok na klatkę piersiową); G-1391 martwa załoga po remount; G-1392 dwie reguły świadka; G-1393 komentarz `POLICE_CREW_HEAT`.
- `crime-system.ts` ma 500/500 linii: następna zmiana wymaga podziału.

- G-1394 patrol bez drogi po grafie nie dołącza; G-1395 balans ucieczki na poziomach 1–2 niezmierzony; G-1396 podwójny toast; G-1397 `police-call-system.ts` 491/500 linii.
- Po połączeniu 8a+8b: tsc czysty, testy policji i hashy 74/74.

## Niesprawdzone
- Przejęcie auta z ruchu pod okiem załogi (ta sama ścieżka, bez testu); gra w przeglądarce.
- Po scaleniu 7b: świadkowie-cywile wydzieleni do `civilian-witness.ts` (crime-system 478 linii), kod przeniesiony bez zmian.

## Etap 8c w tym PR-ze (czyny w ruchu drogowym)
- core: `CrimeKind` + `driveBy` (heat 2) i `hitAndRun` (heat 1), koszt dla ulicy `hitAndRun: -1` jak `assault`, teksty en/pl.
- sim: czyn zza kierownicy ma `atWheel`; świadkiem jest też załoga radiowozu; strzał poza walką z auta to `driveBy`, potrącenie `hitAndRun` (wcześniej `assault`), śmierć potrąconego `murder` z `atWheel`. Zaalarmowany strzałem strażnik jest świadkiem czynów z `atWheel`.
- Taranowanie i niebezpieczna jazda opisane w ADR jako 8c2 (nowe wykrycia).
- Test `police-traffic-crime` (8 przypadków, każdy < 2,5 s, sonda zapisu 360 kroków); dowód: bez zmiany pada 5 pozytywnych. Złote hashe i `SAVE_SCHEMA_VERSION` 66 bez zmian.
- Weryfikator: PRZYJĘTE. Rejestr: G-1406, G-1407, G-1409–G-1411 (podwójny toast przy strzale w radiowóz, asymetria strażnika, śmierć potrąconego przy odjeździe).

## Etap 8c2 w tym PR-ze (taranowanie i niebezpieczna jazda)
- core: `policeAssault` (heat 2, koszt ulicy −1), `recklessDriving` (heat 1), teksty en/pl.
- Taranowanie (`police-ram.ts`): wjazd w radiowóz patrolu z prędkością względną > 4 m/s, zgłasza załoga trafionego auta; jedno zgłoszenie na radiowóz.
- Niebezpieczna jazda (`reckless.ts`, `police-stop.ts`): > 4 m/s chodnikiem albo pod prąd (pas tras `cars` nigdy nie jest chodnikiem; trasy dostawcze na deptaku są, celowo); załoga przy heat 0 zatrzymuje z syreną, stój w 30 m albo po 8 s `recklessDriving` i pościg; stan to flaga `tessen-stop:<id>@<krok>`, zapis bez zmian.
- G-1397: podział `crime-system` → `crime-report.ts`, `police-call-system` → `police-answer.ts` (czysty przenos). G-1409: jedno zgłoszenie przy strzale przez obsadzony radiowóz. G-1410 (decyzja użytkownika 17.12 „Tak, walczy”): ofiara nie zgłasza napaści na siebie, ani pieszo, ani potrącona autem. `policeAssault` w `AFFRONTS` gangów.
- Weryfikator: PRZYJĘTE (dowód na HEAD 11/11, z bazy pada 5; sondy zapisu w trakcie zatrzymania). Poprawki z weryfikacji z dowodem (3 nowe asercje padają bez nich). Złote hashe i `SAVE_SCHEMA_VERSION` bez zmian. Rejestr: G-1417–G-1419.

## Etap 8d1 (dołączony, weryfikator r2 PRZYJĘTE)
- Broń w ręku na oczach patrolu Tessenu: ostrzeżenie „schowaj broń!”, po 4 s bez schowania `brandishing`, heat 1. Ostrzega tylko ten, kto ją jedynie obserwuje (przyjazny Tessen, załoga radiowozu); strażnik, który i tak zaatakuje, walczy bez ostrzeżenia.
- Po schowaniu broni kontrola; ucieczka ponad 30 m przez 8 s: `evadingStop`, heat 1 i pościg.
- Kontrakt: `brandishing`, `evadingStop` w `CrimeKind`/`CRIME_HEAT`; zdarzenie `PoliceWarning` (tylko prezentacja, toast w HUD, także przy zatrzymaniu z 8c2).
- Nowy system `police-armed` w `createSystems()`; schemat zapisu i złote hashe bez zmian.
