# Brama Krakowska: złota rysa i mur ze światła, wersja 5 (ADR-0143 P3c)
u = metry wzdłuż ściany, y = wysokość świata (bruk ok. y 1). Plansze: gałąź prób `proby/generator-22-12` (kopia robocza), pliki `brama/v5/`.

**Uwaga, 24.12:** po zdjęciach użytkownika współrzędne rysy, plomb i świateł poniżej są nieaktualne. Obowiązuje „Poprawka ze zdjęć” na końcu, a bryła bramy idzie pierwsza (G-2084).

**Powód:** Cech murarzy skleił złotem to, co stoi, a muzeum co noc rysuje światłem dawny mur miejski, po którym został tylko odcinek ukryty przy ścianie kamienicy.

## Decyzja użytkownika: kolor (`wybor.png`)
| ΔE2000, 5 m nad dachem | do złota | do nieba, deszcz / sucho |
|---|---|---|
| koral #f29a80 | 41 | 22 / 15 |
| srebro #8fa6d8 | 50 | 17 / 11 |

**Wybór użytkownika, 24.12: koral #f29a80** („Belki koralowe”). Mocniej odcina się od nieba, jest z planszy B. Srebro odpada.

**Wysokość: y 29,5** (28,5 m nad brukiem), jak na planszy B. Kurator zgadza się pod warunkiem testu 6. Zmiana kontrastu hełmu bez różowego LED, deszcz / sucho: (467,5; −30) −11% / −8%, (468; −37,5) −7% / −5%, (474; −65) −2% / −2%. Latarnia hełmu zostaje praktycznie wolna.

## Wariacja
- **Rysa:** wieża (473,6; 16,5; −92,8)–(473,9; 11; −93,3), przedbramie (464,7; 9,6; −97,3)–(464; 4,5; −95,8), od Bramowej (482,3; 16,4; −87,7)–(482,3; 5,6; −87,8). Złoto matowe od 2,5 do ok. 25 cm. Zaprawa jasna, 0–7 cm, każdy bok osobno. Bieg: 3–7 warstw po spoinach, ukos przez 2–4 pęknięte cegły. Jedna odnoga na licu.
- **9 plomb** 50 × 17 cm (2, 3, 4). **Tarcza zegara** jasna, Ø 1,24 m, z obu stron.

## Zdejmowalne
- **Na w66286400:** listwa 8 laserów, y 9,9, 0,45 m od tylnej ściany, (472,4; −73,4)…(475,6; −82,6). 8 równoległych snopów: rdzeń σ 0,23 m (sucho 0,19), zanik 10 m, wspólny szczyt y 29,5. Między nimi 7 niskich do y 25. Folia 11,1 × 2,6 m, y 5,1–7,7, z przerwą przy latarni (475,5; −82,7) i przy okrągłym szyldzie.
- **Na placu:** wizjer (451; −92,5), góra 2,15 m, szyba z 8 prostymi blankami. Maszty 7,7 m (449,4; −92), (451,8; −103,3). Szafka 0,75 m (451,8; −101,6). Pomost 2 × 1,1 × 4 m (466,8; −102). Spoiny 5 cm, płaskie, od Bramowej (486,6; −87,8) przez przejazd do (447,8; −103,4).
- **3 girlandy**, lampion 25 cm, co trzeci zgaszony. Przed snopami sam kabel.

## Pogoda i jasność (luminancja)
- Moc nocą: deszcz 1, mgła 0,9, smog 0,7, sucho 0,67, w dzień 0. Odcień ten sam. Bliżej niż 38 m słabnie do 0,42 (Bramowa: dwa słabe pasy nad szyldem). Wzrok wzdłuż muru: × (sin kąta/0,7)³.
- Rysa 0,38, mur (mediana) 0,08, na sucho 0,045. Mgła: rysa 0,15, mur 0,045, 8 osobnych pasów.
- Cień: deszcz 55%, sucho 59%, mgła 48%. Fioletowa mgła to propozycja, dziś jest szara.

