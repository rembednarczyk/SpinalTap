---
title: Rodziny pnpm car:probe
kind: object
description: sondy fizyki aut jako polecenie - dip, ditch, hump, mirror, save, field, ledge, roof, HEAD wobec refu
status: verified
date: 2026-12-12
commit: 59855c0b
---
# Rodziny pnpm car:probe

`pnpm car:probe <rodziny>` puszcza te same sondy fizyki aut na bieżącym drzewie i na refie (domyślnie `origin/main`) i drukuje tabelę ref | HEAD z gwiazdką przy różnicy oraz przebiegi, które się zmieniły.

## Why this shape
- Każdy naprawiacz fizyki aut pisał od zera te same sondy (niecki, lustro, zapis, pole bloczków, uskoki). Jedno polecenie daje te same liczby autorowi i weryfikatorowi (decyzja 12.12, OPT-2).
- Wzorzec: złoty wzorzec Feathersa w wersji różnicowej (McKeeman 1998). Wzorcem jest przebieg na refie, nie plik w repo, więc po świadomej zmianie fizyki nie ma czego przepisywać; `mirror` to relacja metamorficzna.
- Moduły aut importowane po ścieżce z każdego drzewa, typy z bieżącego: sonda mierzy ref i HEAD tym samym kodem.

## Shape
- Rodziny: `tools/car-probes/src/families/index.ts:10 FAMILIES`, grupy `dips` i `all`. Kontrakt rodziny `tools/car-probes/src/family.ts:38 Family` (przypadki, przebieg, tabela, liczby werdyktu `headline`, wynik słowem).
- `dip`, `ditch`, `hump`: `tools/car-probes/src/families/dips.ts:122 dipFamily` na `tools/car-probes/src/families/dips.ts:42 dipGround`; 480 układów × 9 ziaren; przewrotka przy up < `tools/car-probes/src/families/dips.ts:31 OVER`, para rozjechana przy `tools/car-probes/src/families/dips.ts:33 SPLIT`.
- `mirror`: `tools/car-probes/src/families/mirror.ts:119 mirrorFamily`, różnica stanu pary po 2 s i pierwszy podkrok ponad `tools/car-probes/src/families/mirror.ts:24 FIRST` (1e-12).
- `save`: `tools/car-probes/src/families/save.ts:114 saveFamily`, zapis i wczytanie co 5 kroków, rozjazd co do bitu.
- `field`: `tools/car-probes/src/families/field.ts:146 fieldFamily` na `tools/car-probes/src/families/field.ts:51 fieldGround` (bloczki 0,3 m co 1,5 m, 9 przesunięć × 6 modeli; `field64`: 64 przesunięcia), skok w kroku, wypchnięcie ponad `tools/car-probes/src/families/field.ts:37 KICK`, podłoga w bloku przez `floorUnder`.
- `ledge`: `tools/car-probes/src/families/ledge.ts:93 ledgeFamily`, zrzuty i uskoki 1,5 i 3 m, 7 modeli.
- `roof`: `tools/car-probes/src/families/roof.ts:65 roofFamily`, auto na dachu w poprzek rowu, wałów, krawężnika i załomu zbocza, 6 modeli, 14 s: obroty na koła (więcej niż jeden to miejsce, które nie trzymało auta, G-1269, G-1271).
- Uruchomienie: `tools/car-probes/src/car-probe.ts:24 runCarProbe` (Vitest w drzewie), moduły `tools/car-probes/src/sim-modules.ts:34 loadSim`, porównanie `tools/car-probes/src/compare.ts:29 compareFamily`, werdykt wszystkich rodzin z flagą REGRESJA `tools/car-probes/src/verdict.ts:34 verdict` (ADR-0122 P2).

## Connected to
- Sondy wołają `driveCar` ([proces driveCar](drive-car.md)) na własnych gruntach ([CarGround](car-ground.md)); `field` czyta `floorUnder` ([obrót na koła](obrot-na-kola.md)).
- Która rodzina dla której karty: [meeting](meeting.md) i [groundContacts](ground-contacts.md): `field`, `dips`, `mirror`; [solve i block](solve-block.md): `mirror`, `field`; [pushOut](push-out.md): `dips`, `field`, `ledge`; [bottomOut](bottom-out.md): `ledge`, `mirror`; [obrót na koła](obrot-na-kola.md): `roof`, `field`; zapis stanu auta: `save`.

## If you change this
- **Hits:** zmiana nazwy albo kształtu funkcji w `body-ground.ts`, `step.ts`, `state.ts`, `saved-cars.ts` łamie ref albo HEAD w czasie biegu (komunikat z nazwą brakującej funkcji). Nowa rodzina: plik w `families/`, wpis w `FAMILIES`, `headline` (liczby, w których niżej znaczy lepiej) z przypadkiem w `tools/car-probes/test/verdict.test.ts`, przypadek w `tools/car-probes/test/car-probes.test.ts`.
- **Does not hit:** testów gry (test narzędzia sprawdza narzędzie, nie liczby fizyki); złotych hashy.

## Surfaces
Autor i weryfikator zmian w `packages/sim/src/world/vehicle/` (README narzędzia: kiedy narzędzie, kiedy własna sonda). Pełny bieg przez `seki-heavy`.

## See
`tools/car-probes/README.md` (polecenie, czasy, liczby z main). ADR-0120 „`pnpm car:probe`”: `field` mierzy też `floorUnder` (cała podłoga) i ma 9 przesunięć, `field64` 64 (pytanie P8, E1).

Zasady zachowania auta z losowym kierowcą (decyzja 13.12, tylko ewidentne przełamania): `packages/sim/test/vehicle-rules.test.ts`, sceny i kierowca w `packages/sim/test/car-rules-drive.ts`. Cztery modele na płaskim, zboczu, schodkach z uskokiem i w zagrodzie ze ścian: nadwozie poza gruntem i ścianą, stan skończony, bez wystrzału (prędkość i energia na krok), powrót na koła z dachu i boku w 7 s, bez gazu bez przyspieszania, zapis i wczytanie co do bitu. Progi jako nazwane stałe z komentarzem, mutacje progów w `docs/mutacje/zasady-auta.json` (`pnpm mutate`). Sondy wyżej porównują HEAD z refem; ten test pilnuje bezwzględnych granic w każdym PR.
