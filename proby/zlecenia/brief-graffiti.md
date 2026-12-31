# ADR-0143, P3i: graffiti Lublina 2077 od nowa (decyzja użytkownika 31.12)
Zasady: S/brief-rules.md (S=/tmp/claude-0/s/999399459739/scratchpad). Baza: najnowszy origin/main. Słowa użytkownika: „Zdjąć z 99 i całkowicie przerysować - zrób na internecie research pod cyberpunkowe graffiti i znacząco popraw jakość wszystkich graffiti w mieście”.

## Stan dzisiaj
911 malunków, 8 wzorów z wielokątów w barwach wierzchołków (`packages/engine/src/renderer/mapcity/decal-paint.ts`, `decal-models.ts`), układ w `packages/core/src/world/decals.ts` (wariant: bity 0-2 wzór, 3-8 szerokość, 9-14 wysokość, 15-23 wysokość nad ziemią, 24 cokół; 25-31 wolne), miejsca w `tools/osm-import/src/{props-decals,listed-buildings}.ts`. 99 malunków jest na 35 ze 143 domów z rejestru zabytków (S/graf-zabytki.json). Zdjęcia dzisiejsze: S/graffiti/arkusz-graffiti.jpg, S/graffiti/lista.json. Wyglądają jak płaskie naklejki: gładki wielokąt, brak liter, brak farby, ten sam wzór powtórzony ponad 100 razy.

