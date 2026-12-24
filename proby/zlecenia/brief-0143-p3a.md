# ADR-0143 P3a: elewacje 2077, Krakowskie przy klinice

Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md
Projekt (całość, zwłaszcza „Parter w każdej rodzinie”, punkty 3, 5 i tabela P3a): /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/elewacje/projekt.md
Rysunek celu: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/elewacje/rodziny.png (Koi ma w grze taras i nadbudowę zamiast dachu spadzistego; żar i sieć świecą na rysunku mocniej, niż wolno; parteru rysunek nie pokazuje)
ADR (tylko odczyt): /home/user/SpinalTap/.claude/worktrees/rejestr-1374/docs/adr/0143-pelna-moc-kierunek-obrazu-miasta.md, sekcja „Elewacje 2077 (P3), zasady”.
Prototyp z pomiarem (wzór wymiarów i kolizji, nie kod do skopiowania; uruchamianie: `ROWS=1 LEAN=1 NEWOWN=1 node --experimental-transform-types --import ../gra-pomiar/resolve.ts proto2.ts wynik.json` w katalogu elewacje/krytyka): /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/elewacje/projekt-pomiar/proto.ts

## Cel
14 kamienic między x 274 a 371 dostaje nowe elewacje w stylu z wycinka „Pełna moc”: pięć rodzin Krakowskiego (Grzebień, Wielki porządek, Koronka, Kapsuła, Fala) i własne projekty kliniki, Koi, Ramen, Kusuri, Pachinko, Hotelu Vanilla. Obrys, wysokość, drzwi, szyldy i zderzenia zostają.

## Podział na trzy PR-y
Całość to ok. 1 800 linii kodu bez testów i zmiana shadera, za dużo na jeden PR. Jedno zlecenie obejmuje jedną część; następna rusza po ocenie poprzedniej.
- **P3a-1, ściana i parter:** kroki 1–4.
- **P3a-2, dach i fabuła:** kroki 5–6.
- **P3a-3, malunek i mrok:** kroki 7–8, dopiero po scaleniu P1.
Warunki przyjęcia dotyczą każdej części w zakresie, który ona buduje.

## Start
Po scaleniu P1 (feat/adr0143-pelna-moc) z najnowszego origin/main, we własnym worktree. P3a-1 i P3a-2 potrzebują z P1 tylko parametru `?look=` (commit 509a0d89), więc na polecenie orkiestratora mogą ruszyć od niego. Do kroku 7 nie dotykasz packages/engine/src/npr/toon-city.ts.

## Lista budynków
Północ: w67499295 (Kapsuła), w67499280 (Koronka), w67499283 (Grzebień), w67499274 (Pachinko), w67499276 (Ramen), w67499277 (klinika), w67499278 (Fala), w67498732 (Koronka).
Południe: w67504364 (Wielki porządek), w66330642 (Kusuri), w66330644 (Koi), w66330638 (Hotel Vanilla), w67498760 (Grzebień), r1156579 (Kapsuła).
Pełny detal tylko na ścianach od Krakowskiego (środek ściany do 16 m od osi deptaka i zwrócony do niej). Boki: gzyms i malunek.
Dopasowanie budynku do id: wzór `keyedAt` w packages/engine/src/renderer/mapcity/landmarks/match.ts.

