# ADR-0143 P3a: elewacje 2077, Krakowskie przy klinice

Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md
Projekt (całość, zwłaszcza punkty 3, 5 i tabela P3a): /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/elewacje/projekt.md
Rysunek celu: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/elewacje/rodziny.png
ADR (tylko odczyt): /home/user/SpinalTap/.claude/worktrees/rejestr-1374/docs/adr/0143-pelna-moc-kierunek-obrazu-miasta.md, sekcja „Elewacje 2077 (P3), zasady”.
Prototyp z pomiarem (wzór wymiarów i kolizji, nie kod do skopiowania): /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/elewacje/projekt-pomiar/proto.ts

## Cel
14 kamienic między x 274 a 371 dostaje nowe elewacje w stylu z wycinka „Pełna moc”: pięć rodzin Krakowskiego (Grzebień, Wielki porządek, Koronka, Kapsuła, Fala) i własne projekty kliniki, Koi, Ramen, Kusuri, Pachinko, Hotelu Vanilla. Obrys, wysokość, drzwi, szyldy i zderzenia zostają.

## Start
Po scaleniu P1 (feat/adr0143-pelna-moc) z najnowszego origin/main, we własnym worktree. Jeżeli P1 nie jest scalone, a orkiestrator każe zacząć, baza to jego ostatni commit. Do commita 7 nie dotykasz packages/engine/src/npr/toon-city.ts.

## Lista budynków
Północ: w67499295 (Wielki porządek), w67499280 (Kapsuła), w67499283 (Grzebień), w67499274 (Pachinko), w67499276 (Ramen), w67499277 (klinika), w67499278 (Fala), w67498732 (Koronka).
Południe: w67504364 (Grzebień), w66330642 (Kusuri), w66330644 (Koi), w66330638 (Hotel Vanilla), w67498760 (Grzebień), r1156579 (Kapsuła).
Pełny detal tylko na ścianach od Krakowskiego (środek ściany do 16 m od osi deptaka i zwrócony do niej). Boki: gzyms i malunek.
Dopasowanie budynku do id: wzór `keyedAt` w packages/engine/src/renderer/mapcity/landmarks/match.ts.

## Kroki (osobne commity)
1. `CityLook.facades` i wartość `elewacje` w `?look=` (packages/engine/src/npr/city-look.ts, packages/app/src/boot-params.ts). Domyślnie wyłączone.
2. `mapcity/facade2077/{family,assigned,window-grid}.ts`: tabela ręczna 14 budynków, `upperGlass` obok `groundGlass` (door-slots.ts:58), test trafienia w maskę shadera.
3. `taken.ts` i `boxes.ts`: rezerwacje w kolejności z punktu 5 projektu, bryły dla skanu (wzór `doorwayFrameBoxes`, tools/glitch-scan/test/facade-solids.ts), testy kolizji.
4. `parts.ts`, `crown.ts`, `plan-near.ts` wpięte w cell-plan.ts po `planNearVertical`, przed `planWallClutter`. Klimatyzatory, talerze i markizy w zajętych polach pomijane bez zmiany losowań. Początek `u` dla kawałków ściany przy drzwiach (facade-plan.ts:90-114) tylko dla budynków z tabeli.
5. `story.ts`: własne projekty. Klinika: przęsło 3 na piętrach 2–3 wolne pod patronkę z P4. Koi: miejsce na karpia między szczytami, portal bez nagłówka (neon zajmuje 1,9–3,1 m). Pachinko: pilastry od 5,0 m.
6. Low i telefon oraz `plan-far.ts` (sama sylwetka).
7. Na końcu mała zmiana w npr/toon-city.ts: bit +32 w uv2.y, `facadeDecode` go odejmuje, malunek opaski, sadzy, zacieków i sieci za define. W tym samym commicie porty maski: packages/engine/test/facade-glass-mask.ts, door-slots.ts (`decoded`), tools/osm-import/src/decal-walls.ts (`glassFree`), skróty w packages/engine/test/facade-glass-pin.test.ts.
8. Nowa migawka w e2e/npr-perf.spec.ts (obejrzana przed commitem) i plik w changelog.d. Limity w tools/perf-budgets.json tylko odczytujesz.

