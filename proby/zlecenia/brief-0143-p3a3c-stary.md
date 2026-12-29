# ADR-0143 P3a-3: ściany jak w wizji (farba, ubytki, zacieki, sieć) i kontrast w dzień
S=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad
Zasady: S/brief-rules.md. Liczby: S/karta-wizji.md, rozdział „Ściana”; kod: S/wizja/src/variants/pelna-moc/{materialy,gl}.js. Plan: docs/plany/elewacje-2077.md („Malunek w shaderze”, wiersz P3a-3). START PO SCALENIU P3b-2 i P1d-1. Worktree /home/user/SpinalTap/.claude/worktrees/malunek, gałąź feat/adr0143-p3a3-malunek z najnowszego origin/main.

## Cel
Ściany domów z elewacją 2077 mają dziś gładki kolor i drobny malunek. W wizji to one niosą zniszczenie: plamy farby, fioletowe zacieki, ubytki do cegły, wypukła sieć lubelska. Przenieś wzory z karty, nie projektuj od nowa.

## Zakres
1. Bit +32 w `uv2.y` według planu (ściany bliskie i dalekie, `facadeDecode`, port maski i skrót w testach). Bez parametru `elewacje` program shadera jest dzisiejszy, 0 różnych pikseli.
2. Farba, zacieki, ubytki, wilgoć, stiuk i sieć z karty. Sieć na ścianach domów, które ma plan; światło w żebrach w limicie 2% ściany frontu z P3a-2 (dziś 1,989%).
3. Ściany nadbudów: płyty, rdza i kolory z karty. Zamykasz przy tym resztę G-2087 oddaną shaderowi: brązowe szyby serc w dzień. Resztę G-2087 zrób tylko tam, gdzie nie dotykasz geometrii brył.
4. Kontrast w dzień: stiuk do tynku o 13:00 od 1,15 (w P3a-2 ocena 6/10).
5. Znane ryzyko: ubytki i sadza nie wchodzą na okna, drzwi, szyldy i twarz domu (nazwy, herby). Zabytki i miejsca pamięci dostają zniszczenie tylko tam, gdzie mają elewację 2077.

## Warunki przyjęcia
1. Arkusz wizja | przed | po z kadrów S/pm/lib.mjs (`zdobienia`, `prog`, `dachy`, `mega`), noc w deszczu i 13:00, plus zbliżenie na ścianę z 3 m i widok z 50 m. Lista różnic z wizją; cel 8/10 obok S/wizja/shots, najmniej 7.
2. Bez mory i migotania w marszu, obrocie i z daleka (pomiar jak w P1); wzór gaśnie z odległością, zanim zacznie migotać. Malunek nie przeskakuje na granicy bliskiego i dalekiego planu.
3. Kreska: ubytki i sieć to plamy farby, bez węglowego obrysu z obu stron (błąd, który wizja już miała i naprawiła).
4. Udział cieni 55-65% nocą i kontrast sylwetek jak po P1b.
5. Koszt dla high, medium i low: pobrania z tekstur na piksel, pamięć, czas. Telefon dostaje tańszą wersję z tymi samymi plamami. Budżetów nie zmieniasz.
6. Testy z obu stron progów, mutacje, dowód, że padają bez zmiany.

## Kolizje
P1c (npr/toon-wet-ground, wet-reflection) i P1d-2 (światło na ścianach) mogą iść równolegle w plikach npr: nie ruszaj gruntu ani lamp. Program shadera ściany jest wspólny z P1d-2, więc malunek wydziel do osobnego pliku i dołącz jednym wywołaniem.

## Oddanie
S/pm/p3a3/ark.png i raport.md, PR: S/pr-p3a3.md bez nagłówka z tytułem, plik w changelog.d. Wizja po tym etapie: ocena wzorcowego fragmentu od kliniki do Neon Koi, osobno i niezależnie.

## Zmiana zakresu 25.12
Szum koloru, zacieki i przesunięcie progu światła na ścianach robi P1d-1 (runda 2). P3a-3 buduje na nich, nie pisze ich drugi raz.

