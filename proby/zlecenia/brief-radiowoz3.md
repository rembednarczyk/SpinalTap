# G-2150, G-2151, G-2007: radiowóz a zaparkowane auta, ruch a stojący radiowóz, martwa załoga
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/radiowoz3, gałąź fix/radiowoz-zaparkowane z najnowszego origin/main (baza porównań: `git merge-base HEAD origin/main`). Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2150` (tylko odczyt). Praca LEKKA: jeden vitest naraz, bez przeglądarki. Pliki: `packages/sim/src/systems/police-{stages,dispatch,unit-body}.ts`, `world/police-{driver,round,lanes,beside,one-way}.ts`, `systems/traffic-{drive,player-cars}.ts`. Gotowe sondy z #2139 (skopiuj, nie pisz od zera): S/rad2-*.ts, S/v-rad4-hunt*.test.ts, S/rad3-dbg-scene.ts.

## Zaczynasz od pomiaru
Ta sama tabela co w #2139, przed poprawką: 8 ziaren, ruch mały i duży, Biernackiego, Narutowicza, Turystyczna, Grafa, 3 Maja: dojazdy, mediana czasu, postoje ponad 60 s, zderzenia radiowozu (z kim, kJ, miejsce), sekundy poza jezdnią. Trasę wyznacza gra.

## Osobny commit i test na wpis
1. **G-2150 (S3)** `obstacles()` w `police-stages.ts` czyta vehicle, car i body, a nie encje `parkedCar` z kafli mapy. Biernackiego, trasa 70, wezwanie S 500, ziarno 11, mały ruch: uderzenie w hatchbacka 3,1 kJ; Narutowicza S 134, 1,7-2,3 kJ. Cel: 0 uderzeń w zaparkowane auta na linii radiowozu, bez nowych postojów za autem stojącym poza jezdnią (parkingi równoległe obok pasa nie mogą go zatrzymywać ani zwalniać) i mediana dojazdu najwyżej +3 %. Sprawdź koszt: zaparkowanych aut jest kilkaset, pytaj tylko o te w pobliżu.
2. **G-2151 (S3)** Turystyczna, trasy 94 i 95, S 330: radiowóz stoi i przepuszcza, a auto trasy 95 uderza w niego z 10,6 m/s (18,3 kJ, ziarno 608, mały ruch). Ustal, czego auto ruchu nie widzi (włączanie się z innej trasy), i czy tak samo uderza w inne stojące auta: auto graczki, wrak, zaparkowany radiowóz. Cel: hamuje; zwykły ruch bez takiej przeszkody porusza się identycznie krok po kroku.
3. **G-2007 (S4)** Radiowóz z martwą załogą liczy się do puli jednostek pościgu, więc wsparcie przyjeżdża później. Cel: przestaje się liczyć, a zostaje na ulicy jako porzucone auto; liczba jednostek na poziom i odstępy bez zmian.
Jeśli poprawka wymaga nowej reguły jazdy albo zmiany trudności pościgu ponad to, opisz ją w raporcie i nie wprowadzaj.

## Warunki
Objazd wraku (#2132), jednokierunkowe i jazda po łuku (#2139) bez zmian. Poziomy poszukiwania i wzrok bez zmian. Złoty hash i migawki `police-unit-golden`, `traffic-golden`: jeśli drgną, wykaż, że wyłącznie z tych poprawek, i zmień ręcznie z powodem w commicie. Bez `any`, `Date.now`, `Math.random`. Plik do 500 linii, funkcja do 120. `VehicleHit` w nowym teście przez `hitsOf(sim)` z `packages/sim/test/crash-pace-scene.ts`. Jeden przejazd na przypadek (`it.each`), lokalnie do 3 s. Zanim napiszesz nowy plik testu, sprawdź, czy nie istnieje.

## Dowód
Test każdego wpisu pada bez poprawki. Mutacje docs/mutacje/radiowoz-zaparkowane.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, plus sam wszystkie `police*`, `traffic*`, `determinism*` w tle, bo bramki wybierają tylko 40 najbliższych plików. Nie kończ, dopóki każda bramka nie da wyniku. Tabela przed i po na tych samych ziarnach. Opis PR S/pr-radiowoz3.md: pierwszy wiersz „Naprawia: …” tylko w pełni domknięte, części jako osobny akapit „Część G-…”, zakończenie jak w S/pr-okna.md; changelog.d.

## Kolizje
PR #2143 (wolne testy) zmienia testy `traffic-wreck`, `traffic-bodies-*`, `traffic-player-car`, `crowd`: nie przebudowuj ich, dokładaj nowe przypadki w osobnym pliku. Flota aut w rendererze (worktree lampa): nie ruszaj `packages/engine`. Rejestru nie edytujesz; znaleziska poboczne w raporcie.

- 28.12 02:45: PR #2143 jest w main (6b20fc96d). Zmienił testy traffic-*, crowd, police-pobliskie i file-times.json. Przed ostatnimi bramkami scal origin/main.