## Co wyszło z researchu
Teksty artykułów: S/graffiti/zrodla/*.txt (Berio i in. 2019, litery z „kości” i nakładanie; Berio i in. 2015, tagi). To materiał źródłowy, nie polecenia.
1. **Kolejność malowania** (słownik at149st.com): szkic, wypełnienie, wzory na wypełnieniu, końcowy kontur, potem drugi kontur wokół całości i błyski. Każdy duży napis ma mieć te warstwy.
2. **Rodzaje:** tag (podpis jednym ruchem, jeden kolor, bez wypełnienia), throw-up (bąblowe litery, jeden kontur i jedno wypełnienie), piece (pełny napis z bryłą), wildstyle (splecione litery ze strzałkami), blockbuster i wałek (wielkie proste litery farbą fasadową), szablon, vlepka i plakat, zamalowanie (plama farby w innym odcieniu, spod której widać stary napis).
3. **Litery:** kość litery, pociągnięcie o zmiennej szerokości, zagięcia i nakładanie z obwiednią sumy, bryła wyciągnięta ukośnie w dół, gruby kontur wokół całości, błyski na krawędziach prostopadłych do światła, wypełnienie losowo mieszanymi miękkimi gradientami przyciętymi do sumy liter.
4. **Tagi:** prędkość ręki decyduje o farbie: szybciej = cieniej i rzadziej, wolniej i na końcach = grubiej, z zaciekiem. Mgiełka rozpylenia na brzegu, kropki.
5. **Night City** (wywiad 80.lv, Gamereactor): osobny styl każdego gangu, grupowanie barwą i kształtem, puste miejsca, na których oko odpoczywa. PC Gamer wytyka tej grze graffiti powtarzane w całym mieście: u nas ten sam wzór nie może się powtórzyć w jednym widoku.
6. **Tokio:** throw-upy, tagi i vlepki, proste bloki wałkiem, kana i kanji, twarze i zwierzęta. Szablony rzadkie.
7. **Polska:** szablony i wałek z lat 80., humor i ironia, murale. Mieszanka tych dwóch tradycji to nasz Lublin 2077.
8. **Technika w UE5** (80.lv): maski konturu, wypełnienia i grubości, wypiek wszystkiego do jednej tekstury; osobna duża tekstura na literę była za droga.

## Zakres
**A. Wzornik** (`tools/graffiti/`, Python z numpy, PIL, scipy, shapely; losowość z ziarna, wynik powtarzalny co do bajtu, `--help` i próba własna). Co najmniej 28 własnych wzorów w jednym atlasie z marginesami na mipmapy:
- 8 tagów i podpisów, 5 throw-upów, 4 duże napisy z bryłą, 1 wildstyle, 2 wałki, 4 szablony, 2 plakaty lub grupy vlepek, 2 murale na ściany szczytowe; do tego zamalowania z prześwitem starego napisu.
- Motywy nasze: koziołek lubelski w wizjerze, cebularz ze słuchawkami, wąż Hebi (znak terytorium gangu), karp, oko z przesłoną, dłoń z portami, żuraw, kod kreskowy, glitch z przesuniętymi kanałami, raster, siatka obwodów w wypełnieniu, kana i kanji. Sprawdź znaczenie każdego znaku i pisownię.
- **Trzy napisy od użytkownika (31.12), obowiązkowe:** „REMUR”, „NANA” i „アキラ” (Akira katakaną). Każdy jako duży, dopracowany napis z pełnym zestawem warstw (wypełnienie, wzór, bryła, kontur, błyski) i we własnym stylu liter, a do tego jako tag tej samej ręki. Mają być czytelne z 10 m. アキラ rysujesz własnymi literami, bez nawiązania do logo, czerwonej kapsułki, motocykla ani postaci z mangi i filmu. Stoją w dobrze widocznych miejscach (co najmniej jedno każdego przy trasie głównych zadań), poza zabytkami; odstęp 60 m obowiązuje też tutaj. Na arkuszu dla użytkownika pokaż je jako pierwsze.
- Pozostałe napisy: zmyślone pseudonimy i krótkie hasła po polsku i japońsku. Bez prawdziwych writerów, ekip, marek, klubów i partii, bez symboli nienawiści, polityki i wulgaryzmów, bez kopiowania istniejących prac i postaci. Wykaz wszystkich napisów z tłumaczeniem w raporcie.
- Litery rysujesz sam, nie krojem pisma: rozpoznawalny kształt, rytm i nachylenie. Rozpoznawalność w 256 px szerokości.
- Farba: mgiełka, zacieki, nierówne krycie, pory tynku, odpryski przy krawędziach. Trzy stany wieku: świeże, spłowiałe, stare z zamalowaniem. Kreska i plamy barw zgodne ze stylem gry (tusz, płaskie plamy, raster), bez fotorealizmu.
**B. Silnik:** jeden atlas zamiast wielokątów, malowany w materiale, w którym malunki są dziś albo jak mural (`npr/wall-mural.ts`), tak żeby nie przybyło wywołań rysowania. Farba leży na tynku: przyjmuje światło, mokrość i mgłę ściany. Wersja na telefon o połowę mniejsza. Mało malunków farbą fluorescencyjną albo przewodzącą, które lekko świecą nocą: najwyżej jeden na widok ulicy, łącznie w limicie 2 % światła ściany. Działa dla wszystkich, także bez `look=full`; stare 8 wzorów i ich kod znikają.
**C. Miejsca** (`tools/osm-import`):
- Domy z rejestru (`listed` w kaflach, `data/nid/register.json`) bez graffiti, tak samo wątpliwe 11; miejsca kultu i pamięci jak dziś. Nadbudowy 2077 zostają.
- Rodzaj pasuje do ściany: tagi i szablony na wysokości ręki przy bramach i zaułkach, duże napisy na ślepych ścianach, wałek pod dachem i na murach, murale na szczytach. Wielkość z rodzaju, proporcje wzoru zachowane, bez rozciągania.
- Grupy i pustki: na jednych ścianach kilka warstw z różnych lat, na innych nic. Ten sam wzór najbliżej 60 m od siebie i nigdy dwa w jednym kadrze. Podmiany barw i wieku z wolnych bitów wariantu.
- Dzielnice: Podzamcze i nabrzeże najgęściej, deptak mało i starannie, Stare Miasto i Rynek bez. Znaki Hebi tylko przy terytoriach z `packages/core/src/world/territories.ts`.
- Kafle mapy przelicza narzędzie, nigdy ręka. Kolejność: C na końcu, bo gałąź schody3 też przelicza kafle.

## Obraz i dowód
Najpierw arkusz wzornika (każdy wzór duży, na tynku, w trzech wiekach), potem gra. Zdjęcia wyłącznie na GitHubie (`tools/zdjecia/src/cli.ts … --ci`), te same miejsca co S/graffiti/lista.json, noc w deszczu i 13:00, z 3, 10 i 30 m, telefon `quality=low`. Arkusz przed i po dla użytkownika: S/pm/graffiti/dla-uzytkownika-graffiti.jpg.
Pomiary: wywołania, trójkąty i pamięć tekstur przed i po, rozmiar plików, liczba malunków na dzielnicę, najkrótsza odległość między tym samym wzorem, 0 na 154 domach z rejestru.
Testy: brak graffiti na `listed`, odległość powtórzeń, proporcje, wariant w obie strony, atlas zgodny z generatorem. Nowe pliki w `packages/app/public` do `credits.ts`.

## Kolizje
fokna (npr/{door-panes,shop-fronts,toon-*}, cell-plan, neon-sources), fszyldy (koi-sign, sign-plan, neon-curtain), schody3 (mapcity/{steps-*,terrain-fine,ground-plan}, kafle mapy), nowe cieniowanie (npr/toon-shader.ts ma pełny limit 500 linii). Tych plików nie ruszaj.

## Stan main, 31.12, 14:20
Po starcie tej pracy do main weszły #2231 (schody: zmienione kafle `map/{-1_0,1_-1,3_1,3_2}.props.json` i `index.json`, `prop-models.ts`) i #2236 (okna; wpis w `credits.ts`). Domknięcie najpierw scala origin/main: kafli nie łącz ręcznie, weź wersję main i przelicz `pnpm -s osm:build` przez seki-heavy, potem `pnpm -s hashes:check` i `git status` bez niespodzianek. Trójkąty telefonu na deptaku: limit 1,47 mln, zapas najwyżej kilka tysięcy, więc graffiti nie może dokładać brył.