## Dopisek 25.12: zdobienia (pytanie użytkownika o tekstury i zdobienia z wizji)
Wzorzec: S/wizja/src/variants/pelna-moc/ozdoby.js, S/wizja/src/kit/{ornament*,detal,fasady}.js, kadry S/wizja/shots/pelna-moc-zdobienia.png i -pion.png. Karta wizji opisuje sieć tylko jako wzór tła ściany, a kadr ma jeszcze trzy rzeczy:
1. **Pola sieci między oknami** (gwiazda, serca, koło) w ramce, jaśniejsze od ściany, na froncie kliniki i na domach rodziny Sieć; pas sieci we fryzie nad portalem. W shaderze, z miejscem z planu okien, a nie z samej pozycji na ścianie.
2. **Kartusz z koziołkiem** nad portalem kliniki (tarcza, winorośl, złocone detale, dwa spływy po bokach) i prostszy na głównych frontach z listy `blisko`. To jedyna nowa bryła: osobny commit, własny pomiar trójkątów; jeśli budżet komórki nie wystarcza, oddaj wynik z liczbą, a kartusz idzie do P4. Najpierw sprawdź, czy da się użyć `cartouche` z `landmarks/classicist.ts`. Koziołek z herbu miasta, zatwierdza kurator.
3. **Porównanie detalu sztuk:** naczółki, zworniki, ząbki gzymsu, konsole balkonów, głowice pilastrów, tralki, świecąca attyka z siecią nad kliniką. Wypisz, co wizja ma na tych samych domach, a gra nie; drobne zrób malunkiem, bryły wypisz z ceną w trójkątach.
Oceniający obraz dostaje osobną ocenę za zdobienia (cel 8).

## Przejęte uwagi z P3b-2 (trzecia ocena obrazu, 26.12)
Jarzmo: 2-3 okna więcej, balkon, skrzynki na pustych płytach. Zbiorniki: gładkie normalne, szwy co 1,15 m, zacieki, sensowne wnętrze wizjerów. Kapsuły: różne postacie i posłanie. Nawis: 3-4 okna niższych pięter. Sale łuków Koi: druga linia lamp albo antresola na 60% wysokości. Elementy na dachu Jarzma i Nawisu.

## Dopisek 27.12 ok. 22:55: ściany pierwsze (ma pierwszeństwo przed starszym tekstem)
Użytkownik 27.12: „Tak, zacznij od ścian, światło na postaciach potem”. Gładkie ściany to dziś największa różnica wobec wizji.
- **Bez plam farby.** Użytkownik mówi o plamach P1d-1, że „pogarszają miasto”, i rozstrzygnie o nich po całej pełnej mocy. Wszystko z tej porcji działa za `?look=elewacje` i wygląda dobrze bez `farba`. Nie przenoś tu plam farby ani ciemnych plam jak sadza. Zniszczenie robią czytelne rzeczy: ubytki tynku do cegły z wyraźną krawędzią, wilgoć przy cokole i pod rynnami, spękania, faktura stiuku i boni, sieć lubelska.
- **Obraz główny to `?look=full,elewacje`** (tak ogląda to użytkownik), a obok te same kadry z `farba`, żeby nic się nie kłóciło. Arkusz dla użytkownika: wzór | dziś | po, bez farby; druga strona z farbą.
- **Światło i mokro są już gotowe:** P1d-2 (światło na ścianach, własny ciemny kolor domu) w main, P1c (mokra ulica) wchodzi w PR #2138. Faktura ma być widoczna nocą w świetle neonów, nie tylko w dzień; światła, gruntu i odbić nie zmieniasz. Odbicie w bruku bierze gotowy obraz, więc sprawdź jeden kadr mokrej ulicy po zmianie.
- Karta: docs/plany/karta-wizji.md w repo ma pierwszeństwo przed kopią w S. Kadry i podgląd na żywo: S/podglad-zywo.md, zdjęcia przed i po na GitHubie: S/zdjecia-ci.md.
- Dopiski i pomiary z P1d-1, P1d-2 i P3b-2 w ADR-0143 przeczytaj przed pracą: wspólny shader ściany (`toon-city.ts`, `neon-field.ts`, `wall-paint.ts`) ma już limity i strażników.