## Kroki (osobne commity)
1. `CityLook.facades` i wartość `elewacje` w `?look=` (packages/engine/src/npr/city-look.ts, packages/app/src/boot-params.ts). Domyślnie wyłączone; `full` go nie włącza do przyjęcia P3a. Część przechodzi z `ToonMaterials.cityLook` do `cell-builder.ts` i `cell-plan.ts` jako parametr.
2. `mapcity/facade2077/{family,assigned,window-grid}.ts`: tabela ręczna 14 budynków, `upperGlass` obok `groundGlass` (door-slots.ts:58), test trafienia w maskę shadera (`shaderGlass` w packages/engine/test/facade-glass-mask.ts). Liczba przęseł to round(długość / bay'), bez pętli z `groundGlass`, która dokłada przęsło za końcem ściany (w67499295).
3. `taken.ts` i `boxes.ts`: rezerwacje w kolejności z punktu 5 projektu, bryły dla skanu (wzór `doorwayFrameBoxes`, tools/glitch-scan/test/facade-solids.ts), testy kolizji.
4. `parts.ts` i `plan-near.ts` wpięte w cell-plan.ts po `planNearVertical`, przed `planWallClutter`. Klimatyzatory, talerze i markizy w zajętych polach pomijane bez zmiany losowań. Początek `u` dla kawałków ściany przy drzwiach (facade-plan.ts:90-114) tylko dla budynków z tabeli (klinika i Koi; obejrzyj witryny po obu stronach drzwi).
   Parter na każdym froncie: portal wokół istniejącej ramy drzwi, węgary i nadproże witryn z `groundGlass`, gzymsik nad parterem 0,30–0,35 m z przerwami `bandGaps`. Drzwi-meble od deptaka (u w metrach): w67499295 5,9; w67499280 9,5; w67499276 3,8; w67499278 6,7; w67504364 9,4; w67498760 4,5 i 13,5; pozycje w tabeli z testem zgodności z `WORLD_STREET_PROPS`. Drzwi gry: klinika 2,9–4,5, Koi 9,7–11,9.
   Nowy gzyms obejmuje stary z `trimBands` z zapasem co najmniej 2 cm u góry i u dołu. Na budynkach z rurą neonu (w67499274, w67499276, w67499278, Koi) ząbki i konsole kończą się nie niżej niż eave − 0,58. Pilaster narożny omija rurę spustową (0,25 m od końca ściany).
   Wykusz: UV od wysokości 1,25 kondygnacji (wzór `tierBox` w vertical-plan.ts) i ziarno, przy którym jego okno świeci nocą, z testem.
5. `crown.ts` (grzebień: żar tylko w dolnych 25–30 cm szczelin; szczyt) i `story.ts`: własne projekty. Klinika: przęsło 3 na piętrach 2–3 wolne pod patronkę z P4. Koi: szczyty na krawędzi tarasu, miejsce na karpia między nimi na tle nadbudowy cofniętej o 3 m, portal bez nagłówka (neon zajmuje 1,9–3,1 m). Pachinko: pilastry od 5,0 m.
6. Low i telefon oraz `plan-far.ts` (sama sylwetka).
7. Na końcu mała zmiana w npr/toon-city.ts: bit +32 w uv2.y, `facadeDecode` go odejmuje, malunek opaski, sadzy, zacieków i sieci za define. Bit dostają ściany bliskie i dalekie. W tym samym commicie port packages/engine/test/facade-glass-mask.ts i skrót `facadeDecode` w packages/engine/test/facade-glass-pin.test.ts; `decoded` i `glassFree` tego bitu nie czytają. Sieć kliniki: jeden romb na pole okna, żebro 14 cm, świecący rdzeń 3 cm tylko przy zapalonych oknach, po 40 m sama różnica tonu.
8. Nowa migawka w e2e/npr-perf.spec.ts (obejrzana przed commitem) i plik w changelog.d. Limity w tools/perf-budgets.json tylko odczytujesz.

## Warunki przyjęcia
- Bez parametru 0 różnych pikseli na migawkach NPR, w tych samych warunkach przed i po.
- Krawędź opaski na krawędzi okna: od 0 do 1 cm na zewnątrz, nigdy w świetle okna. Sprawdzone dla wszystkich okien 14 budynków względem maski shadera.
- 0 przecięć z drzwiami, neonami gry, szyldami, tablicami, kablami, kładkami, billboardami i meblami na ścianie. Poniżej 2,5 m wysięg nowych brył do 0,12 m; spód balkonu i wykusza od 2,9 m; wysięg do 0,95 m.
- Budynek do 2 500 trójkątów, własny projekt do 3 500; razem trzy części do 18 000 trójkątów i 36 000 wierzchołków high (prototyp 12 258 i 24 516, parter z wyliczenia ok. 2 900 i 5 800), do 2 500 trójkątów low (prototyp 1 512); daleki plan do +1 500 wierzchołków.
- Różnica widoczna: z oczu gracza, wzrok poziomo, noc i dzień, zmienia się co najmniej 20% pikseli ściany z 5 m i 25% z 10, 20 i 30 m wobec wersji wyłączonej. Nocą opaska co najmniej 1,2 raza jaśniejsza od tynku obok, w świetle i w cieniu. Progi są propozycją; gdy zrzut wygląda dobrze przy niższej liczbie, podaj ją i nie dokładaj brył pod wynik.
- Nowe światło najwyżej 2% ściany frontu, liczone z pola powierzchni.
- Sumy trójkątów i wierzchołków liczone z włączoną częścią: test miasta buduje dzisiejszy wygląd i sam nie zobaczy tej zmiany.
- Wywołania rysowania i siatki bez zmian. Limit 2 500 000 w map-city.test.ts i limity w tools/perf-budgets.json bez zmian. Kadr telefonu e2e/npr-perf.spec.ts:328 w limicie.
- Czas `planNearFrames` komórki 2:-1: do +20% w pomiarze parami z wyłączoną i włączoną częścią, co najmniej 9 prób, mediana.
- Żadnych dwóch stykających się budynków z tą samą rodziną i układem; na pierzei żaden ciąg trzech rodzin nie powtarza się zaraz po sobie.
- Progi: test tuż poniżej i tuż powyżej, `pnpm mutate --auto-progi --base origin/main`. Dodatkowe mutacje, które muszą paść: siatka okien przesunięta o 5 cm, wyłączona rezerwacja neonów, wykusz niżej o 0,5 m, klimatyzatory niepomijane, dodatkowe przęsło za końcem ściany, UV wykusza od zera.
- Zrzuty przed i po z tych samych kamer co /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/shots/dzis (zdobienia, prog, dachy) i z oczu gracza (1,5 m, 80°): wyjście z kliniki, spod Koi na północ, wzdłuż deptaka w obie strony. Noc w deszczu, dzień, low. Obejrzyj je i popraw, zanim oddasz. Zapis: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm/elewacje.
- Dwie sąsiednie klatki przy ruchu kamery: lamele nie migoczą bardziej niż dzisiejsze ściany (podaj udział zmienionych pikseli dla obu wersji).
- Sylwetka Seki i przeciwnika na tle nowych ścian z 5 i 15 m: kontrast nie gorszy niż dziś, podany liczbą.

## Sprawdź, zanim zbudujesz
- Czy gracz może wejść na dach któregoś z 14 budynków (z sąsiedniego dachu, kładki lub liny; drabin tu nie ma, w kodzie `ladderParts` używają tylko pawilon Alchemii i W-3). Jeśli tak, szczyt wyższy niż 0,95 m odpada, a grzebień ma przerwę w miejscu dojścia; wynik wpisz do raportu.
- Czy nazwy w CityLook i toon-rooms.ts zgadzają się z wersją scaloną.

## Poza zakresem
Narzędzie przydziału i reszta miasta (P3b i dalej), nadbudowy (vertical-plan.ts; stoją na 9 z 14 domów i do P3b zostają bez zmian), karp i patronka (P4), megabudowle, mapcity/landmarks, core, sim, zapis, złoty hash, udział zapalonych okien i paleta (P1b), pokoje za oknami i ościeża (P1), podnoszenie limitów, włączenie na stałe w grze.

## Kolizje z innymi pracami
- P1: npr/toon-city.ts, npr/line-art.ts, npr/toon-rooms.ts, npr/toon-material*.ts, npr/toon-shader.ts, mapcity/skyline*.ts. P3a zmienia z tego tylko toon-city.ts, w kroku 7, po scaleniu P1.
- P1b: światło, mgła, paleta. Nie zmieniaj barw tynku ani świateł okien; nowe akcenty to najwyżej 2% ściany.
- Przed krokiem 7 i przed oddaniem scal origin/main.
- Pliki do 500 linii, funkcje do 120 (tools/code-health); tekst dla gracza nie powstaje.

## Raport
Do 2500 znaków: commity, liczby z warunków obok limitów, ścieżki zrzutów, lista mutacji z wynikiem, dachy dostępne dla gracza, czego nie sprawdzono. Włączenie w grze następuje w osobnym commicie, po niezależnej ocenie i decyzji orkiestratora.

## Dopisek 22.12 po P3a-1 (dla P3a-2 i P3a-3)
- Neon Koi: skrajna prawa witryna ma nocą znów świecić (lokal fabuły). Projekt własny Koi w P3a-2.
- Z 30 do 50 m rodziny frontów prawie się nie różnią. O sylwetce decyduje dach: korony, szczyty i attyki mają być czytelne w czerni z 50 m, a malunek (P3a-3) ma dać dużą plamę na co najmniej 4 z 14 kamienic.
- W dzień stiuk zlewa się z jasnym tynkiem: różnica jasności co najmniej 1,15 także o 13:00.
- Nieużyte limity po P3a-1: ok. 5 500 trójkątów i 11 000 wierzchołków.

## Dopisek po weryfikacji P3a-1 (do zrobienia w P3a-2, osobny commit na początku)
- `openings.ts`, `groundFrames`: węgar Fali (w67499278, u 2,55-2,72) przecina miotłę Ume (`rd-dp-ume`) do 8 cm. Skan w `facade2077.test.ts` pomija `room-detail`: dodaj go do miejsc zajętych i do testu.
- Trzy zmiany, które dziś przechodzą testy: `cell-builder.ts:93` `lite` zamienione na `false`, `openings.ts` `canopy` na wysokości 2,3 m, `plan-near.ts` `order` bez omijania rury przy prawym rogu. Dopisz testy i mutacje.