## Budowa
- **T-034 w tym samym PR.** Znikają: różowe linie, LED hełmu, ekran z kablami, holo-zegar, transformator `rd-bk-neon-box` (`NEON_BOX`). Wraca okno wieży (u 5,57; y 12,7). Karta `brama-krakowska.md`: linie 8, 11, 12, 14, 15, 24, 26, 43, 44, 48, 49, 54, 76, 88, w inwentarzu (29–40) nowe obiekty. Linia 24: „fragment murów na północ od bramy (w609951474), w grze niewidoczny”.
- Z transformatorem zmienić: `core/src/world/room-detail.ts`, w `sim/test/`: `brama-scene.test.ts` (109), `scene-models-parts.test.ts` (54), `scene-models-paving.test.ts` (55), `tools/blender/rooms/brama_krakowska.py`, `app/public/city/room-detail-brama-props.glb`. Z ekranem: `engine/test/landmarks.test.ts` (95–102, 123, 187–207, 230–253).
- **Cztery reflektory** (461; −97), (468; −101), (478; −79), (484; −85) zostają, ściemnione do 1/3 tylko przy tej bramie.
- **Moduły:** rysa, plomby, tarcza: `mapcity/landmarks/`. Snopy, listwa, folia: nowy `mapcity/brama-light-wall.ts`, dane w `sim/src/content/`. Snop: pas zwrócony do kamery, profil w shaderze. Kolizje mebli w `sim`.
- **Światła, 3 na widok,** #ffb878: (463; 7; −97,2), (472,5; 13,8; −93,9), (483,7; 12,4; −87,3), (483,7; 7,4; −87,4).
- **Koszt:** 4,7 tys. trójkątów, z tego rysa 3,1 tys. (nakładka z teksturą: prawie zero).

## Testy przyjęcia
1. Obrys, wysokości, hełm, wnęka, przejazd 3,6 × 4,2 m bez zmian.
2. **Przed rysą, plombami i kablem:** zdjęcia elewacji z obu stron (tablice).
3. Rysa min. 0,15 m od wnęki, płycin, okien i łuku (jest 0,21), plomby 0,3.
4. Snopy do 0,65 m od w609951474, min. 0,4 m od w66286401 i w617597407, w dzień 0.
5. Deszcz i sucho: mediana muru do 1/4 rysy, ΔE do złota min. 30, na sucho koral do nieba min. 15, cień 55–65%.
6. Kadry nocne z Szambelańskiej (467,5; −30), (468; −37,5) i (474; −65), deszcz i sucho, bez LED: krawędź hełmu i ośmioboku czytelna, spadek kontrastu lokalnego wobec kadru bez snopów najwyżej 20% w deszczu i 10% na sucho. Kadr z placu (440; −96): między snopami a ośmiobokiem widać niebo, snopy słabną powyżej kopuły. Jeśli nie, snopy niższe albo słabsze.
7. Przejście 7,5 m; pomost min. 1,25 m od w1269048528, 0,5 m od reflektora (468; −101) i poza jego snopem; maszt 1,6 m od w1054482138; kolizje.
8. Żaden kabel nad Królewską. Niezależna osoba mówi „naprawione pęknięcie” i „światło”.