## Dopisek 28.12: stan main
- P1c (#2138) jest w main, worktree stoi na 164f458eb. Światło, mokra ulica i odbicia są gotowe do użycia, nic nie „wchodzi”.
- Równolegle trwa lekka paczka G-2126/G-2101/G-2148 (worktree lampa): krawędź światła latarni na jezdni, obrys po utracie kontekstu, flota aut. Nie ruszaj tych plików; gdy w `mapcity/*` spotkasz tę samą funkcję, zmień jak najmniej i podaj to w raporcie.
- Tułów (worktree tulow) ma zmiany w `npr/{presets,quality,toon-material,toon-material-factory}.ts`: nie przebudowuj ich, dopisuj najwyżej kilka linii.
- Miejsca na dysku jest ok. 16 GB: trzymaj najwyżej dwa katalogi dist i usuwaj własne klatki po złożeniu arkusza.

## Dopisek 28.12, 06:25: wąska runda 4 (START DOPIERO ZA ZGODĄ UŻYTKOWNIKA)
Trzecia ocena: ubytki 7, dzień 7, ruch 7, faktura 6, sieć 6, zgodność 6. Tylko trzy rzeczy, reszta wad zostaje na p3a3-c:
1. Ciemne partie tynku w barwie domu, bez szarości i brązu: nasycenie co najmniej 0,48, B/R co najmniej 1,7 na klinice i Plastrze (dziś 0,31-0,40 i 1,2-1,5). Jasny ton: nasycenie co najmniej 0,42, mediana jasności 80-90. Brudu jak sadza ma nie być, użytkownik go nie chce.
2. Płaskie pociągnięcia pędzla: 3 równe tony, krawędź 1-2 px, 0,3-0,8 m, bez miękkiego szumu 1-2 m.
3. Sieć jak na telefonie: jeden jaśniejszy ton, płaska, krawędź 1-2 px, żebro 5-7 cm, 1,25-1,35 do tła z 8-15 m, na 40-60 % wolnego tynku, bez podwójnych żeber.

## Dopisek 28.12, 09:05: runda 4 po decyzji użytkownika (MA PIERWSZEŃSTWO, zastępuje dopisek z 06:25 tam, gdzie się różnią)
Użytkownik: „Ściany do wąskiej poprawki tak jak pisałeś - w centrum mniej zniszczeń i dodatkowe cybernetyczne/elektroniczne wstawki, obecne uszkodzenia w innych rejonach/mniej zadbanych dzielnicach. Tekstury na ścianach/wzorki bardziej wypukłe? Widziałem, że sam miałeś uwagi”.
Dzisiejsze 14 domów z elewacją 2077 (`assigned.ts`) stoi w całości na Krakowskim, czyli w centrum. Reszta miasta nie ma jeszcze tych ścian (tabela przychodzi w P3b). Uwagi z trzech ocen: S/pm/p3a3a/uwagi-ocen.md, najważniejsze z ostatniej: 1, 2, 3, 6, 8, 9, 10.

### Część A: centrum (porcja p3a3-a2)
1. **Kolor i pędzel** jak w dopisku z 06:25, punkty 1 i 2: ciemne partie w barwie domu (nasycenie co najmniej 0,48, B/R co najmniej 1,7), jasny ton co najmniej 0,42 i mediana jasności 80-90, trzy równe tony z krawędzią 1-2 px, 0,3-0,8 m. Neon Koi: std/średnia 0,20-0,24 nocą.
2. **Mniej zniszczeń:** stan ściany to jedna liczba na dom (0 zadbany, 1 dzisiejszy, 2 zaniedbany), z której wynikają próg ubytku, spękania, wilgoć i zacieki. Dzisiejsze wzory i liczby zostają bez zmian jako stan 1. Centrum dostaje 0-0,25: goła cegła najwyżej na 1 % ściany (jeden, dwa małe ubytki przy cokole albo rynnie, a na połowie domów żaden), spękania tylko przy ubytku, zacieki pod parapetem wyłączone, wilgoć przy cokole o połowę słabsza. Liczbę niesie wzorzec w `uv2.y` albo jednostka domu; opisz miejsce w `worn-mark.ts`, sprawdź zakres liczb (znak koduje też długość ściany do 20 przęseł) i test z obu stron.
3. **Wzory wypukłe.** Płaska sieć z dopisku 06:25 odpada. Skoro ściana jest zadbana, sieć nie jest startym śladem w plamach: siedzi w całych, prostokątnych **polach w ramce między oknami** i w pasie nad parterem, tak jak we wzorze (klinika, Plaster; pole przejęte z p3a3-c), a reszta tynku jest czysta. Żebro wystaje 2-3 cm i widać to rysunkiem: płaskie lico w jednym jaśniejszym tonie (1,3-1,45 do tła z 8-15 m), jasna górna krawędź 1-1,5 cm, ciemna dolna i cień 2-3 cm na tynku, wszystko z ostrą krawędzią 1-2 px, bez rozmycia, poświaty i podwójnych żeber (przyczyna oceny 6: miękki relief z `net.soft`). W dzień jasna i ciemna krawędź idą za słońcem, nocą światło z góry od lampionów. Ramka pola ma ten sam profil. Tak samo wypukłe bonie i narożniki (uwaga 8) i cokół z blokami bez pionowych pasków (uwaga 9); fugi gasną w obrysie szyldu z marginesem 5 cm (uwaga 10). Koi zostaje najspokojniejszy.
   Najpierw rysunek w shaderze. Jeśli z 3 m pod ostrym kątem nie czyta się jako wypukły, dodaj krótkie przesunięcie odczytu wzoru względem oka (jeden, dwa odczyty, tylko high i medium, do 12 m). Brył siatki na wzór nie buduj.
4. **Wstawki elektroniczne** wpuszczone w stiuk, zrobione starannie, jak część domu, a nie łata. Na dom 2-4 sztuki z czterech rodzajów, dobrane do rodziny, bez powtórki obok siebie:
   a) pionowy kanał instalacyjny w ścianie: metalowa listwa 12-18 cm od parteru do gzymsu, z klapkami co piętro i równą wiązką przewodów widoczną w jednym oknie rewizyjnym;
   b) panel serwisowy 40 × 60 cm: ramka, siatka chłodząca, mały ciemny wyświetlacz, 2-3 diody;
   c) ścieżki obwodu: cienkie metalowe linie 2-3 cm pod kątem 45 stopni z węzłami, które wychodzą z pola sieci i łączą je z panelem; jedna ścieżka na dom może świecić akcentem rodziny;
   d) czujnik lub przekaźnik nad oknem pierwszego piętra: mała skrzynka z soczewką i krótkim przewodem.
   Metal w kolorze `metal` domu. Są gotowe części `conduit`, `junction`, `patch` w `facade2077/parts.ts`: rozwiń je. Płaskie rzeczy rób malunkiem w shaderze, bryły tylko dla a), b) i d): do 120 trójkątów na sztukę, wysięg do 0,12 m poniżej 2,5 m. Miejsca przez `Taken`: nie wchodzą na okna, drzwi, neony gry, szyldy, tablice nazw, rynny, kable, pole hologramu kliniki (`clear`) ani na pole sieci. Bez napisów i znaków firm.
   **Światło:** wspólny limit 2 % ściany frontu zostaje (dziś 1,989 %). Diody i ścieżka mieszczą się w nim przez zabranie światła z żaru lub żeber tego samego domu; limitu nie podnosisz. Stałe światło, bez migania. Wstawki nie udają urządzenia do włamania: gracz nie może ich mylić z celem quickhacka, więc skaner ich nie podświetla.
