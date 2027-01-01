# ADR-0062: Zabytki z własnej geometrii w wersji Lublin 2077

Status: Przyjęty (31.10, decyzja użytkownika). W main są przepisy Bramy Krakowskiej, Bramy Grodzkiej, Ratusza, Archikatedry, Wieży Trynitarskiej i Zamku. Bryła Bramy Krakowskiej jest do poprawy: 29,5 m zamiast 40,3 m i przejazd obok osi łuku (G-2084). Kaplica i Donżon idą przez [ADR-0068](0068-zespol-zamkowy.md); tu zostają Trybunał, wieża Bernardynów, przepisy ogólne i Dominikanie.

## Kontekst
Po G-049 (PR #65) zabytki mają prawdziwe bryły z części `building:part` z OSM: Brama Krakowska ma przybudówkę nad przejazdem, wieżę, ośmiobok i hełm, a położenie i wysokości zgadzają się z danymi. Renderer okleja je jednak tym samym zestawem ścian, okien i dachów co kamienice (ADR-0022, ADR-0051). Skutki:
- Brama Krakowska wygląda jak dom z wieżą: tynk z rzędami okien zamiast gotyckiej cegły, a hełm jest dachem czterospadowym, który zasłania ośmiobok (G-056, T-017);
- przy innych kościołach generowane wieże dublują wieże z OSM (G-057, T-018);
- gracz nie rozpoznaje z daleka miejsc, które w Lublinie służą za punkty orientacyjne.

Użytkownik zdecydował (31.10): wszystkie zabytki dostają realistyczną geometrię w stylu cyberpunk, zaczynając od Bramy Krakowskiej.

Gotowych modeli tych zabytków na licencji CC0 nie ma; modele ze Sketchfaba są zwykle na CC-BY, a ADR-0058 dopuszcza tylko CC0.

## Decyzja
- **Proceduralny zestaw zabytków w rendererze** (`packages/engine/src/renderer/mapcity/landmarks/`), za fasadą `BabylonRenderer`.
  - Elementy zestawu: cokół z kamienia, mur ceglany ze ślepymi blendami ostrołukowymi, tynk z pilastrami i gzymsami, ośmiobok, hełm z profilu obrotowego (cebula, dzwon, iglica z latarnią), blanki, łuk przejazdu z głębokością muru, tarcza zegara, okna i otwory dzwonnicy.
  - Każdy zabytek to przepis w tablicy danych: identyfikatory OSM obrysu i części, z których bierze kształt, oraz elementy na kolejnych wysokościach. Obrys, wysokości kondygnacji i położenie zawsze idą z danych OSM. Przepis dodaje detal, nie zmienia bryły. Od 22.12 wolno też „trochę wariacji przy zabytkach” (użytkownik): każdy ważny zabytek dostaje własny pomysł z powodem w świecie gry, a miejsce, obrys i główna bryła zostają (zasady: ADR-0143, „Warstwa 2077 na zabytkach”).
  - Budynki z przepisem nie przechodzą przez zwykły plan fasad, dachów, nadbudów i proceduralnych wież (ADR-0051), więc G-056 i G-057 przestają ich dotyczyć.
- **Wszystkie zabytki, w dwóch poziomach szczegółu:**
  - najbardziej rozpoznawalne (lista etapów niżej) dostają własny przepis z detalem konkretnego budynku;
  - pozostałe budynki z `isLandmark` (kościoły, cerkwie, synagogi, gmachy publiczne, kamienice z `historic`) dostają przepis ogólny według rodzaju i tagów OSM: materiał (`building:material`, cegła albo tynk), kształt dachu (`roof:shape`, co zamyka G-056 dla zabytków), wieże z części OSM, gzymsy i okna w stylu epoki zamiast okien kamienic. Rodzaje: kościół, cerkiew, gmach publiczny, kamienica zabytkowa, mur i baszta.
- **Symulacja bez zmian.** Kolizja, przejście bramy i pokoje zostają z danych (`sim`). Detal mieści się w bryle z dokładnością do grubości gzymsu. Złote hashe się nie zmieniają.
- **Bez nowych wywołań rysowania.** Geometria trafia do siatek komórek mapcity (bliskiej i dalekiej), jak fasady. Daleka wersja jest uproszczona: bryła, hełm i świecące elementy. Kolory z palety kitu (ADR-0022), cegła i tynk jako nowe próbki palety.
- **Warstwa Lublin 2077** na zabytku:
  - Zabytek zostaje czytelny jako zabytek. Warstwa cyberpunkowa jest dodatkiem: światło, ekrany i kable, a nie nadbudowa. Nadbudów z ADR-0051 na zabytkach dalej nie ma (G-050).
  - Strona od nowego miasta jest neonowa. Na Bramie Krakowskiej dawne neony gzymsów, zegar-hologram, LED na hełmie i ekran zastąpi „złota rysa z murem światła” (użytkownik, 23.12). Do budowy P3c-brama z [ADR-0143](0143-pelna-moc-kierunek-obrazu-miasta.md) stoją w grze; projekt: `docs/plany/brama-krakowska.md`.
  - Każdy zabytek ma warstwę 2077, ale jej natężenie zależy od otoczenia. Na Starym Mieście i przy Rynku warstwa jest stonowana, zgodnie z zasadą ADR-0058 „Rynek i Stare Miasto oszczędnie”: podświetlenie od dołu, pojedyncze hologramy i kamery, cienkie linie światła na gzymsach, bez dużych ekranów i wiązek kabli. Na Bramie Krakowskiej to wschodnia elewacja od Bramowej.
  - Przejazd pod bramą jest punktem kontrolnym gangu Hebi (ADR-0048, posterunek `hebi-bramowa`): skaner w łuku, migające paski na ościeżach. Same rekwizyty renderera, bez nowej logiki.
  - Napisy generyczne, bez prawdziwych marek. Teksty dla gracza idą przez katalogi i18n (ADR-0056).
- **Wierność.** Przepis każdego zabytku przechodzi przegląd kuratora topografii: proporcje, liczba kondygnacji, materiały i kształt hełmu sprawdzone z OSM i fotografiami. Odstępstwa celowe (warstwa 2077) trafiają do `docs/topografia.md` z powodem.
- **Etapy:** osobne PR-y, każdy z migawką NPR obejrzaną przed commitem i zrzutami przed i po. Lista jest w sekcji „Dane do budowy”.

## Dane do budowy (22.12)

### Stan na main
- **Przepisy:** Brama Krakowska, Brama Grodzka, Nowy Ratusz (#571), Archikatedra, Wieża Trynitarska i Zamek (`LANDMARK_RECIPES` w `packages/engine/src/renderer/mapcity/landmarks/recipes.ts`). Zestaw ma już front klasycystyczny (`classicist.ts`), pałacowy (`palace.ts`) i portyk (`portico.ts`).
- **Wieże z danych:** `BELL_TOWERS` w `bell-towers.ts` ma dwa kościoły (Świętego Ducha i cerkiew Przemienienia). Bernardynów w66330578 tam nie ma (G-214).
- **Trybunał w66264159:** wysokość poprawiona z LoD1 i LoD2 (#429). Fasada to siatka okien zwykłego gmachu, dach jest grafitowy zamiast zielonego (T-066, G-119).
- **Pozostałe:** `listed-buildings.ts` ma jeden wpis spoza OSM (Lublinianka).

### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| T1 | Trybunał: przepis z trzema kondygnacjami, portyk albo ryzalit z osią, zegar, beżowy tynk, zielony dach, neon Trasy bez zmian; przed budową szkic własnego pomysłu 2077 z powodem w świecie gry | M | zdjęcia czterech ścian | nowy `landmarks/trybunal.ts`, `recipes.ts` |
| B1 | Wieża Bernardynów: jeden wpis w `BELL_TOWERS`; mała sygnaturka jako drugi, mniejszy rodzaj wpisu | S | nic | `bell-towers.ts` |
| O1 | Skan „zabytek bez przepisu”: lista budynków z `isLandmark` bez przepisu, z bazą od dnia wdrożenia | S | nic | `tools/glitch-scan` |
| O2 | Przepis ogólny: kościół i cerkiew | M | O1 | nowy `landmarks/general.ts`, `match.ts` |
| O3 | Przepis ogólny: gmach publiczny i kamienica zabytkowa | M | O2 | jak wyżej |
| N1 (zrobione 1.01, #2246) | Rejestr zabytków NID: 143 domy z rejestru nie mają śladów zużycia (G-2253, #2212). Graffiti z nich zniknęło (użytkownik, 31.12: „Zdjąć z 99 i całkowicie przerysować”), nadbudowy 2077 zostają; zrobione w P3i z ADR-0143, razem z 11 domami wątpliwymi | S | 0143 P3i | `tools/osm-import/src/{register,props-decals}.ts`, `data/nid/register.json` |
| D1 | Dominikanie: Bazylika w66286338 i klasztor r2366732 z otwartym wirydarzem | L | G-079 (wirydarze), G-633 | `structures.ts`, `recipes.ts` |

Kolejność: po Kaplicy i Donżonie oraz gruncie Starego Miasta idzie T1. B1 i O1 są małe i mogą iść między nimi. D1 na końcu.

### Wartości
| Co | Wartość | Źródło |
|---|---|---|
| Trybunał: stopa, okap, kalenica | y −0,9; 15,5; 20,0 | dane gry |
| Trybunał: kalenica z lotu | y 20–21, linia od (573; −58) do (587; −63) | NMPT 1 m, pomiar 22.12 |
| Trybunał: okap z lotu | y 15,5–16,5 przy krawędzi dachu | NMPT 1 m, pomiar 22.12 |
| Trybunał: szczyty | dach dochodzi do krawędzi na obu krótkich bokach, więc dwuspadowy jak w OSM | NMPT 1 m, `roof:shape=gabled` |
| Trybunał: kolory | tynk beżowy, dach zielony z blachy | OSM `building:colour`, `roof:colour` |
| Bernardyni: wieża | środek (378,1; −247,7), pół boku 2,75 m, gzyms y 32,5, wierzchołek 39,2 | NMPT 0,5 m (T-120) |
| Bernardyni: sygnaturka | (375,4; −240,1), wierzchołek y 31,8 | NMPT 0,5 m |
| Bernardyni: kalenica nawy | y 24,5 w grze i w NMPT | dane gry; uwaga „30,1” w G-214 jest nieaktualna |
| Bazylika Dominikanów: kalenica nawy | y 29,6 w grze, ok. 29,2 w NMPT; sygnaturka (715,8; −61,3) do y 37,8 | pomiar 22.12 |
| Tolerancja wysokości | 0,5 m | przyjęte 22.12 z przeglądu, bez pomiaru |
| Zasięg przepisów ogólnych | budynki do 60 m od tras zadań | propozycja bez pomiaru: tyle widać z chodnika szerokiej ulicy |

### Test przyjęcia
- **T1:** okap i kalenica przepisu w 0,5 m od NMPT; liczba osi okien i kondygnacji na każdej z czterech ścian równa zapisanej ze zdjęcia; otwór drzwi Trasy Podziemnej (x 567,61, oś z −57) bez geometrii przepisu w świetle przejścia; test przejścia do Trasy zielony. Dziś pada, bo nie ma przepisu.
- **B1:** `church-fake-tower` bez zmian, wieża Bernardynów w 0,5 m od wartości z tabeli. Dziś pada, bo `BELL_TOWERS` nie ma w66330578.
- **O1:** skan zgłasza dokładnie budynki z `isLandmark` bez przepisu; po dodaniu przepisu liczba spada o jeden.
- **O2, O3:** baza O1 spada, a `landmark-vs-lod1` nie ma nowych miejsc (dziś jedno: klasztor Dominikanów, G-633).
- **D1:** dziedziniec dostępny pieszo z bramy w586408568, `walk-blocked` bez nowych miejsc.
- **Budżet:** `rynek-tpp` 335 wywołań i 131 siatek bez podnoszenia, zero nowych wywołań.

### Przypadki brzegowe
- Neon TRASA PODZIEMNA wisi nad drzwiami Trybunału: przepis zostawia mu ścianę i nie dokłada tam okna.
- Patrol Hebi okrąża Trybunał: portyk i schody nie wychodzą poza obrys więcej niż gzyms, bo symulacja zna tylko obrys.
- Telefon: bryła, dach, zegar i świecące linie.

### Zapis i złoty hash
Bez zmian: przepisy są w rendererze. Wyjątkiem jest D1, bo otwarcie wirydarza zmienia kolizję miasta. Złoty hash wolno wtedy zmienić bez pytania: ręcznie, po przyjęciu przez niezależnego weryfikatora, z przyczyną w commicie (użytkownik, 23.12). Z dziedzińców G-079 pierwszy jest dziedziniec Bramy Krakowskiej.

### Czego nie wiadomo
- Do sprawdzenia przy budowie O2 i O3: kolejność wobec ADR-0143 P3c, które też zmienia zabytki Starego Miasta.
- Rozkład okien, zegar i ryzality Trybunału. Zdjęcia tylko z czystą licencją (Wikimedia Commons), a bez nich potrzebne są zdjęcia użytkownika z czterech ścian (decyzja 22.12).
- Czy na dachu Trybunału jest wieżyczka: NMPT nie pokazuje niczego powyżej y 21,1. Cienki maszt mógł zniknąć w siatce 1 m, rozstrzygnie zdjęcie.

## Konsekwencje
- Kilka najważniejszych punktów orientacyjnych Lublina będzie rozpoznawalnych z daleka, a warstwa 2077 zostanie na nich bez przykrywania zabytku.
- Rośnie liczba trójkątów w komórkach z zabytkami. Pomiar `npr-perf` na scenach Krakowskiego i Rynku przy każdym etapie; budżety wywołań rysowania bez zmian.
- Migawka NPR (kadr przy Neon Koi) zmienia się tylko wtedy, gdy zabytek jest w kadrze, świadomie.
- Przepisy to dane, więc limit 120 linii na funkcję ich nie dotyczy (wyjątek dla tabel, ADR-0031). Kod zestawu podlega zwykłym limitom.
- Kolejne zabytki dochodzą jako przepisy bez zmian w kodzie zestawu, chyba że potrzebny jest nowy element.