## Wpis do `docs/topografia.md` (wolny numer dziś T-445)
| T-NNN | Stare Miasto, Brama Krakowska r7224409 (472,6; −91,2), wieża w617597407, ośmiobok w617878341; mur w609951474; Plac Łokietka | Wariacja: pęknięcie sklejone złotem od 2,5 do ok. 25 cm z obu stron, 9 szklanych plomb, jasna tarcza zegara z obu stron. Zdejmowalne na kamienicy w66286400: 8 snopów światła wzdłuż linii muru (od y 9,9 do y 29,5, tylko nocą) i folia z rysunkiem muru; wysokość muru z folii i snopów umowna. Zdejmowalne na placu: 2 maszty, 2 girlandy (jedna do w66286400), wizjer, szafka, pomost. Kabel czujników po licu przedbramia, płaskie spoiny w bruku od Bramowej przez przejazd do placu. Nad Bramową: 1 girlanda między w66286393 a w232362893. Reflektory iluminacji ściemnione do 1/3. Znikają: różowe linie, LED hełmu, ekran z kablami, holo-zegar, transformator neonu; wraca trzecie okno wieży (T-033). Prawdziwego muru nie widać: `BARRIER_CUTS` wycina go przy ścianie w66286400 (T-251) | brama bez pęknięcia i bez warstwy 2077; fragment muru `barrier=city_wall`, 12,1 m, bez wysokości w OSM | zabytek (warstwa 2077), meble | celowe (ADR-0143, wybór użytkownika 23.12, #PR). Warunki: obrys, wysokości, hełm, wnęka i przejazd 3,6 × 4,2 m bez zmian; pęknięcie min. 0,15 m od wnęki, płycin, okien i łuku; snopy do 0,65 m od linii muru, w dzień zgaszone; hełm czytelny nocą z Szambelańskiej (467,5; −30), (468; −37,5), (474; −65) i z Placu Łokietka, inaczej snopy niższe albo słabsze; żaden kabel nad Królewską; bez reklam. Do sprawdzenia przed budową pęknięcia, plomb i kabla: tablice na elewacjach, na zdjęciach z obu stron (w OSM brak tablicy na samej bramie) |

Do statusu T-034 dopisz: „Od #PR zastąpione przez T-NNN: zostają maszt iglicy, skaner Hebi i ciepłe linie od Bramowej.”

## Poprawki z oceny obrazu (24.12), obowiązują przy budowie
- Złoto z odcinka o grubości do 16,5 cm i schodków biegu ma miejscami ok. 25 cm (zmierzone 20–24,5). Przyjęta jest miara z planszy.
- Snopy gasną w górze prawie do zera, bez zaokrąglonego końca: na planszy wyglądają trochę jak rury organów. Zęby muru mają się czytać bez podpisu.
- Od Bramowej widać dwa do trzech pasów z przerwami, nad szyldem.
- Folii na tylnej ścianie kamienicy nie ma na żadnej planszy: pokazać ją przed budową.
- Rysa jako nakładka z teksturą zamiast 3,1 tys. trójkątów; bez nowych wywołań rysowania, bo telefon ogranicza procesor (ADR-0079).
- Mgła w grze zostaje szara; fioletowa z planszy to osobna propozycja.

## Nie sprawdzono
Gra na żywo, telefon, czas klatki, elewacje, próba „co widzisz”.

## Poprawka ze zdjęć (24.12)
**Kolejność:** najpierw bryła bramy (tabela wysokości i osi w `brama-krakowska-odczyt.md`), potem rysa. Przebieg z v5 na prawdziwej elewacji przecina od zachodu otwór w ramce i pierścień łuku, a od Bramowej okno dolne, daszek i okno z łukiem. Nowych przebiegów nie przenosić na dzisiejszą, niższą bryłę.

### Nowe przebiegi (u albo v; h od bruku)
- **Przedbramie, pole południowe:** (2,11; 10,85) (2,32; 9,6) (2,62; 8,6) (2,22; 7,7) (1,72; 6,9) (1,92; 5,9) (1,57; 5,0) (1,17; 4,1) (0,82; 3,3). Odnoga (1,87; 7,15) → (0,87; 7,6). Zaczyna się w przerwie blanków, kończy przed przyporą. Świat: (464,6; 11,6; −97,0)–(465,2; 4,05; −98,2).
- **Wieża od zachodu, między oknami:** (3,87; 20,2) (4,42; 18,6) (3,97; 17,0) (4,67; 15,2) (4,17; 13,9) (4,37; 13,0). Świat: (473,0; 20,95; −91,2)–(472,8; 13,75; −90,7).
- **Od Bramowej, na północ od okien:** (6,55; 17,2) (6,3; 15,7) (6,55; 14,2) (6,25; 12,6) (6,8; 11,2) (6,7; 10,5) (7,35; 9,3) (6,95; 8,0) (7,65; 6,9) (7,4; 6,0) (8,15; 5,0) (8,6; 4,1). Odnoga (7,1; 8,35) → (8,5; 9,1). Świat: (481,5; 18,25; −85,9)–(480,7; 5,15; −84,0).
- **Plomby 9:** zachód (2,45; 9,2) (1,77; 6,55) (1,37; 4,55); wieża (4,37; 18,45) (4,52; 15,6); Bramowa (6,53; 14,0) (6,55; 11,7) (7,1; 8,6) (8,0; 5,25).

**Odstępy policzone (z grubością rysy 24–26 cm):** otwór w ramce 0,28; łuk 0,41; wieżyczka środkowa 0,67; obraz 1,25; ganek 0,43; od Bramowej małe okno 0,35, otwory 0,42, daszek 0,48, okno dolne 0,73, łuk 0,81. Plomby min. 0,38. Rysa nie dotyka obrazu ani wieżyczki nad nim, więc nie wygląda na uszkodzenie obrazu.
**Szachownica:** złoto na jasnym kamieniu ma mały kontrast. Potrzebny ciemny brzeg 2–3 cm i bieg po granicach pól.

### Kolizje i przejście 7,5 m
- Obrys przypór przy bruku pokrywa się z obrysem r7224409 (do 10 cm), więc dzisiejsze kolizje na poziomie gracza wystarczą. Wieżyczki zaczynają się na h 7,1 i wystają do 0,75 m: bez wpływu na przejście. Przejście 7,5 m bez zmian (z obrysu, nie z gry).
- Po przesunięciu przejazdu na prawdziwą oś, z (458,6; −98,2) do (487,4; −84,4), **kontener** (463,65; −97,55) stoi w świetle łuku, a **reflektor** (461; −97) na jego osi, 3,3 m przed nim. Kontener i skrytkę Tetsu proponuję za przyporę południową, od strony deptaka, reflektor obok osi. To zmienia scenę: decyzja użytkownika.

### Co zmienić w planie
- „Wysokość y 29,5”: to szczyt za niskiego hełmu z gry. Po poprawie hełm kończy się na y ok. 41, a snopy sięgną gzymsu ośmioboku (y 30,7). Zostawić 29,5 (kurator: tak, wieża wyraźnie góruje) czy podnieść: **ponowne pytanie do użytkownika**.
- „Wariacja”: współrzędne jak wyżej; tarcza zegara Ø 1,65 zamiast 1,24.
- „Budowa”: „wraca okno (u 5,57; y 12,7)” → okna z tabeli. Szyld muzeum schodzi z bramy: `landmarks.test.ts` (95–109, liczba napisów 8 → 0), test zendrówek i płycin (111–130), sklepienie 4,2 m (74–82), wysokość 10 m.
- Światła: (463,3; 7,7; −97,9), (471,5; 18; −91,5), (482,9; 14; −85,4), (482,5; 8; −84,5).
- „Koszt”: rysa 30 m zamiast 23 m. Jako bryła ok. 4,2 tys. trójkątów, jako nakładka prawie zero. Poprawki bryły +1,3 tys.
- **Test 1:** „obrys bez zmian; wysokości, oś i przejazdy jak w `brama-krakowska-odczyt.md`”. **Test 2:** spełniony, na obu licach tablic nie ma. **Test 3:** dodać wieżyczki, obraz, daszki, gzyms ganku; rysa min. 0,15, plomby 0,3. **Test 6:** nowe kadry po zmianie wysokości. **Test 7:** dodać wolny przejazd na nowej osi.

### Topografia i skan
Wiersz Bramy z 24.12 (G-2084) w `docs/topografia.md`. W wierszu wariacji: „obrys, wysokości… bez zmian” → „wg T-NNN”; „tablice do sprawdzenia” → „brak tablic na licach, zdjęcia 24.12”.
**Kontrola skanu:** `landmark-height`, zabytek o szczycie różnym od NMPT o ponad 15%. Baza: Brama −27%, reszta do policzenia.

### Pytania, na które odpowie tylko zdjęcie
1. Ościeża łuku od Bramowej z bliska: czy są tam tablice i czy łuk ma uskok w głębi?
2. Ganki z poziomu pierwszej podłogi: którędy się na nie wchodzi i jak szeroka jest kładka?
3. Brama z boku, z Jezuickiej albo z Szambelańskiej: jak wygląda południowa ściana wieży i bok hełmu?
