# refactor(sim): podział ruchu ulicznego bez zmiany zachowania (H5, ADR-0133)

`packages/sim/src/systems/traffic-system.ts` miał 785 linii i robił wszystko naraz. Teraz ma 57 i trzyma tylko kolejność kroków, słuch strzałów i wykrycie nowej sceny. Zachowanie gry, zapis i złote hashe są bez zmian.

## Moduły
- `traffic-yield.ts` (321 linii): pierwszeństwo, jazda za poprzednikiem i `lookAhead`. Reguła oddaje własne ograniczenie, a najmniejsze składa jedno miejsce (`hold`). Znikło zapamiętywanie i cofanie `allowed` i `player`.
- `traffic-spawn.ts` (252): pojawianie, znikanie i skok na rozkład.
- `traffic-drive.ts` (167): krok jednego auta.
- `traffic-clock.ts` (29): zegar ruchu i jego nadrabianie.
- `traffic-push.ts` (29): `pushOut`, gotowe dla etapu 1 ADR-0136.

`wreckInWay` w `traffic-wrecks.ts` też nie pisze już do `Ahead`. Zegar i wypychanie powstały przed jazdą, bo inaczej jazda importowałaby system, a system jazdę.

## Dowód
- Siatka `traffic-golden.test.ts`: 23 sceny, co krok wszystkie pola aut, ciała i zdarzenia. Skróty zmierzone na kodzie main 4a814778 i zgodne po podziale dla ziaren 1, 2 i 3. Na stałe zostaje ziarno 1, całość trwała lokalnie od 20 do 28 s zależnie od obciążenia maszyny (limit z planu: 20 s, więc na granicy).
- Scena patrolu: jednostka z Grafa na swojej trasie, Tessen nieufny, więc patrol trzyma się za Seki (`cap`), a strzał płoszy auta ulicy, patrolu nie. Scena rzuca błąd, gdy w chwili strzału Seki nie żyje, patrolu nie ma przy niej albo nie ma obok auta ulicy. Wcześniejsza wersja sceny była pusta (Seki ginęła po 1,6 s); znalazła to weryfikacja, kod gry się nie zmienił.
- Mutacje `h5-ruch.json`: 43, z tego 42 pada (trzy ostatnie puszczone osobno po poprawce sceny: strzał płoszy patrol, patrol bez limitu obserwacji, wrak nadpisuje bok gracza; tę trzecią łapie `traffic-near`): zamieniona kolejność reguł, pominięte cofnięcie ograniczenia, remis po id na skrzyżowaniu, „fresh”, nadrabianie zegara, pojawianie, wypychanie. Jedna przechodzi i jest tak opisana: warunek `PASS_AFTER` w `lookAhead` tylko oszczędza pytania, bo jazda sprawdza go sama.
- Progi `h5-progi.json`: każda stała ruchu ×0,5 i ×3, 62 mutacje. Siatka nie widziała pięciu, zamykają je dwie nowe sceny oraz testy `traffic-clock` i `traffic-near`.
- Czego siatka nie widzi: słabszego silnika po uszkodzeniu (łapie `vehicle-traffic-struck`), pogoni za rozkładem w zwolnionym świecie (łapie `kairos-traffic`) i dokładnego remisu w `onItsWay` (równe odległości co do bitu), który w grze praktycznie nie zachodzi.
- Dwie luki znalezione w niezależnej weryfikacji, w kodzie identycznym ze starym: wywołanie `wreckBefore` w `admit` (auto pojawia się przed wrakiem) oraz czas paniki liczony zegarem ruchu w zwolnionym świecie. Mutacje obu miejsc przechodzą przez testy. Wpisane do rejestru.
- Niezależna weryfikacja: ślady starego i nowego kodu identyczne co do bajtu w 14 miejscach spoza scen siatki (ziarna 11 do 24, po 1200 kroków).
- Krok ruchu na najgęstszej scenie (92 auta, stary i nowy kod na zmianę w jednym procesie): w miejscu `tysiaclecia` mediana par +0,8%, +1,7% i +2,1% w trzech biegach, w miejscu `warm` +1,9%, +3,4% i +1,8%. Limit to +3%: jeden bieg z sześciu go przekracza, przy obciążonej maszynie i 76 parach zamiast 304. Przy targu i na rondzie trolejbusów mediany od -0,1% do +2,5%.
- Granice w asercjach istniejących testów ruchu są bez zmian. Zmienił się import `lookAhead`, a w `traffic-wreck.test.ts` wywołania: `wreckInWay`, `wreckAllowed` i `roundWreck` osobno zamiast zapisu do `Ahead`.
- `pnpm gates` na ostatnim commicie: OK, 0 z 7 padło (`test:rerun` pominięte, robi je CI). Osobno `determinism*`, `traffic-*`, `police-traffic*`, `vehicle-traffic*`: 449 testów zielonych (przed skróceniem scen siatki i poprawką sceny patrolu).

## Przy okazji
- Siatka policji ma scenę jednostki bez załogi w drodze (luka z weryfikacji H4).
- 20 mutacji policji i 47 mutacji ruchu w `docs/mutacje` wskazuje moduły, w których jest dziś ich tekst. 13 mutacji policji zostaje, bo ich tekstu nie ma już w kodzie.
- `test:related`: `VehicleHorned` emituje teraz `traffic-drive.ts`, więc test G-1744 sprawdza `traffic-drive`, `traffic-siren` i `traffic-push` zamiast `traffic-system`, `traffic-siren` i `traffic-aside`. Nowy test pilnuje, że zmiana w ośmiu modułach ruchu uruchamia siatkę. Zmiana samego `traffic-aside.ts` nie wybiera już testów klaksonu ani siatki, zostają jej trzy testy reguł. Według wyboru `test:related` zmiana w `traffic-system`, `traffic-yield`, `traffic-spawn` i `traffic-clock` nie uruchamia lokalnie `traffic.test` ani `vehicle-traffic-struck`: zostają siatka i pełne testy w CI.

## Uwaga na przyszłość
Sceny siatki leżą na mapie Lublina. Zmiana reguł ruchu, rozkładu albo tych pasów zmieni skróty: `vitest -u` ręcznie, z regułą w commicie.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