5. **Bez zmian:** okna, bryły, światło, grunt, `farba`. Bez `elewacje` 0 różnych pikseli. Zabytki nie dostają nic.

### Część B: mniej zadbane rejony (porcja p3a3-w, po przyjęciu części A)
Dzisiejszy, przyjęty na 7 wygląd ubytków (stan 1) i mocniejszy stan 2 trafiają na zwykłe kamienice i bloki poza centrum, bez brył elewacji (te przychodzą w P3b): sam malunek ściany.
- Stan z dzielnicy: Krakowskie Przedmieście 0-0,25; Niecała i Chopina 0,25-0,5; Stare Miasto 0,5 (stare, ale zadbane; zabytki 0); Podwale i Podzamcze 1; Nabrzeże Bystrzycy i Dolina Czechówki 1,25-2. Do tego stałe losowanie domu ±0,25 z jego `look`. Granica dzielnic nie może ciąć jednej pierzei: licz ze środka domu i złagodź w pasie 60 m.
- Zabytki, świątynie i miejsca pamięci: 0, bez wyjątków (`docs/topografia.md`, ADR-0143).
- Bez brudu jak sadza i bez plam farby. Bez wstawek z części A: tam pasują rzeczy doraźne, najwyżej istniejące łaty blachy i skrzynki.
- Koszt: malunek na wszystkich domach w kadrze zamiast czternastu, więc zmierz czas i pobrania tekstur na high, medium i low, nocą na Podzamczu i Nabrzeżu.

