# Miasto i grunt: przegląd otwartych ADR-ów (22.12)

Stan kodu: main 1429e6f0. Rejestry: worktree rejestr-1374. Tylko odczyt (grep, git log); testów, buildów ani gry nie uruchamiałem. Historia gita jest płytka (od 15.11), więc starsze etapy potwierdza kod, a nie commit. Wartości z dopiskiem „propozycja” są moje i czekają na zatwierdzenie albo pomiar.

## Skrót
- Zamknąć: 0093, 0058, 0063, 0064 (z wydzieleniem dwóch małych zadań), 0078 i 0080 (reszta do 0104).
- Budować po uzupełnieniu: 0068 Z3 (najpierw), 0111 3b (podzielone na trzy), 0104, 0087 etap 3, 0062 Trybunał, 0094 4b.
- Zmienić założenia: 0084 (bez SSR, jedna mokrość dla obrazu i jazdy).
- Wstrzymane: 0114, w tym czasie tylko kroki narzędziowe.

## ADR-0068 Zespół zamkowy
- Zrobione: Z1, Z2 (przepis ZAMEK w `landmarks/recipes.ts`). Z0 prawie: G-205 i G-206 otwarte (glitches.md:392, 402).
- Zostało: Z3 Donżon w450180469 i Kaplica w66258167 (brak w `LANDMARK_RECIPES`), zmiana napisu „MUZEUM” na Kagami Biotech; Z4 balustrady, kandelabry, Lew, obelisk, armaty, studnia; Z5 wiadukt T-023 i mury T-178; Z6 drzewa skarp G-207 i warstwa 2077.
- Dlaczego pierwszy: finał aktu III (`packages/sim/src/content/castle-act3.ts`, `CHAPEL_DOOR` (929,5; 215,5)) dzieje się przed drzwiami Kaplicy, która jest dziś zwykłą bryłą z generatora.
- Dane: Kaplica okap y ok. 7, kalenica y 15,3 (T-114); Donżon 16,9 m (T-119). Brak: wymiary otworów i portalu, licencja zdjęć, położenie obelisku.
- Kontroli `plan-prop-off-target`, na której stoi test G-206, nie ma w `tools` (grep pusty). Trzeba ją napisać albo zmienić test na „reflektor po tej samej stronie ściany co punkt planu”.
- Test Z3 (propozycja): portal Kaplicy do 0,5 m od `CHAPEL_DOOR`; Seki dochodzi do drzwi z dziedzińca; okap i kalenica do 0,5 m od NMPT; `landmark-vs-lod1` bez nowych miejsc; kadr dziedzińca w dzień i w nocy obejrzany przez kuratora.
- Test Z6: G-207, co najmniej 1 drzewo na 150 m² zbocza, 0 na schodach i ścieżkach. Źródło: chmura drzew GUGiK (decyzja 18.12), zamiast losowego zasiewu z ortofoto.
- Pomysł: Kaplica Trójcy łączy w prawdziwym mieście gotycką bryłę z malowidłami bizantyjsko-ruskimi. W finale okna Kaplicy mogą świecić obrazami z odzyskanych wspomnień Seki. To światło w istniejących otworach, bez wnętrza.

