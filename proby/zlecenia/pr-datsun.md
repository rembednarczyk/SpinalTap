## Co
Datsun 240K dostaje własną bryłę `datsun` 4,46 × 1,63 × 1,375 m (decyzja użytkownika 4.12, ADR-0058 opcja a). Kolizja i wygląd mają tę samą szerokość, silnik nie rozciąga żadnej z czterech wersji wyglądu.

- 91de30a0 `feat(core,sim)`: `datsun` w `VehicleModel`, `VEHICLE_SIZE`, `VEHICLE_MODELS`; udział w losowaniu (`BODY_SHARES`, `bodyOf`): sedan dostaje bryłę Datsuna przy tej samej soli `seedHash(tint, 11)`, którą renderer wybierał wygląd, więc Datsunami są te same auta co wcześniej. `propHash` renderera jako alias `seedHash` z core.
- 46e765e2 `feat(assets)`: wypiek Datsuna na bryłę 1,63 × 4,46 m (blisko, `-lite`, `-far`, `-hi`).
- 7b6aef40 `test(persistence)`: zapis auta `datsun` bez zmiany wersji zapisu.
- b7ffb883 `test(e2e)`: dwa nowe ujęcia w specu zrzutów aut (spec poza CI; limit 160 → 200 s na bryłę za dwa dodatkowe ujęcia na porę dnia).
- 2f5fbf10 `docs(adr)`: dopisek do ADR-0058.

Commitów 91de30a0 i 46e765e2 nie da się scalać osobno (stare pliki ściśnięte przez silnik).

## Wymiary
- Kolizja: pół-szerokość 0,91 → 0,815 m; fotel x 0,382 → 0,342 m.
- Rozstaw osi: fizyka 2,66 → 2,63 m, wygląd 2,64 → 2,62 m (prawdziwy 2,61 m).
- Wygląd: 1,82 × 4,5 → 1,63 × 4,46 m, skala silnika w poprzek 1,0.

## Symulacja
Złoty hash podłogi bez zmian, zapis bez nowej wersji. Przebieg Lublina: te same auta na ulicach, Datsuny węższe. Parkingi 298 → 302 auta (18 sedanów to Datsuny w tym samym miejscu, 7 Datsunów tam, gdzie sedan się nie mieścił, jedna taksówka o 3 m, jeden hatchback przy (2336, 421) znika). Pozostałe sedany losują z dwóch wyglądów zamiast trzech (zmiana tylko rysunku).

## Sprawdzone
typecheck, lint, depcheck, build, code-health; testy sim, core, persistence, engine, app, tools; `tables:check`, `hashes:check`; skan glitchy bez zmian miejsc. Test szerokości i test fotela padają na plikach sprzed zmiany. Zrzuty dzień/noc obejrzane.

## Nie sprawdzone lokalnie
Budżety telefonu i P-2, migawka NPR (CI), animacja wsiadania, telefon.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