### Arkusze
Dla użytkownika: wzór | poprzednia wersja | teraz, z podpisem; kadry zdobienia, ściana z 3 m, ta sama ściana pod ostrym kątem (wypukłość), jedno zbliżenie na każdy rodzaj wstawki, dzień 13:00. Kadr główny `?look=full,elewacje` bez farby.

## Dopisek 28.12, 09:10: uszkodzenia w centrum w dwóch wariantach (ma pierwszeństwo przed punktem 2 części A)
Użytkownik po chwili dopisał: „A może i te uszkodzenia dobrze wyglądają?”. Decyzja o centrum jest więc otwarta i zapadnie na obrazie. Stan ściany to jedna liczba na dom, więc zbuduj oba warianty z jednego kodu i pokaż te same kadry obok siebie:
- **wariant 1, zadbany:** stan 0-0,25 jak w punkcie 2;
- **wariant 2, ślady wieku:** stan ok. 0,5, czyli mniej więcej połowa dzisiejszych ubytków (goła cegła 2-4 % ściany, kilka wyraźnych miejsc z ostrą krawędzią i spękaniem przy cokole, narożniku i rynnie, nigdy na polach sieci ani przy wstawkach).
Szare, chmurne plamy tynku znikają w obu: to one wyglądały jak brud, ubytki do cegły dostały ocenę 7. Wybór wariantu w trakcie pracy: `?sciany=0|0.5` (tylko do porównania, wyleci przy domykaniu). Domyślny do czasu odpowiedzi użytkownika: wariant 2. Arkusz dla użytkownika S/pm/p3a3a/warianty.png: noc z ulicy, ściana z 3 m i dzień, po jednym wierszu, kolumny: poprzednio | wariant 1 | wariant 2.
Ocena obrazu: `malo_zniszczen` oznacza, że ubytki są celowe i nieliczne w obu wariantach. Część B zostaje bez zmian.