## Warunki przyjęcia
- Bez parametru 0 różnych pikseli na migawkach NPR, w tych samych warunkach przed i po.
- Krawędź opaski na krawędzi okna: od 0 do 1 cm na zewnątrz, nigdy w świetle okna. Sprawdzone dla wszystkich okien 14 budynków względem maski shadera.
- 0 przecięć z drzwiami, neonami gry, szyldami, tablicami, kablami, kładkami, billboardami i meblami na ścianie. Poniżej 2,5 m wysięg do 0,12 m; spód balkonu i wykusza od 2,9 m; wysięg do 0,95 m.
- Budynek do 2 500 trójkątów, własny projekt do 3 500; razem etap do 16 000 trójkątów i 32 000 wierzchołków high (prototyp 12 514 i 25 028), do 2 500 trójkątów low (prototyp 1 660); daleki plan do +1 500 wierzchołków.
- Wywołania rysowania i siatki bez zmian. Limit 2 500 000 w map-city.test.ts i limity w tools/perf-budgets.json bez zmian. Kadr telefonu e2e/npr-perf.spec.ts:328 w limicie.
- Czas `planNearFrames` komórki 2:-1: do +20% w pomiarze parami z wyłączoną i włączoną częścią, co najmniej 9 prób, mediana.
- Żadnych dwóch stykających się budynków z tą samą rodziną i układem.
- Progi: test tuż poniżej i tuż powyżej, `pnpm mutate --auto-progi --base origin/main`. Dodatkowe mutacje, które muszą paść: siatka okien przesunięta o 5 cm, wyłączona rezerwacja neonów, wykusz niżej o 0,5 m, klimatyzatory niepomijane.
- Zrzuty przed i po z tych samych kamer co /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/shots/dzis (zdobienia, prog, dachy) i z oczu gracza (1,5 m, 80°): wyjście z kliniki, spod Koi na północ, wzdłuż deptaka w obie strony. Noc w deszczu, dzień, low. Obejrzyj je i popraw, zanim oddasz. Zapis: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm/elewacje.
- Dwie sąsiednie klatki przy ruchu kamery: lamele nie migoczą bardziej niż dzisiejsze ściany (podaj udział zmienionych pikseli dla obu wersji).
- Sylwetka Seki i przeciwnika na tle nowych ścian z 5 i 15 m: kontrast nie gorszy niż dziś, podany liczbą.

## Sprawdź, zanim zbudujesz
- Czy gracz może wejść na dach któregoś z 14 budynków (drabiny, kładki, lina). Jeśli tak, grzebień ma przerwę w miejscu dojścia, a wynik wpisz do raportu.
- Czy nazwy w CityLook i toon-rooms.ts zgadzają się z wersją scaloną.

## Poza zakresem
Narzędzie przydziału i reszta miasta (P3b i dalej), nadbudowy (vertical-plan.ts), karp i patronka (P4), megabudowle, mapcity/landmarks, core, sim, zapis, złoty hash, udział zapalonych okien i paleta (P1b), pokoje za oknami i ościeża (P1), podnoszenie limitów, włączenie na stałe w grze.

## Kolizje z innymi pracami
- P1: npr/toon-city.ts, npr/line-art.ts, npr/toon-rooms.ts, npr/toon-material*.ts, npr/toon-shader.ts, mapcity/skyline*.ts. P3a zmienia z tego tylko toon-city.ts, w kroku 7, po scaleniu P1.
- P1b: światło, mgła, paleta. Nie zmieniaj barw tynku ani świateł okien; nowe akcenty to najwyżej 2% ściany.
- Przed krokiem 7 i przed oddaniem scal origin/main.
- Pliki do 500 linii, funkcje do 120 (tools/code-health); tekst dla gracza nie powstaje.

## Raport
Do 2500 znaków: commity, liczby z warunków obok limitów, ścieżki zrzutów, lista mutacji z wynikiem, dachy dostępne dla gracza, czego nie sprawdzono. Włączenie w grze następuje w osobnym commicie, po niezależnej ocenie i decyzji orkiestratora.
