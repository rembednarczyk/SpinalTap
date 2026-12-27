# G-1803, G-2136, G-2137, G-2143: radiowóz na wezwaniu i ruch uliczny
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/radiowoz2, gałąź fix/radiowoz-ruch od 50db27cc8 (PR #2132 z objazdem wraku, wchodzi do main; baza porównań i `--base` = 50db27cc8). Wpisy: `python3 -I tools/rejestry/rej.py show G-1803` w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt). Praca LEKKA: jeden vitest naraz, bez przeglądarki. Pliki: `packages/sim/src/world/police-{driver,round,one-way}.ts`, `systems/police-stages.ts`, `systems/traffic-{drive,spawn}.ts`. Sondy do wzięcia za wzór: S/v3-rad-*, S/objazd*.

## Zaczynasz od pomiaru, nie od poprawki
Jedna tabela „przed” na bazie: 8 ziaren, ruch mały i duży, wezwania na Grafa, Prusa, Biernackiego, 3 Maja, al. Tysiąclecia: dojazdy, czas dojazdu, postoje ponad 60 s, zderzenia radiowozu (z kim, kJ, miejsce), sekundy środkiem poza jezdnią. Trasa radiowozu ma być wyznaczana przez grę, a nie układana po pasie. Wpisy, których w ten sposób nie widać, zamknij jako nieodtworzone z dowodem.

## Osobny commit i test na wpis, w tej kolejności
1. **G-1803 (S3)**: radiowóz uderza w auta ruchu, także stojące przed przeszkodą (Grafa S 227-235, do 4,7 kJ), i we wjeżdżające z boku. Cel: 0 zderzeń ze stojącym autem na swoim pasie, zderzenia z ruchem razem co najmniej o połowę mniej, bez dłuższego dojazdu (mediana najwyżej +5 %).
2. **G-2137 (S3)**: mury na 3 Maja (trasa 25, S 130-250, do 77 kJ) i zjazd z jezdni na końcu Prusa (trasa 106, S 590).
3. **G-2136 (S4)**: patrol ruchu uderza na łuku Grafa w zaparkowany radiowóz (10,5 kJ), bo `roomBeforePlayerCars` czyta pas po stycznej zamiast po łuku.
4. **G-2143 (S4)**: radiowóz stoi do końca za przeszkodą przy dużym ruchu, i postoje 36-44 m za zaparkowanym radiowozem na Biernackiego. Ustal przyczynę; popraw tylko, gdy poprawka jest mała, inaczej opisz ją w raporcie.

## Warunki
Objazd wraku i reguła jednokierunkowych z #2132 bez zmian (`police-round-*`, `police-one-way` zielone). Zwykły ruch bez radiowozu porusza się identycznie, poza miejscem z G-2136. Reguły pościgu, poziomy poszukiwania i wzrok bez zmian. Złoty hash i migawki `police-unit-golden`, `traffic-golden`: jeśli drgną, wykaż, że wyłącznie z tych poprawek, i zmień ręcznie z powodem w commicie. Bez `any`, `Date.now`, `Math.random`. Plik do 500 linii, funkcja do 120.
Zdarzenie `VehicleHit` w nowym teście: użyj `hitsOf(sim)` z `packages/sim/test/crash-pace-scene.ts` (limit 20 plików w `tools/test-related/test/select.test.ts`).

## Dowód
Test każdego wpisu pada bez poprawki; test najwyżej 50 % limitu 20 s w CI (CI 3,5-5 razy wolniejsze), długie sceny przez `it.each`. Mutacje docs/mutacje/radiowoz-ruch.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, plus sam wszystkie testy `police*`, `traffic*`, `determinism*` w tle. Tabela „przed / po” na tych samych ziarnach. Opis PR S/pr-radiowoz2.md, pierwszy wiersz „Naprawia: …” tylko w pełni domknięte, zakończenie jak w S/pr-start.md; changelog.d.

## Kolizje
Sceny uliczne (worktree sceny: `street-scenes.ts`, `focus.ts`) i nogi (`clips/*`): nie ruszaj. Rejestru nie edytujesz; znaleziska poboczne w raporcie.

## Dopisane 27.12 15:50
CI #2132 padło na czasie: jeden test z czterema przejazdami trwał 21,7 s na wolnej maszynie. Dlatego: jeden przejazd radiowozu na przypadek testu (`it.each`), lokalnie najwyżej 3 s na przypadek. Gałąź #2132 ma teraz e32efa993: podział testów w `police-round-{wreck,lane}.test.ts` i scalony main, kod gry bez zmian. Jeśli dotykasz tych testów, najpierw `git fetch origin && git merge origin/fix/radiowoz-przeszkody`.

## Dopisek 27.12, 20:12
- Scalenie main: konflikt po #2132 wynika tylko ze scalenia jednym commitem. Dla każdego pliku sprawdź `git diff 50db27cc8 origin/main -- <plik>`; gdy pusty, weź swoją wersję (`git checkout --ours`), gdy nie (testy `police-round-lane`, `police-round-wreck`: rozbite na `it.each` przez limit czasu), zachowaj rozbicie z main i dołóż swoje.
- Pościg ma zostać bez zmian: `comeOn`, `STOOD` i czytanie łuku ogranicz do wezwań, chyba że przez to wraca zgłoszona wada; wtedy napisz to wprost w opisie PR z liczbami.
- Uderzenie 10,9 kJ na Grafie: prędkość wejścia ograniczona zakrętem przed autem, test z obu stron.
- To druga i ostatnia runda poprawek. Czego nie domkniesz, zostaw jako „Część G-…” z liczbami; nie dokładaj nowych reguł jazdy.