## Dopisek 28.12, 17:55: DECYZJA użytkownika i wąski finisz obrazu (porcja p3a3-a2-finisz)
Użytkownik: „Ściany wariant 2 z wąską poprawką z Twoimi uwagami”. Wariant 2 (stan ok. 0,5) jest jedyny, `?sciany=` nie wraca. Pełna treść oceny z rundy 2: S/pm/p3a3a/ocena-runda2.txt (numery wad niżej są stamtąd). Obraz jest przyjęty, więc zmieniasz TYLKO to:
1. **Pędzel bez sopli (wada 5 i 6):** 25-35 % pociągnięć pod kątem 20-60 stopni, szerokości 0,08-0,35 m, zęby na dole o połowę płytsze, długości 0,3-0,9 m, bez kresek równych jak stempel (Neon Koi). Rozrzut w polu tynku 0,20-0,25 z 3 m, bez powrotu do kamuflażu z rundy 1 i bez plam brudu. Neon Koi: kontrast tonów o ok. 50 % większy.
2. **Cegła (wady 2 i 3):** ciemnordzawa także w dzień (nasycenie ok. 0,38, jasność o 15 % niżej, odcień 8-14 stopni), spoiny i jasna krawędź tynku 2 cm widoczne do 20 m. Margines 5-8 cm od gzymsu, płat widoczny na mniej niż 15 cm wysokości nie powstaje, więc znika pomarańczowa kreska pod gzymsem. Rynna i sterczyna nie przecinają środka płatu.
3. **Miejsca do cegły (wada 4):** po 2-3 wyraźne na klinice, Plastrze i Ramen (cokół, narożnik, przy rynnie), razem 2-4 % ściany, nigdy na polach wzoru ani przy wstawkach. Z ulicy, z 15-20 m, mają się czytać jako stara cegła. Pozostałe domy bez zmian liczby.
4. **Pas wzoru na Plastrze (wada 1 i 10):** ramka czytelna do 30 m, żebro do tła co najmniej 1,15 do 25 m, zanik liczony dla całego pasa naraz, tło pasa w odcieniu ściany (różnica do 8 stopni).
Drobne, tylko jeśli mieszczą się w tych samych liniach: koniec ścieżki obwodu wchodzi w ramkę pola (8), maska szyldu Buks Kawa na pełną szerokość (11). Wady 7, 9 i 12 zostają na p3a3-c.
Bez nowych brył, tekstur i odczytów; koszt klatki w rozrzucie. Testy progów i mutacje popraw razem z liczbami, które się zmieniły.
### Uwagi z kontroli kodu 2 (S/pm/p3a3a/kontrola-kodu2.json), do zamknięcia przy DOMKNIĘCIU finiszu
- Blokująca: test, że każdy pasek ze ścieżkami niesie znak swojej ściany (1 + 3 × przęsła + strona rynny), i jedna mutacja (`worn.ts:56`).
- Lista miejsc bez testu w opisie PR pełna (cztery dodatkowe z uwagi), nazwa testu „neighbours other ones” zgodna z tym, co sprawdza.
- Dom w66330642 ma 2,001 % światła: zejdź poniżej 2 % przez słabszą diodę albo żar, limitu nie ruszaj.
- Panel w67498732 zachodzi 5,6 cm na pole sieci: przesuń go, gdy jest miejsce.
- Koszt z CI: high ok. +11 %, medium +18-21 %, low +29-34 % (bez karty graficznej). Na `low` sprawdź, co kosztuje najwięcej, i zdejmij to, czego z telefonu nie widać, bez zmiany przyjętego obrazu; podaj liczby przed i po. Jeśli bez zmiany obrazu się nie da, napisz to wprost.

## Dopisek 29.12: limit siatki podniesiony (decyzja użytkownika, WAŻNIEJSZY od wcześniejszych zdań o budżecie i P4)
Użytkownik: „3. Zdobienia: zwiększyć limit siatki, aby przeszły”. Dziś w `packages/engine/test/facade2077.test.ts:421` 14 frontów ma 35 979 z 36 000 wierzchołków, a wersja telefonu 2477 z 2500 trójkątów (G-2222).
- Kartusz z koziołkiem i sztuki detalu **wchodzą w tej porcji**, nie idą do P4. Istniejących frontów nie odchudzasz kosztem wyglądu.
- Najpierw buduj, potem zmierz, dopiero wtedy ustaw limit: zmierzona wartość plus najwyżej 5 % zapasu. Górna granica bez pytania: 45 000 wierzchołków i 22 500 trójkątów na 14 frontów, 3200 trójkątów w wersji telefonu, 3200 trójkątów na jeden dom. Gdy trzeba więcej, oddaj obraz i liczbę, użytkownik decyduje.
- Podniesienie limitu to osobny commit z powodem, liczbą przed i po oraz cytatem decyzji.
- Limit całego miasta (2,5 mln wierzchołków, `map-city.test.ts`) i 2 % światła na froncie zostają. Podaj, ile zapasu miasta zostało po zmianie.
- Koszt: klatka i pamięć przed i po na `high`, `medium` i `low` (kadry `zdobienia` i `prog`, bez karty graficznej, mediana z trzech). Na telefonie zdobienia mają być widoczne z 10 m, a drobne sztuki z daleka może zastąpić malunek.
- Zamknij G-2222 w opisie PR („Naprawia:”).
