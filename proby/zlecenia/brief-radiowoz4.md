# G-2150 (reszta), G-2163, G-2164, G-2167: radiowóz na wezwaniu wychodzi za szeroko z zakrętu
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/radiowoz4, gałąź fix/radiowoz-zakrety z origin/main 8b59cc2e2 (baza: `git merge-base HEAD origin/main`). Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2163` (tylko odczyt). Praca LEKKA: jeden vitest naraz, bez przeglądarki. Pliki: `packages/sim/src/world/police-{driver,round,beside,parked,lanes}.ts`, `systems/police-{stages,unit-body}.ts`. Gotowe sondy (skopiuj, nie pisz od zera): S/rad2-*.ts, S/v-rad4-hunt*.test.ts, S/rad3-dbg-scene.ts oraz to, co zostało po #2149.

## Najpierw przyczyna
Zapisz przebieg jednego przejazdu co krok dla każdego miejsca: prędkość, cel prędkości i skąd (bendSpeed, besideSpeed, przeszkoda), odchyłka od linii, kąt wozu względem linii, uślizg, energia uderzenia. Rozstrzygnij, czy wóz wchodzi za szybko, za późno hamuje, źle celuje (cięciwa), czy sama linia trasy przechodzi za blisko ściany. Każde miejsce może mieć inną przyczynę; nie zakładaj, że jest wspólna. Jeśli linia albo obrys na mapie jest błędny, NIE ruszaj danych mapy: opisz to (wymaga kuratora).

## Miejsca
1. **G-2167** Hipoteczna, trasa 119, S 3: 9,9-34,3 kJ w każdym przejeździe; Peowiaków, trasa 0, S 17-20: 3,3-9,1 kJ w 12 z 12.
2. **G-2164** Biernackiego, powrót S 562 (wezwania S 480 i S 500, drugie wezwanie): ok. 3,8 m za szeroko, do 22,8 kJ; Plac Zamkowy, trasa 60, S 172, ziarno 736: 18,9 kJ.
3. **G-2163** Niecała, trasa 28, S 372, wezwanie S 300: 12,6-20,4 kJ, 7 z 8 ziaren (731-738), na własnej linii.
4. **G-2150, reszta** Hipoteczna, trasa 119, S 115-116: zaparkowane auto, 15 z 16 przejazdów, do 5,4 kJ; podejrzenie: `besideSpeed` nie widzi obrotu przodu.
Cel: 0 uderzeń w ścianę i zaparkowane auta w tych miejscach na 8 ziarnach, najwyżej lekkie otarcie poniżej 1 kJ opisane wprost. Mediana dojazdu na ulicach bez tych zakrętów najwyżej +3 %, na tych ulicach podaj przed i po. Osobny commit i test na wpis; wspólna przyczyna może mieć jeden commit z testem na każde miejsce.
Czego nie da się naprawić bez nowej reguły jazdy lub zmiany mapy: opisz w raporcie i zostaw, bez naciągania.

## Warunki
Pościg za Seki, objazd wraku (#2132), jednokierunkowe (#2139), zaparkowane auta (#2149) bez pogorszenia: ta sama tabela co w #2149 przed i po (dojazdy, mediana, postoje ponad 60 s, zderzenia z energią i miejscem, sekundy poza jezdnią) na Biernackiego, Narutowicza, Turystycznej, Grafa, 3 Maja. Poziomy poszukiwania i wzrok bez zmian. Zwykły ruch bez radiowozu identyczny krok po kroku. Złoty hash, `police-unit-golden`, `traffic-golden`: jeśli drgną, wykaż, że wyłącznie z tych poprawek, i zmień ręcznie z powodem w commicie. Bez `any`, `Date.now`, `Math.random`. Plik do 500 linii, funkcja do 120. `VehicleHit` w nowym teście przez `hitsOf(sim)` z `packages/sim/test/crash-pace-scene.ts`. Jeden przejazd na przypadek (`it.each`), lokalnie do 3 s (CI jest 3-4 razy wolniejsze, próg nowego testu 10 s). Zanim napiszesz nowy plik testu, sprawdź, czy nie istnieje.

## Dowód
Test każdego miejsca pada bez poprawki. Mutacje docs/mutacje/radiowoz-zakrety.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, plus sam wszystkie `police*`, `traffic*`, `determinism*` w tle. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-radiowoz4.md: pierwszy wiersz „Naprawia: …” tylko w pełni domknięte, części jako osobny akapit „Część G-…”, zakończenie jak w S/pr-okna.md; changelog.d.

## Kolizje
Otwarte PR-y #2153 i #2154 oraz gałęzie `tulow`, `swiatlo-postaci`, `malunek` nie ruszają `packages/sim`. Nie ruszaj `packages/engine`. Rejestru nie edytujesz; znaleziska poboczne w raporcie.
