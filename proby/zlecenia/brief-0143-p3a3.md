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

## Dopisek 28.12, 06:40: wąska runda 4 (START DOPIERO ZA ZGODĄ UŻYTKOWNIKA)
Trzecia ocena: ubytki 7, dzień 7, ruch 7, faktura 6, sieć 6, zgodność 6. Tylko trzy rzeczy, reszta wad zostaje na p3a3-c:
1. Ciemne partie tynku w barwie domu, bez szarości i brązu: nasycenie co najmniej 0,48, B/R co najmniej 1,7 na klinice i Plastrze (dziś 0,31-0,40 i 1,2-1,5). Jasny ton: nasycenie co najmniej 0,42, mediana jasności 80-90. Brudu jak sadza ma nie być, użytkownik go nie chce.
2. Płaskie pociągnięcia pędzla: 3 równe tony, krawędź 1-2 px, 0,3-0,8 m, bez miękkiego szumu 1-2 m.
3. Sieć jak na telefonie: jeden jaśniejszy ton, płaska, krawędź 1-2 px, żebro 5-7 cm, 1,25-1,35 do tła z 8-15 m, na 40-60 % wolnego tynku, bez podwójnych żeber.
