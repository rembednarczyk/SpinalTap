ADR-0125 etap 3b: walka wręcz, cios kończący i powalenie.

## Zmiany
- sim: cios w przeciwnika ogłuszonego parowaniem go powala.
- engine: cios kończący odrzuca głowę (klip „Receive Uppercut To The Face”), powalenie i wstawanie z klipów „Knocked Out” i „Stand Up”.
- FPP: parowanie pięściami w kadrze z pierwszej osoby (przez `CameraRig.meleeView`).
- Zabity albo znokautowany w czasie powalenia leży dalej, także na ścieżce `CharacterDeaths` (test idzie ścieżką gry).
- Wpis w `changelog.d/`.

## Sprawdzone
- `pnpm gates` u autora zielone; złoty hash bez zmian.
- Weryfikator: PRZYJĘTE po dwóch poprawkach (sonda ścieżki gry: głowa przy śmierci w 1,5 s 0,22 → 0,28 → 0,19 m zamiast 1,59 m; bez powalenia przebieg identyczny co do bitu; noszenie po nokaucie w powaleniu bez wstawania).

## Niesprawdzone
- Zrzuty z gry (gra nie startuje w Playwright w 60 s).
- Śmierć w powaleniu przy ragdollu (tylko czytanie kodu).
- Znane, poza etapem: postrzał ogłuszonego po parowaniu gra uppercut zamiast „Taking Punch”.

## Etap 3c w tym PR-ze (wstawanie po powaleniu, zapis v67)
- Obudzony z nokautu wstaje z klatki piersiowej (`EntitySnapshot.rising`, sekundy do końca), zapis v67 z migracją 66 → 67 (pole opcjonalne; starszy zapis: obudzony stoi od razu) i testem `persistence/test/rising-save.test.ts`.
- Weryfikator r2: PRZYJĘTE (sonda zapisu k = 0…400 kroków po przebudzeniu, `firstDivergence` null).
- Złote hashe (zgoda użytkownika 17.12 na hash walki wręcz, sama zmiana wersji): determinism b260047d → 6d2fa43a; reinforcement-sidestep kolumna golden seed 21 a1d9ea00 → 3dd20431, seed 5 403a6a5c → 67544069.
- Rejestr: G-1374 (biodra przy przejściu duszenie → upadek), G-1375 (stan alarmu po wczytaniu).
