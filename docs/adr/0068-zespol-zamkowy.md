# ADR-0068: Zespół zamkowy wg przepisu (Zamek, Donżon, Kaplica, schody i plac)

Status: Przyjęty (1.11, prośba użytkownika). W main są Z0 bez drobnych mebli, Z1 i Z2 (Zamek) oraz szerokie schody. Zostają Kaplica, Donżon, meble placu, wiadukt i warstwa 2077.

## Kontekst
Zamek Lubelski to kanoniczne miejsce Lublina (prośba użytkownika 1.11). Audyt kuratora (`docs/plany/zamek-lubelski.md`, T-112…T-118, G-203…G-207) pokazał, że położenie, obrysy i teren zgadzają się z OSM i NMT, ale wygląd nie:
- Zamek z Placu Zamkowego wygląda jak gmach biurowy: okleina kamienicy z siatką okien, bez ryzalitu bramnego, wieżyczek, blanków, portalu i rozet, w szarym tynku zamiast kremowego (T-112);
- schody na wzgórze mają 3 m zamiast ok. 10 m (G-203), Kaplica ma wysokość domyślną, a Donżon za wysoką koronę (G-204);
- kandelabry, reflektory i zieleń skarpy stoją nie tam, gdzie trzeba (G-205, G-206, G-207).

ADR-0062 ma etap 5 „Zamek z Donżonem i Kaplicą Trójcy”, ale schody, wiadukt i pomniki to konstrukcje i modele, nie budynki z przepisem. Ten ADR rozszerza etap 5 ADR-0062 o otoczenie i zapisuje decyzje użytkownika.

## Decyzja
- **Przepis zabytku (ADR-0062) dla Zamku, Donżonu i Kaplicy**, z bryłą i wysokościami z danych (po poprawkach Z0), z nowymi elementami zestawu: okno i portal ostrołukowy, rozeta, sterczyna, blanki trójkątne.
- **Pełny detal na dwóch fasadach:** zachodniej (od placu) i północnej (od al. Tysiąclecia i dworca); pozostałe elewacje uproszczone (decyzja użytkownika 1.11). Kremowy tynk jako nowa próbka palety.
- **Warstwa 2077:** Zamek jest siedzibą korporacji pod ochroną dronów (decyzja użytkownika 1.11). Od 22.12 obowiązują zasady z ADR-0143, „Warstwa 2077 na zabytkach”: jeden własny pomysł z powodem w świecie gry, a Kaplica jako miejsce kultu bez reklam i hologramów handlowych. Reszta punktu to materiał do szkicu w Z6. Od placu i Starego Miasta stonowanie (ciepłe podświetlenie, pojedyncze kamery, cienkie linie światła; ADR-0058 „Stare Miasto oszczędnie”), od dworca i alei neony; radar albo antena na Donżonie; drony patrolowe nad wzgórzem razem z etapem dronów (ADR-0058 etap 7). Nazwa korporacji generyczna, teksty przez i18n (ADR-0056). Nota (23.11.2026): od ADR-0095 korporacją Zamku jest Kagami Biotech (`m3-zrodlo.ink`), więc nazwa generyczna obowiązuje tylko w napisach budynku, a napis „MUZEUM” w przepisie `ZAMEK` zmienia się razem z Z3 (decyzja rekomendowana 23.11, pod nieobecność, `docs/backlog.md`).
- **Otoczenie:**
  - schody w pełnej szerokości z podestami i balustradą z balasów, kolizja zgodna z biegami;
  - jeden lew: „Symbol Lwowa” (1995) przy rogu placu i al. Tysiąclecia, w miejscu z OSM (decyzja użytkownika 1.11);
  - obelisk z planem dzielnicy żydowskiej (1986) przy schodach, położenie potwierdzone zdjęciem (decyzja użytkownika 1.11);
  - ścieżki pod wzgórzem przywrócone jako alejki (T-050; w 2077 remont skończony);
  - nadbudowy na łuku kamienic placu zostają (T-028), pchli targ zostaje na stałe (decyzje użytkownika 1.11);
  - podwójne kandelabry na murkach, reflektory na przedpolu bramy, drzewostan skarpy z reguły (G-205…G-207).