## ADR-0111 Plac Centrum Kultury
- Zrobione: 1 (#1192), 2a (#1250), 2b1 (#1261), 2b2 (#1310), 3a (#1954), poprawki #1965, #1971.
- Zostało (3b): dźwięk scen (w `packages/app/public/audio` brak grajka, oklasków, projektora, puszek), obraz filmu, detal z Blendera (brak `tools/blender/rooms/centrum_kultury.py`), animacje zamiast póz (`activity-poses.ts`, G-1062), leżak w FPP, drobiazgi 2b2, holo-wystawa po G-079, G-1067.
- Etap jest za duży na jeden PR. Podział: 3b dźwięk, film i drobiazgi siedzenia; 3c detal i linka sztukmistrza; 3d animacje i FPP. Holo-wystawę wydzielić do G-079.
- Propozycje liczb: 6 klipów (skrzypce, bęben, oklaski, projektor, puszka, gwar), CC0 albo CC-BY 4.0 z wpisem w plikach licencji, mono, 20–40 s w pętli, słyszalne do 25 m; detal do 25 tys. trójkątów na high i 8 tys. na low, najwyżej 2 nowe wywołania rysowania. Plac nie ma własnej sceny w `tools/perf-budgets.json` (grep pusty), więc 3c zaczyna się od sceny `ck-plac-tpp` i pomiaru stanu przed zmianą.
- Kolizja z planem H1: siedzenie i stan `ck-stage` muszą wejść do `SESSION_PARTS`.
- Pomysł: kino pokazuje kronikę gracza, 4–6 plansz z ostatnich głośnych czynów i odzyskanych wspomnień, z domyślnym programem na nową grę. Dane z istniejących flag, bez zmiany zapisu (do potwierdzenia w kodzie).

## ADR-0104 Grunt z grafu ulic (razem z 0078 i 0080)
- Zrobione: E1–E4 dla siedmiu dzielnic (`tools/osm-import/src/streets/graph-bands.ts:35`).
- Zostało: Stare Miasto, E5 (wypełnienia z ortofoto tylko we wnętrzach kwartałów), E6 (usunięcie `kerb-fill.ts` 479 linii, `lane-fit.ts` 177, `kerb-widen.ts` 117, `bridge-fill.ts` 115 i ich kontroli).
- Próba Starego Miasta z 28.11 (gałąź `feat/grunt-z-grafu-ulic-e4-sm`, `docs/plany/grunt-z-grafu-e4-sm.md`): skan 4445 → 4326, `kerb-fill-wide-estimated` 22 → 0; wzrosty: `sidewalk-under-carriageway` 22 → 28, `bus-stop-on-fill` 1 → 4, `lawn-strip-on-paving` 27 → 30, `footway-on-carriageway` 80 → 82. 30 czerwonych testów, z tego 24 to syntetyczne testy starych etapów.
- Cztery prawdziwe skutki do usunięcia: woda na zebrze (632,63; 149,33); auta przy parapecie Królewskiej 2 zamiast co najmniej 8 (G-977); trasa placu 0,04 m od bariery przy progu 0,6 m (G-613); łańcuch przy Wyszyńskiego na 71% długości zamiast 0%.
- Próba ma 3,5 tygodnia i trzeba ją powtórzyć na obecnym main.
- Nieaktualne: test „spadek o 80%”. Stare Miasto ma dziś 653 miejsca z 9367, najmniej ze wszystkich, i 2 `kerb-jag`. Zysk z przełączenia to możliwość usunięcia starego kodu.
- Nowy test (propozycja): żaden rodzaj skanu nie rośnie w Starym Mieście, `kerb-fill-wide-estimated` 0, cztery skutki wyżej naprawione, trójkąty gruntu najwyżej +5% w dzielnicy. Uproszczenie obrysów chodników 10 cm (pomiar: −37% trójkątów) wejść ma w E6.
- ADR odsyła do `sidewalk-rules.ts`, którego nie ma. Propozycja: nawierzchnia chodnika w murach z tagu `surface`, bez tagu bruk przy brukowanej jezdni i płyty przy asfaltowej; kurator sprawdza na ortofoto.
- E5: brak definicji wnętrza kwartału. Propozycja: ścianka grafu ulic po odjęciu pasów i budynków; wypełnienie od 4 m², co najmniej 0,3 m od pasa.

### ADR-0078 Clipper2
Etapy 1–3 w kodzie. `clipRingToRect` dalej używany (`ground.ts:73, 477`, `kerb-widen.ts:112`), więc etap 4 jest niezrobiony. Etapy 5–6 pokrywają się z 0104 E5/E6. Przenieść etap 4 do E6 i zamknąć.

### ADR-0080 Przekrój ulicy
PR 3–6 i 10 w kodzie (`street-half.ts`, `street-section.ts`, `walk.ts`, `ortho-widths.generated.ts`). PR 7 przejął 0104. PR 8 do 0104 E6. PR 9: z sześciu starych kontroli tylko `deck-abutment-step` ma plik bazy (6 miejsc), `walk-blocked` ma 3; narzędzie porównania jest gotowe (`walk-coverage.ts`). To osobny mały PR. `ledgesOf` w AI (`nav-raster.ts:179`) działa osobno od `walkStep`; zostawić, chyba że pojawi się różnica w grze.

## ADR-0087 Place budowy
- Zrobione: etapy 1 (#634) i 2 (#649), później pachołki, hologramy, płot. Wersja low częściowo: bez taśmy, siatki i dronów (`site-fence.ts:19`, `site-scaffold.ts:12`, `site-drones.ts:10`).
- Zostało: etap 3, drukarka 3D i koparka (grep w kodzie pusty).
- Sprzeczność: drukarka ma stać nad wykopem, a wykop ma tylko w770678456 (Plac Koziołka). Pozostałe cztery place mają `dig: null`. Żuraw mają trzy: w1236055101, w1283047037, w770678456.
- Budżet: `zielona-budowa-tpp` 179/87 przy limicie 184/90, więc zostaje 5 wywołań i 3 siatki.
- Pomysł: drukarka naprawdę buduje. Wysokość ściany wynika z dnia świata i ziarna placu, bez zapisu. Gracz wraca po kilku dniach i widzi wyższe ściany. Tablica „termin w weryfikacji” może wtedy pokazywać opóźnienie.
- Propozycje: +0,4 m na dobę gry, do 6 m, potem stan „odbiór” z hologramem gotowego domu; drukarka na wolnym prostokącie co najmniej 12 × 8 m, 1,5 m od płotu; bryła kolizji stała, niezależna od dnia; przebudowa siatki przy wejściu do kafla; na low nieruchome ramię.
- Test: ten sam dzień i ziarno dają tę samą siatkę; dzień 1 i 10 różnią się wysokością o 3,6 m; bryły nie zależą od dnia; budżet sceny bez podnoszenia.
- Złoty hash: nowe bryły drukarki i koparki mogą go zmienić. Zgoda przed budową.

## ADR-0084 Mokre ulice
- Zrobione: etap 1 (#591), mokrość z pogody (#1204), trzy strefy i schnięcie 1,5 h (`toon-shader.ts:363–440`, `core/src/world/weather.ts`).
- Zostało: 2 (paralaksa sondy, Fresnel), 3 (kręgi, rozbryzg pod stopą), 4 (SSR na high).
- Nieaktualne: schnięcie z etapu 3 częściowo już działa. SSR nie ma budżetu ms i na docelowym telefonie jest kosztowny. Skreślić.
- Nie ma czym złapać błędu etapu 2: migawka NPR nie widzi kałuż (G-1128). Najpierw kadr (795; 339) nocą w deszczu.
- Propozycja etapu 2: bryła odbicia z czterech promieni do elewacji, 6–40 m, wysokość 20 m, liczona przy odświeżeniu sondy; Schlick F0 0,02, udział odbicia do 0,6; najwyżej 0,5 ms na docelowym telefonie (do pomiaru). Test: odbicie latarni o znanym położeniu do 5° od kierunku lustrzanego.
- Etap 3: rozbryzg tylko przy stojącej wodzie i ruchu powyżej 2 m/s, na medium/high, z puli bez nowych alokacji.
- Sprzężenie z jazdą: decyzja 22.12 do G-1939 to 10–20% mniej przyczepności, tylko auto Seki. Użyć tej samej `wetness`: `grip = 1 − 0,15 × wetness` jako punkt startu do pomiaru. Złoty hash wymaga osobnej zgody.
- Pomysł: pamięć w kałuży. W kilku stałych miejscach (np. Plac po Farze) odbicie pokazuje na 2–3 s miasto sprzed 2077, np. nieistniejącą farę. Jeden obraz na miejsce, wyzwalany podejściem, wyłączany przy ograniczonych błyskach. To kosztuje mniej niż SSR i wiąże się z motywem pamięci Seki. Decyzja użytkownika, bo wchodzi w fabułę.

## ADR-0062 Zabytki z przepisów
- Zrobione: Brama Krakowska, Grodzka, Nowy Ratusz, Zamek, Archikatedra, Wieża Trynitarska.
- Zostało: 4 Trybunał Koronny, 6 Dominikanie i Bernardyni, 7 przepisy ogólne i kontrola „zabytek bez przepisu”. Etap 5 przejął 0068 Z3.
- Braki: źródło układu okien i portali z czystą licencją; wysokości do odczytania z NMPT/LOD2; lista zabytków (`listed-buildings.ts` ma jeden wpis).
- Propozycja: Trybunał osobno, bo stoi w środku Rynku i kryje wejście do Trasy Podziemnej. Dominikanie razem z G-079 (wirydarz). Etap 7 tylko dla zabytków do 60 m od tras zadań. Bernardyni po wznowieniu Lublina (gałąź `lublin-wschod` obejmuje Bernardyńską).
- Test: wysokości do 0,5 m od NMPT, liczba osi okien zgodna ze źródłem, `landmark-vs-lod1` bez nowych miejsc, wejście Trasy Podziemnej dostępne.

## ADR-0094 Meble miejskie
- Zrobione: 1 (#824), 2 (#825), 3 (#826), 4a (#828), 5 (#1984).
- Zostało: 4b Sztukmistrz na linie nad Grodzką (G-166; `props-art.ts:47` pomija `rope`).
- Dane są: (617,1; 25,8), ok. 7 m, kamienice w66293391/w66293395 i r3119721 (T-096). Brak punktów mocowania liny, sylwetki i praw do wyglądu rzeźby.
- Propozycja: własna sylwetka linoskoczka, bez kopiowania rzeźby Kędziory; lina 8 mm z ugięciem 0,3 m; ten sam model na lince placu CK. W 2077 figura jest automatem: przechodzi linę przez ok. 60 s, w deszczu (`wetness` od 0,6) stoi z parasolem. Bez kolizji.
- Test: dół figury co najmniej 5,5 m nad jezdnią, końce liny do 0,1 m od ścian, 0 nowych brył w sim, hash bez zmian.

## ADR-0114 Cały Lublin
- Zrobione: E0–E2, E3a (#1745), E4, E5 Dolina (#1771), Podwale (#1809), Niecała (#1843), Chopina.
- Rozrost wstrzymany przez użytkownika 20.12 (decyzje.md:462–469). Bez odwołania tej decyzji nikt nie importuje komórek.
- Zostało: E3b/E3c od ok. 10 km²; „Następne kroki” 1–4; baza skanu na kafel; szwy; karty dzielnic; dalekie LOD.
- W czasie wstrzymania mają sens tylko kroki 1 (globalne numery `rank` i ruchu przepisują wszystkie kafle) i 2 (dzielnica bez karty wymaga wpisów w 11–13 plikach). Test: import jednej komórki próbnej zmienia tylko jej kafle i sąsiadów; nowa dzielnica to wpis w `config.ts` i jeden w sim.
- Warunek wznowienia (propozycja): 0104 E6 w main, kroki 1–2 w main, G-1752 naprawione (powrót patrolu do 300 s; próba dała 389 s), zero nowych rodzajów skanu.
- Kierunek: cztery surowe dzielnice nie mają mieszkańców ani zadań (karta Chopiny: „Dzielnica tła”). Zamiast kolejnych km² jedna scena i jedno zlecenie na każdą. Gęsta mała mapa odróżnia grę lepiej niż duża pusta.
- Status w nagłówku jest nieaktualny, a dziennik wykonania warto przenieść do archiwum.

## ADR-0064 Więcej danych z OSM
- Zrobione w kodzie: 1–5, 9, 11, 13 z OSM, 14, 15; częściowo 8 i 10 (cieki #1841).
- Niezrobione: 6 linie na przystankach (tylko słupek #1820), 7 tablice z `inscription`, 10 skarpy i nasypy, 12 NID. Kolorów dachów z ortofoto w kodzie nie znalazłem.
- To zbiór drobnych importów bez wspólnego końca. Zamknąć, wydzielić dwa zadania:
  1. Tablice pamięci do przeczytania: 31 inskrypcji z OSM (ODbL), oryginał i tłumaczenie en/pl, klawisz interakcji z 1,8 m, bez nagrody i znacznika. Test: każda inskrypcja otwiera się i ma oba języki. Rzadki przypadek, w którym gra niesie prawdziwą treść miasta; treść przegląda kurator.
  2. Tablice odjazdów: linie z OSM, godziny z symulacji trolejbusów zamiast rozkładu.
- 12 do 0062 etap 7. Reszta 10 do backlogu przy dowodzie widocznej wady.

## ADR-0093 Alchemia w OSM
O1–O5 i świetlik w main (#784, #786, #787, #790, #805, #1214). O6 (parking jako pierścień wokół szybu) nie ma liczb ani pozycji w backlogu, a P−1 i P−2 działają; przebudowa ruszyłaby węzły, identyfikatory i hash. Skreślić O6. Pomiar telefonu (ok. 136 tys. trójkątów we wnętrzu) do 0079.

## Pominięte
- 0058: etapy 1–4, 6–9 w main; etap 5 pokrywają `bracket-plan.ts`, `canyon-signs.ts` (atlas reklam) i obudowy szyldów #843 (`blade-housings.ts`). Pojazdy przejęły 0116/0131.
- 0063: etapy 1–4 i 6 w kodzie; zostaje jako obowiązująca zasada licencji. Pojazdy z Dysku w backlogu.

## Pytania o gust
1. Kino CK: kronika gracza czy stały krótki film?
2. Kałuże pokazujące dawny Lublin: tak czy nie?
3. Lublin: gęstość czterech surowych dzielnic przed dalszym rozrostem?
