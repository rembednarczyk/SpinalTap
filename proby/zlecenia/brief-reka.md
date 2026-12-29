# G-2193: dłoń leżącego po ogłuszeniu nad ziemią
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/reka, gałąź fix/reka-lezacego z gałęzi paczki lezacy2 (#2187, 3cc3d35c5, przyjęta, czeka na CI). Praca LEKKA.
**Zgoda użytkownika 29.12: „Tak unieś rękę”**, na propozycję: unieść rękę TYLKO w leżeniu po ogłuszeniu i na początku wstawania; chód, bieg i walka bez zmian. Nie obejmuje żadnej innej pozy rąk ani leżących zabitych.

## Dziś (zmierzone)
Leżenie po ogłuszeniu: lewa dłoń 12 postaci do 8,5 cm w ziemi, prawa u Goro i Sabu do 5,2 cm. Wstawanie, pierwsze 0,25 s: lewa dłoń Goro i Sabu 8 cm, Genzo, Oyaji i Nobu 6 cm. Kod: `packages/engine/src/renderer/{knockout-pose.ts,clips/{knockdown-clips,wake-clip,lying-lift,death-reach}.ts}`, testy `rise-skin`, `lying-skin`, `death-hands-model`. Odczytaj też G-2193 i G-2211 (`cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2193`, tylko odczyt).

## Cel
- Dłoń i palce wszystkich 39 postaci od 0 do 2 cm nad ziemią w leżeniu (dopuszczalne 1 cm w ziemi), a we wstawaniu najwyżej 2 cm w ziemi w każdej klatce; wyjątek z testu `rise-skin` na pierwsze 0,25 s znika.
- Ręka uniesiona najmniejszym obrotem barku i łokcia, który wystarcza (wzór: `death-reach.ts`); dłoń leży, nie wisi. Nie wchodzi w tułów, w głowę ani w ubranie głębiej niż dziś. Łokieć nie wygina się w złą stronę.
- Przejścia upadek, leżenie, wstawanie i stanie bez skoku: dłoń najwyżej 6 cm na klatkę ponad dzisiejszy ruch przy 30 kl./s.
- Poza ogłuszeniem pozy wszystkich postaci bajt w bajt jak przedtem, z testem. Symulacja i złote ślady bez zmian.

## Dowód
Tabela 39 postaci przed i po; test pada bez poprawki; pętle jako `it.each`, każdy test do 50 % limitu, `beforeAll(scene.warm, 20_000)`. **Film dla użytkownika** (obowiązkowy, przed scaleniem): przed i po obok siebie, leżenie i wstawanie, trzy postacie w tym Goro i jedna kobieta, kamera nisko z boku, 6-10 s: S/reka/film-uz.mp4 (S/podglad-zywo.md). Obejrzyj go klatka po klatce. Mutacje docs/mutacje/reka-lezacego.json z `--auto-linie` i `--auto-progi`, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-reka.md; plik w changelog.d.

## Kolizje
`mori-atlas` zmienia `tools/blender` i może dotknąć `renderer/model-*.ts`. Rejestru nie edytujesz.

## Z paczki lezacy2 (29.12)
Goro powalony drugi raz w 3,3 s (w trakcie wstawania) ma palce 9,6 cm w ziemi (przed paczką 3,8). Należy do tego zlecenia: ten sam cel 2 cm.

Kontrola #2187 zmierzyła szerzej: drugie powalenie w 3,3 s, przez ok. 0,3 s palce w ziemi: Goro 9,6 cm, Genzo 9,2, Tomo 7,5, ripperdoc 6,9, Kaito i fixer 4,6. Zabity 2 s po obudzeniu osuwa się jak ogłuszony i ma lewy kciuk do 8,8 cm w ziemi (Sabu). **Zabitych nie ruszasz**: zgoda użytkownika obejmuje tylko ogłuszonych i początek wstawania. Jeśli poza osuwania jest wspólna, rozdziel ją tak, by zabity miał ręce bajt w bajt jak na gałęzi #2187; w raporcie podaj, ile by zyskał, żeby można było o to zapytać.

Gałąź stoi na #2187; gdy ten wejdzie do main (squash), scal origin/main przed bramkami. Przy okazji, osobnym commitem: ogłuszony znowu ok. 1 s po obudzeniu i zaraz obudzony przeskakuje biodrami 33-35 cm w klatce (`poseRise` w takedown-clips.ts liczy czas wstawania od pierwszego obudzenia); w `leg-skin.test.ts` prawdziwie kopie tylko ganger, przestaw resztę na widok `enemy`.

## 29.12, 12:50: nowy Mori
Przed zleceniem albo zaraz po nim do gry wejdzie Mori z generatora (gałąź feat/adr0132-e7-mori-w-grze, worktree mori-gra, tylko odczyt). Jako ogłuszony ma lewą dłoń 69 mm w ziemi. Reguła uniesienia ma liczyć się z postaci (pomiar albo generator tabeli), nie z listy nazw, żeby objęła go sama po przeliczeniu; sprawdź go na jego pliku modelu, jeśli już tam jest.