- **Wejścia pod akt III:** etap bryły przygotowuje od razu otwory wejść do Kaplicy i Donżonu (decyzja użytkownika 1.11), zgodne z ADR-0061 (wnętrza).
- **Budżet:** bez nowych wywołań rysowania; detal w siatkach komórek mapcity jak w ADR-0062, daleka wersja uproszczona; telefon (`low`) bez detalu fasad poza bryłą i świecącymi elementami.
- **Symulacja:** zmienia się tylko kolizja schodów (szerokość biegów) i, jeśli trzeba, wejścia; zmiana złotego hasha świadomie, w etapie, który ją wprowadza.
- **Kontrole skanu:** `landmark-default-height` (G-204), `steps-narrower-than-walls` (G-203), `plan-prop-off-target` (G-206), docelowo baza 0 dla zespołu zamkowego.
- **Wierność:** każdy etap przechodzi przegląd kuratora topografii z ortofoto i zdjęciami; odstępstwa celowe (warstwa 2077) w `docs/topografia.md`.

## Dane do budowy (22.12)

### Stan na main
- **Zamek (Z2):** przepis `ZAMEK` dla w48500136 w `packages/engine/src/renderer/mapcity/landmarks/recipes.ts`, zestaw ostrołuków w `castle-front.ts` i `castle.ts`. Napis bryły to jeszcze „MUZEUM” (`recipes.ts:364`).
- **Dane (Z0):** brama 3,8 × 5,8 m (G-078), schody 10 m (G-203, #194), wysokości Kaplicy i Donżonu z NMPT (G-204, #188, `tools/osm-import/src/corrections.ts:70` i `:78`), daszek studni (G-063).
- **Drzewa skarpy (G-207):** wpis mówi o 2 i 0 drzewach, a w danych main stoją 44 na stoku północnym (x 840..1010, z 255..300) i 57 na południowym (x 830..1010, z 140..200). Dołożyła je reguła koron z G-797, więc wpis jest prawie do zamknięcia.
- **Brak:** Kaplica i Donżon mają okleinę kamienicy, na schodach nie ma balustrad, wiadukt Zamkowej nie ma arkad.

### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| Z3a | Kaplica w66258167: nawa z cegły, szczyt zachodni, niższe prezbiterium wielokątne, przypory, portal | M | nic | nowy `landmarks/kaplica.ts`, `recipes.ts`, `recipe-types.ts`, `kit.ts`; część prezbiterium w `corrections.ts` |
| Z3b | Donżon w450180469: walec z cegły, strzelnice, blanki, nadbudówka i maszt; napis Zamku „Kagami Biotech” | M | Z3a (przypora i strzelnica w zestawie) | nowy `landmarks/donzon.ts`, `recipes.ts`, `i18n/{en,pl}` |
| Z4a | Balustrady biegów i podestów schodów głównych (x 785..801, z 236..250) | S | nic: podesty i stopnie tych samych schodów są w main od 31.12 (#2218, G-849) | `mapcity` (schody), bez zmiany kolizji biegu |
| Z4b | Reflektory po właściwej stronie muru (G-206), kandelabry na murkach (G-205), cztery armaty w punktach OSM (n13624909112…115), dziś pominięte w `props-kinds.ts:117` | M | Z4a | `docs/world/lublin-props.todo.json`, `props-gen.ts`, model armaty |
| Z5 | Arkady i balustrada wiaduktu w232362907 (T-023), mury rampy w154962966 (T-178) | M | nic | `mapcity` (mosty i mury) |
| Z6 | Warstwa 2077: najpierw szkic jednego własnego pomysłu na zamek (zasady ADR-0143), potem budowa; pomiar gęstości drzew i zamknięcie G-207 | M | Z3b | `landmarks/layer2077.ts`, `drones/` |

Kolejność z przeglądu: Z3a i Z3b idą pierwsze ze wszystkich prac w mieście. Obelisk z 1986 r. czeka na zdjęcie z położeniem i nie blokuje żadnego etapu.

### Wartości
| Co | Wartość | Źródło |
|---|---|---|
| Kaplica: stopa, okap, kalenica | y −7,6; 7,0; 15,3 | dane gry; NMPT 1 m nad środkiem daje y 16,0 |
| Kaplica: szczyt zachodni | y 16,9 | NMPT 0,5 m (T-119) |
| Prezbiterium: kalenica | y 11 | NMPT, wartość przybliżona |
| Ściana zachodnia | x 931,0; między przyporami z 214,0..218,4 (4,4 m) | obrys gry |
| Portal: oś, szerokość, wierzchołek łuku | z 215,5; 1,8 m; 3,2 m | propozycja bez pomiaru: mieści się między przyporami i pasuje do drzwi kaplicy tej skali |
| Donżon: stopa, korona, średnica | y −7,4; 16,9; 15,5 m | dane gry; NMPT nad środkiem y 16,7 |
| Donżon: taras i nadbudówka | y 16,4 i ok. 22 | T-114 |
| Strzelnice Donżonu | 0,25 × 1,2 m, trzy poziomy co 4 m, osiem osi | propozycja bez pomiaru: średniowieczna wieża ma mało małych otworów |
| Balustrada schodów | 1,0 m, balas co 0,25 m | propozycja bez pomiaru: wysokość bezpiecznej poręczy |
| Tolerancja wysokości | 0,5 m | przyjęte 22.12 z przeglądu, bez pomiaru |
| Gęstość drzew skarpy | 1 drzewo na 150 m² stoku | propozycja z notatki; brutto to 51 i 72 sztuki wobec 44 i 57 |

### Test przyjęcia
- **Z3a:** wysokości okapu, kalenicy i szczytu z siatki przepisu wobec tabeli, każda w 0,5 m; portal leży na ścianie x 931,0, a jego oś mija `CHAPEL_DOOR` (929,5; 215,5) w z najwyżej o 0,3 m. Drzwi zdarzenia stoją 1,5 m przed murem, więc test nie wymaga 0,5 m w linii prostej. Dziś pada, bo `LANDMARK_RECIPES` nie ma w66258167.
- **Z3b:** korona i nadbudówka w 0,5 m; sylwetka Donżonu wyższa od Kaplicy; Kaplica i Donżon mają przepis (test listy). Dziś pada.
- **Z4a:** każda krawędź biegu wyższa niż 0,5 m nad gruntem ma poręcz; `steps-narrower-than-walls` bez nowych miejsc.
- **Z4b:** nowy rodzaj skanu `plan-prop-off-target`: reflektor stoi po tej samej stronie ściany co jego punkt planu. Rejestr go opisuje (`docs/glitches.md:87`), a w `tools/glitch-scan` go nie ma. Próg 0 dla zespołu zamkowego.
- **Z5:** liczba przęseł i światło łuku ze zdjęcia, prześwit nad jezdnią nie mniejszy niż dziś.
- **Z6:** powierzchnia stoku bez murów, schodów i ścieżek policzona narzędziem, potem gęstość wobec tabeli.
- **Budżet każdego etapu renderera:** zero nowych wywołań rysowania, scena `podzamcze-tpp` zostaje w 224 wywołaniach i 96 siatkach. Kadru z bliska na wzgórze w `npr-perf` nie ma, więc Z3a dokłada zrzuty przed i po spod drzwi Kaplicy oraz z placu dla kuratora.

### Przypadki brzegowe
- Archiwistka stoi przy (927,6; 215,5): portal i przypory nie wchodzą na jej miejsce ani na dojście gracza w akcie III.
- Telefon (`low`): sama bryła, szczyt, blanki i światła, bez balasów i strzelnic.
- Daleka sylwetka (`skyline-landmarks.ts:41`) zgadza się z nową bryłą, bo Zamek widać z dworca.

### Zapis i złoty hash
Zapis bez zmian. Z3, Z5 i Z6 nie ruszają symulacji. Armaty z Z4b dają nowe bryły w mieście: hash podłogi testowej liczy mały świat poza miastem, więc nie powinien się zmienić. Gdy zmieni go przyjęte zachowanie, wolno go podnieść bez pytania: ręcznie, po przyjęciu przez weryfikatora, z przyczyną w commicie (użytkownik, 23.12).

### Czego nie wiadomo
- Położenie obelisku z 1986 r. i podział łuków wiaduktu: zdjęcie od użytkownika albo zdjęcie z czystą licencją.
- Dokładny kształt prezbiterium (liczba boków, wysokość okapu): pomiar NMPT 0,5 m przed Z3a.
- Czy okna Kaplicy mają świecić od wspomnień, które bohaterka odzyskała: pomysł, decyduje użytkownik. Z3a robi okna, które da się zapalić.

## Konsekwencje
- Zamek staje się rozpoznawalny z placu i z dworca; z dwiema pełnymi fasadami etap Z2 jest większy (koszt L+).
- Zestaw zabytków zyskuje elementy gotyckie przydatne dla innych kościołów (ADR-0062 etap 7).
- Akt III dostaje gotowe wejścia do Kaplicy i Donżonu.
