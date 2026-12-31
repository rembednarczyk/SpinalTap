# Elewacje 2077 (ADR-0143, P3): projekt generatora

Odpowiedź na pytanie użytkownika: tak, budynki dostają alternatywne wersje elewacji. Wymyślamy je teraz jako rodziny i reguły w kodzie. Gra nie wymyśla niczego w trakcie: ten sam budynek wygląda tak samo przy każdym uruchomieniu. Obrys, wysokość i miejsce zostają, megabudowle zostają nasze (ADR-0063, ADR-0067).

Rysunek: `proby/elewacje/rodziny.svg` i `rodziny.png` na gałęzi `proby/generator-22-12`, tam też prototyp i pomiary. To szkic płaski, bez światła i cieni gry. Różni się od gry w trzech miejscach: Koi ma w grze płaski taras i nadbudowę 18 m zamiast dachu spadzistego, żar grzebienia i sieć świecą na rysunku mocniej, niż pozwala limit 2%, a parter dostaje portale i ramy witryn, których rysunek nie ma.
Skróty: `MC` = `packages/engine/src/renderer/mapcity`, `NPR` = `packages/engine/src/npr`. Liczby z prototypu poza repozytorium (`projekt-pomiar/proto.ts`), który używa siatek i ramek ścian z gry.

## 1. Rodziny

Każda rodzina ma inną sylwetkę (dach), inny rytm (pion, poziom, asymetria) i jeden akcent światła. Kolor tynku budynku zostaje z danych (`plaster`), nocą ciemniejszy o 10–20%. Stiuk to tynk ×1,40, bo ciemniejszy ginął na próbie z wycinka.

### Krakowskie i ulice kamienic
| Rodzina | Sylwetka i rytm | Elementy | Akcent | Dla kogo |
|---|---|---|---|---|
| **1. Grzebień** | attyka z pionowymi żebrami i kolcami, pola co ok. 3 m | żebra chłodnicy 7 cm co 36–42 cm, słupki, gzyms, środkowy balkon, naczółki na 1. piętrze | żar #ff7a2f w dolnych 25–30 cm szczelin | dach płaski albo taras pod nadbudową, 3 i więcej kondygnacji |
| **2. Wielki porządek** | prosty, ciężki dach; piony przez wszystkie piętra | pilastry 54 cm, gzyms 75 cm, bonie parteru (malunek jest), naczółki na zmianę trójkąt i łuk | cienka linia pod gzymsem | front od 8 m albo regularne przęsła |
| **3. Koronka** | dach spadzisty; poziome pasy balkonów | żelazne lamele 7–8 cm co 24 cm, wsporniki, winorośl, markizy | światło za roślinami | dach spadzisty albo taras pod nadbudową, długie fronty |
| **4. Kapsuła** | jeden metalowy wykusz poza osią, reszta ściany spokojna | wykusz 1–2 kondygnacje, wysięg 0,85 m, kable do sąsiadów, łaty blachy | dół wykusza i jego okna | wąskie fronty 7–12 m |
| **5. Fala** | szczyt falisty: środek, lewo albo prawo | szczyt 1,8–4 m przed połacią, wałek stiuku, okrągły wentylator, dwa balkony | pierścień wentylatora | dach spadzisty albo taras pod nadbudową, 2–3 kondygnacje; na budynku z attyką szczyt stoi na niej |

### Parter w każdej rodzinie (dopisane po krytyce)
Gracz ma oko na 1,5 m i pole 80° w poziomie, czyli ok. 50° w pionie. Patrząc prosto, widzi ścianę do 3,9 m wysokości z 5 m, do 6,2 m z 10 m, do 10,9 m z 20 m i do 15,6 m z 30 m. Okna 1. piętra zaczynają się na 3,7–5,4 m, a attyki na 9–14 m. Bez zmian w parterze nowa elewacja z bliska prawie nie istnieje. Dlatego każda rodzina dostaje:
- **portal** przy drzwiach: węgary i nadproże wokół istniejącej ramy (rama drzwi zostaje), wysięg do 0,12 m. Na 8 z 14 frontów etapu 1 stoją drzwi, na dwóch kolejnych (Hotel Vanilla, Kusuri) shader może malować bramę w 2. przęśle, a w67499283, Pachinko, w67498732 i r1156579 mają od deptaka same witryny;
- **ramę witryn i okien parteru**: węgary 12–18 cm i nadproże, wysięg do 0,12 m, położenie z `groundGlass`;
- **gzymsik nad parterem** na wysokości parteru (3,1–4,5 m), wysięg 0,30–0,35 m, z przerwami `bandGaps` przy neonach gry;
- różnicę między rodzinami także tutaj: Grzebień kolce na gzymsiku, Wielki porządek cokoły pilastrów i bonie, Koronka markizy i wsporniki pod roślinami, Kapsuła blacha i skrzynki przyłączy, Fala łuk nadproża.
Koszt dla 14 frontów: ok. 2 900 trójkątów (wyliczenie: 66 na drzwi, 32 na witrynę, 30 na gzymsik; `krytyka/parter.ts`). Podstawa: w pomiarze `pomiar/efekt3.txt` portal zmienia 26,5% pikseli ściany z 5 m, a opaski okien 6,8%.

### Nadbudowy, które już stoją na dachach
9 z 14 budynków etapu 1 ma dziś nadbudowę 6–18 m cofniętą o 1,3–10,7 m od frontu: w67499280, w67499274, w67499276, klinika, w67499278, Koi, Hotel Vanilla, w67498760, r1156579. Gra zdejmuje im dach spadzisty i robi taras (`MC/facade-plan.ts`, `stacked`). Grzebień i szczyt stoją więc na tle skrzyń nadbudowy. Kolor i światło nadbudów zmienia P3b; do tego czasu sylwetka domów jest mieszana.

### Stare Miasto (dzielnica `kanal`)
| Rodzina | Sylwetka i rytm | Elementy | Akcent |
|---|---|---|---|
| **6. Sieć** | attyka renesansowa z wnękami i sterczynami; ukośne pola na całej ścianie | sieć stiukowa (lubelski renesans) ze światłem w żebrach, odkrywki gotyckiej cegły | #57f0c0 w żebrach |
| **7. Ganek** | najwyższe piętro z galerią i głęboki okap | zastrzały, balustrada z desek i stali, kable od galerii | pojedyncze ciepłe okno w galerii |

Pula Starego Miasta obejmuje też **Wielki porządek** i **Falę** w skromnej wersji (pilastry płaskie, szczyt do 2,5 m, bez nowych neonów): klasycystyczne fasady i szczyty barokowe pasują do Starego Miasta. Przy dwóch rodzinach na 92 domy powtórki są nieuniknione (pomiar w punkcie 2).

### Bloki PRL i wysokie biura
**8. Płyta**: pionowe pasy zabudowanych loggii w kolorach dawnych paneli (#7a3030, #2f5b63), zewnętrzny szyb windy albo rur, duży numer klatki. Dla „modern” z 2–5 kondygnacjami i biur wariant „szkło”: poziome lamele i jeden pas światła, bez loggii.

### Domy i hale
**9. Dom**: wysoki okap, daszek nad drzwiami, łaty blachy na połaci, dostawiona skrzynia na dachu, jedno zapalone okno. **10. Hala**: lizeny, brama świecąca od środka, żaluzje, cegła, świetliki pilaste i komin.

### Poza rodzinami
- **Zachowana** (147 budynków: `historic`, kościół, gmach publiczny, rejestr zabytków): bez nowych brył, tylko zużycie, okna i światło z P1 i P1b. Tak każe ADR-0143. Skutek: z 84 zabytków bez przepisu 51 stoi na Starym Mieście, więc rynek zmieni się mniej niż Krakowskie. Zmiana 22.12 (użytkownik): zabytki dostają zdejmowalną warstwę 2077 bez zmiany bryły, zasady w ADR-0143.
- **Oficyna** (231 kamienic bez ściany od ulicy): tylko malowana opaska i brud, 0 trójkątów.
- **Przepis** (18, `MC/landmarks`): bez zmian w P3.

### Mrok w każdej rodzinie (ADR-0143, decyzja 2)
„Stan ściany” 0–2 z osobnego losowania: sadza nad oknami, zacieki pod gzymsem, odkrywki cegły (prostokąt między oknami), łaty blachy, okna zabite deskami, wiązki kabli. Akcent rodziny świeci na najwyżej 2% ściany frontu i jest jedynym nowym światłem; poza nim drugie i wyższe piętra nie dostają świateł. Żar w całych szczelinach grzebienia zająłby ok. 4% ściany w67499283 (szczeliny 0,7 m wysokości), dlatego świeci tylko ich dół. W sieci świeci rdzeń żebra 3 cm i tylko w polach przy zapalonych oknach. Stiuk ma być nocą co najmniej 1,2 raza jaśniejszy od tynku obok, inaczej bryły są w grze, a gracz ich nie widzi. Udział zapalonych okien i paletę ustala P1b; generator ich nie dubluje.

## 2. Reguły wyboru

**Dane** (z ramki ściany i mapy): `use`, liczba kondygnacji, wysokość, styl okien, typ dachu, dzielnica, ulice z szerokością, id OSM. Id nie ma w widoku budynku, ale da się je odzyskać po pozycji i liczbie narożników, wzór: `MC/landmarks/match.ts` (`keyedAt`).

1. Przepis, potem zachowana, potem własny projekt (tabela niżej).
2. Klasa, pierwszy pasujący wiersz: `industrial` lub garaże → Hala; okna „block” lub „modern” albo 6 i więcej kondygnacji → Płyta; niższy niż 6,5 m albo parterowy → Dom; `kanal` → Stare Miasto; reszta to kamienica.
3. Front: ściana co najmniej 4 m, zwrócona do osi ulicy, w zasięgu połowy jezdni (do 8 m) + 11 m. Bez frontu → Oficyna. Rodzina działa na frontach, boki dostają gzyms i brud.
4. Punkty rodziny = dopasowanie z tabel × (0,35 + los z `look`). Styk z sąsiadem tej samej rodziny (do 1,5 m) → ×0,2.
5. Układ 0–11 (3 kompozycje × 4 odmiany naczółków, balustrad i pozycji), z karą za układ sąsiada i za tę samą parę rodzina i układ w promieniu 60 m.
6. Kolejność przydziału po `look` (FNV-1a z id, `tools/osm-import/src/building-tags.ts:215`), losowania z osobnym xor, żeby nie ruszyć dzisiejszych.

**Sprawdzone na całym mieście (1211 budynków z danych; 18 budynków dodanych przez grę jest poza regułami):** 344 pary stykających się budynków tej samej klasy.
| | reguła pierwotna | po poprawce (4 rodziny na Starym Mieście, kara w 60 m) |
|---|---|---|
| stykające się domy z tą samą rodziną | 39 (4 + 35 na Starym Mieście) | 11 (3 + 8) |
| pary „ta sama rodzina i układ” bliżej niż 60 m, kamienice | 19 | 8 |
| to samo na Starym Mieście | 18 | 2 |

Styk ścianami nie wystarcza jako miara: gracz widzi na deptaku kilka domów naraz i obie pierzeje. Skrypty: `krytyka/proto3.ts`, `krytyka/powt.py`.

**Zapis przydziału.** Komórki mapy ładują się osobno, a reguła sąsiada patrzy na całe miasto. Dlatego przydział liczy narzędzie i zapisuje tabelę generowaną (id → rodzina, układ, ściany frontowe), z testem „tabela = wynik reguł”. Etap 1 ma tabelę ręczną. Budynek spoza tabeli wygląda jak dziś.

**Własne projekty przy klinice** (wymiary z danych gry):
| Budynek | Id | Projekt |
|---|---|---|
| Klinika Mori | w67499277 | front 9,3 m, 3 przęsła, 4 kondygnacje; grzebień w turkusie, żywa sieć (jeden romb na pole okna, wierzchołki w środkach boków pola, żebro 14 cm znikające pod opaską; po 40 m tylko różnica tonu, bo w wycinku gęsta sieć z daleka była szarą plamą), balkon na 1. piętrze; przęsło 3 na piętrach 2–3 wolne od balkonów, klimatyzatorów i kabli dla patronki (P4) |
| Neon Koi | w66330644 | front 21,3 m; fala: dwa szczyty nierówne na krawędzi tarasu, między nimi miejsce na karpia (P4), który będzie wisiał na tle nadbudowy cofniętej o 3 m; portal z samych węgarów, bo neon NEON KOI zajmuje 1,9–3,1 m nad drzwiami |
| Ramen | w67499276 | front 7,6 m; kapsuła na 2. piętrze, rura kominowa, bursztyn #ffb000 |
| Kusuri | w66330642 | front 11,4 m; koronka z suszonymi ziołami, pionowy neon zostaje |
| Pachinko | w67499274 | front 7,3 m; wielki porządek w miniaturze, pilastry od górnej krawędzi neonu (5,0 m) |
| Hotel Vanilla | w66330638 | wielki porządek na froncie 8,8 m; bok 41,4 m w etapie 1 dostaje gzyms i malunek |

**Dalej (P3c):** SAKE w66286362 (kamienica Wieniawskich, w rejestrze, więc zachowana: beczki, lampiony i okna), KARAOKE w66309787 (Rynek 4, `historic`, zachowana), DENKI w66293437 (własny Ganek). Te trzy przypisania wynikają z położenia neonów w `packages/sim/src/content/rynek-detail.ts` (`RYNEK_FRONTS`) i budowniczy je potwierdza.

## 3. Technika

**Zasada:** wszystko trafia do istniejących siatek komórki (`map-near-*`, `map-far-*`). 0 nowych modeli, materiałów, przebiegów i wywołań rysowania.

| Element | Blisko (high do 170 m, medium do 130 m) | Low i telefon (do 80 m) | Daleki plan |
|---|---|---|---|
| Opaska okna | bryła 5 cm na 1. piętrze (18 tr.), wyżej malunek; własne projekty: bryła na wszystkich piętrach frontu | malunek | malunek |
| Łuk nad oknem | naczółek z bryły zakrywa rogi, okno zostaje prostokątem | brak | brak |
| Parapet, naczółek, pilaster | bryła (10, 10–29, 22 tr.) | brak | brak |
| Parter: portal, rama witryn, gzymsik | bryła (66 na drzwi, 32 na witrynę, 30 na gzymsik) | sam gzymsik | brak |
| Balkon | płyta, wsporniki, lamele, poręcz (125–170 tr., oszczędny ok. 57) | płyta z pełnym panelem | brak |
| Wykusz | bryła 44–78 tr. | ta sama, bez detalu | brak |
| Attyka i szczyt | pełne żebra (ok. 33 tr./m), szczyt 64–112 tr. | uproszczone | sama sylwetka |
| Sieć stiukowa | shader | shader, bez światła w żebrach | malunek o niższym kontraście |
| Sadza, zacieki, bonie | shader | shader | shader |
| Odkrywka, łata blachy | prostokąt 3 cm przed ścianą, 2 tr., materiał `WALL_DETAIL` | ten sam | brak |

**Dlaczego lamele:** alfa wierzchołka w materiale fasady to flaga (`DRESS`), materiał nie wycina dziur, więc cienka „koronka” z tekstury odpada bez nowego materiału.

**Trafianie w okna.** Okno liczy shader (`NPR/toon-city.ts:23-31` `facadeDecode`, `:94-106` `facadeWindow`). Geometria musi użyć `storey'` i `bay'` odkodowanych z tych samych metadanych. Wartości wprost z ramki nie wystarczą, bo zaokrąglenie do dm i 0,1 m narasta z piętrami:
- `u = (c + [u0, u1]) · bay'`, `y = base + 1,25·storey' + (r − 1 + [f0, f1]) · storey'`;
- prostokąty z `WINDOW_RECT` (`MC/door-slots.ts:40`): kamienica 0,30–0,70 × 0,24–0,80, gmach 0,28–0,72 × 0,20–0,86, modern 0,10–0,90 × 0,25–0,84, blok 0,20–0,80 × 0,30–0,76, hala 0,04–0,96 × 0,56–0,80.
- Nowa funkcja `upperGlass` powstaje obok `groundGlass` (`MC/door-slots.ts:58`) i jest jedynym źródłem położeń dla brył. Liczba przęseł to `round(długość / bay')`. Pętla `c · bay < długość` z `groundGlass` dokłada czasem przęsło za końcem ściany (np. w67499295: szyba 9,4–8,5 m na ścianie 8,5 m), więc nie wolno jej skopiować. Wzór sprawdzony względem `shaderGlass`: 141 z 141 okien pięter na frontach etapu 1 trafia do 4 mm (`krytyka/trafienie.ts`); wartości surowe odchylają się tam do 0,18 m.
- Kawałki ściany przy drzwiach mają dziś UV od zera (`MC/facade-plan.ts:90-114`), więc rytm okien pęka. Dla budynków z rodziną `wallQuad` dostaje początek `u`; dla reszty nic się nie zmienia. W etapie 1 dotyczy to kliniki i Koi; przesuwają się też witryny parteru, więc drzwi przetną szybę w innym miejscu niż dziś. Ramę po obu stronach drzwi trzeba obejrzeć na zrzucie.

**Współpraca z P1 (pokoje za oknami).** Ościeże robi P1: `NPR/toon-rooms.ts` cofa szkło o 0,20 m wewnątrz prostokąta okna. P3 nie buduje ościeży i nie zmienia prostokątów. Wewnętrzna krawędź opaski leży na krawędzi okna (0 do +1 cm na zewnątrz), nigdy w świetle okna. Za wykuszem okna ściany są zasłonięte bryłą; okna wykusza to osobne ściany z własnymi UV, więc P1 da im pokoje bez zmian. Warunek: UV wykusza zaczyna się od wysokości 1,25 · kondygnacja (wzór: `tierBox` w `MC/vertical-plan.ts`), bo poniżej shader ma parter i nigdy nie zapala w nim okien. To, czy okno kapsuły świeci, losuje shader z ziarna; ziarno wykusza trzeba dobrać tak, żeby świeciło, i pilnować tego testem.

**Malunek w shaderze (mała zmiana w `toon-city.ts`, ostatni krok etapu).** Bit +32 w `uv2.y` ściany znaczy „elewacja 2077”: wyłącza stary malunek nadproża, parapetu i pilastra, włącza opaskę, ząbki gzymsu, sadzę i zacieki; dla wybranych także sieć. `facadeDecode` odejmuje 32. W tym samym commicie zmieniają się: port maski `packages/engine/test/facade-glass-mask.ts` (czyta kod stylu) i skrót `facadeDecode` w `packages/engine/test/facade-glass-pin.test.ts:35`. `decoded` w `MC/door-slots.ts` czyta z `uv2.y` tylko ułamek, a `glassFree` tylko `uv2.x`, więc bitu nie widzą i zostają bez zmian. Bit dostają ściany bliskie i dalekie, inaczej malunek przeskoczy na granicy zasięgu. Kod malunku jest za define, więc bez włączonego wyglądu program shadera jest dzisiejszy.

**Bramkowanie:** pole `facades` w `CityLook` (`NPR/city-look.ts` z P1) i wartość `elewacje` w `?look=`. `full` nie obejmuje elewacji do przyjęcia P3a, żeby nie zmieniać zrzutów P1 i P2. P2 ma według ADR usunąć parametr `?look=`; część `elewacje` musi po nim zostać.

**Styk z dzisiejszą geometrią:** `planNearBuilding` nadal rysuje stary gzyms (0,42 m, od `eave − 0,3` do `eave`), pas pod nim i kordon (`MC/facade-frame.ts`, `trimBands`). Nowy gzyms musi go objąć z zapasem co najmniej 2 cm u góry i u dołu, inaczej płaszczyzny migoczą. Rura neonu pod gzymsem wisi na `eave − 0,66`, 0,22 m od ściany (`MC/sign-plan.ts`, `tubes`), ma ją w67499274, w67499276, w67499278 i Koi: ząbki i konsole kończą się tam nie niżej niż `eave − 0,58`. Rura spustowa stoi 0,25 m od końca ściany (`MC/wall-clutter.ts`), dokładnie w narożnym pilastrze: pilaster się odsuwa albo rura znika.

**Kolejność** (`MC/cell-plan.ts:47-62`): `planNearBuilding`, `doorwayFrames`, `planNearVertical`, **`planFacade2077`**, `planWallClutter`, `planFacadeExtras`, `planBladeHousings`, `planShopfronts`. Daleki plan: `planFarFacade2077` po `planFarSolids` (`:19`). `planNearBuilding` i `planFarBuilding` zostają nietknięte, więc testy proporcji w `map-city.test.ts` ich nie dotyczą.

**Nowe pliki** w `MC/facade2077/` (szacunek linii, limit 500, funkcje do 120):
| Plik | Zawartość |
|---|---|
| `family.ts` (150) | typy, nazwy rodzin, palety, wymiary i progi |
| `assign.ts` (220) | klasa, front, punkty, sąsiedzi; czysta funkcja dla narzędzia i testu |
| `assigned.ts` (generowany) | tabela id → rodzina, układ, ściany |
| `window-grid.ts` (90) | `upperGlass`, siatka przęseł i pięter |
| `taken.ts` (180) | zajęte pola ściany, `free(rect, wysięg)` |
| `parts.ts` (420) | opaska, parapet, naczółek, balkon, wykusz, pilaster, gzyms |
| `crown.ts` (260) | grzebień, attyka renesansowa, szczyt, okap |
| `story.ts` (200) | własne projekty jako dane |
| `plan-near.ts` (300), `plan-far.ts` (120) | składanie, poziomy jakości |
| `boxes.ts` (100) | bryły dla skanu glitchy, wzór `doorwayFrameBoxes` |

## 4. Budżet

**Dziś** (stan sprzed 30.12; od tego dnia limit miasta to 3 mln, ADR-0079): komórka kliniki `2:-1` ma 38 budynków, 159 424 wierzchołki i 123 596 trójkątów (low 15 508). Test miasta: 2 467 170 z 2 500 000 wierzchołków (zapas 32 830, `packages/engine/test/map-city.test.ts:251`). Telefon: ostatni pomiar 1,429 mln z 1,47 mln trójkątów (zapas ok. 41 tys.).

**Pomiar prototypu** (bryłowe opaski na 1. piętrze, własne projekty pełne tylko od strony Krakowskiego):
| Zakres | Trójkąty high | Wierzchołki high | Trójkąty low |
|---|---|---|---|
| etap 1: 14 budynków (przydział po poprawce) | 12 258 | 24 516 | 1 512 |
| etap 1 z parterem (wyliczenie) | ok. 15 200 | ok. 30 300 | ok. 1 500 |
| komórka kliniki po wszystkich etapach | 15 372 | 30 744 | 2 278 |
| 170 m wokół kliniki, 9 komórek | 56 142 | 112 284 | 8 962 |
| kamera testu telefonu, 80 m | nie dotyczy | nie dotyczy | 4 640 |
| całe miasto | 247 782 | 495 564 | 45 214 |
| 12 komórek testu przy (0,0) | 38 776 | 77 552 | 7 894 |

Wiersze poza dwoma pierwszymi są bez parteru i z przydziałem pierwotnym; parter doda ok. 20%. Prototyp daje detal na wszystkich ścianach zwróconych do ulicy, więc etap 1 z samymi frontami wyjdzie taniej. Wynik 12 514 / 25 028 / 1 660 powtórzyłem.

Średnio na budynek (trójkąty; największy): Wielki porządek 740 (3024), Grzebień 727 (3054), Sieć 629, Koronka 584 (2398), Ganek 508, Fala 500, Kapsuła 413, Płyta 111, Hala 70, Dom 11.

**Pamięć:** wierzchołek 56 B, indeksy 4 B. Etap 1: ok. 1,6 MB. Okolica kliniki po wszystkich etapach: ok. 7 MB.
**Czas planu komórki kliniki:** dziś 102–154 ms, nowe 14–26 ms, czyli +14 do 19% w tym samym biegu (węzeł, maszyna obciążona, bez wysłania siatki do karty).

**Limity proponowane:** budynek do 2 500 trójkątów, własny projekt do 3 500; etap 1 do 18 tys. trójkątów i 36 tys. wierzchołków; komórka po wszystkich etapach +22 tys. trójkątów i +44 tys. wierzchołków; telefon +5 tys. trójkątów w kadrze testu; czas planu komórki +20% w pomiarze parami; wywołania rysowania +0; daleki plan +1 500 wierzchołków w etapie 1 i +12 tys. w całym mieście.

**Test miasta nie zobaczy tej pracy sam z siebie:** buduje miasto z dzisiejszym wyglądem, więc przy wyłączonej części pokaże stare liczby. Każdy etap liczy sumę także z włączonymi elewacjami.

**Wąskie gardło.** Etap 1 leży poza siatkami bliskimi testu miasta, więc obciąża go tylko dalekim planem. Etapy przy Placu Litewskim i Niecałej potrzebują 77,6 tys. wierzchołków, z parterem ok. 95 tys., a limit miasta to 3 mln (użytkownik 30.12, ADR-0079) i z najcięższego miejsca z elewacjami zostaje 310 646. Odchudzenie siatki gruntu (1 943 082 wierzchołki) o co najmniej 100 tys. nie blokuje więc tych etapów, ale zostaje w planie (P3-grunt).

**Low i telefon tracą:** opaski z brył, parapety, naczółki, pilastry, wsporniki, lamele (zastępuje je panel), portale, światło w żebrach sieci. Zostają sylwetka, wykusz, płyty balkonów i cały malunek.

## 5. Kolizje

Bryły zderzeń gracza powstają z obrysu budynku i ich nie zmieniamy. Reguły:
- poniżej 2,5 m nad chodnikiem nic nie wystaje więcej niż 0,12 m;
- spód balkonu i wykusza co najmniej 2,9 m nad chodnikiem, wysięg do 0,95 m;
- attyka i szczyt nie mają zderzeń. Element wyższy niż 0,95 m nad dachem (szczyt 1,8–4 m) wolno postawić tylko na dachu, na który gracz nie wejdzie. Drabin przy 14 budynkach etapu 1 nie ma (w kodzie `ladderParts` używają tylko pawilon Alchemii i W-3); wejścia z sąsiedniego dachu nie sprawdzono. Na dachach z drabiną, kładką lub liną grzebień ma przerwę w miejscu dojścia, a wyższe pola pełne odpadają.

**Kolejność rezerwacji pól ściany** (pierwszy wygrywa): drzwi, bramy i okna fabuły → neony gry (`f.b.plates`) i rura neonu pod gzymsem → szyldy sklepów, tablice nazw, ostrza, wysięgniki Starego Miasta → zaczepy kabli, kładek i billboardów → rury spustowe, rury gazu i skrzynki → wykusz, balkon, portal → opaski i naczółki → klimatyzatory, talerze, markizy w wolnych polach.
- Element, który nie ma miejsca, próbuje innego przęsła i piętra; dopiero potem znika. Z tą regułą wszystkie 76 kapsuł znalazło miejsce.
- Kabel zaczepiony przed opaską (wysięg do 0,3 m) nie usuwa opaski, usuwa balkon i wykusz.
- Klimatyzatory: 517 z 4 050 trafia w nowe elementy. Pomijamy je przy rysowaniu, bez zmiany losowań pozostałych.
- Lampion wisi 0,36 m pod kablem, prześwit 3,5 m zostaje. Kable nie przechodzą przez wykusz.
- Drabiny w grze stoją poza elewacjami z rodzin (pawilon Alchemii, W-3); skan ma to pilnować.
- Pomiar przy klinice: na elewacjach etapu 1 jest 1 zaczep billboardu na w67504364 i 2 na w66330642; neony gry na wysokości: klinika 2,7–3,6 m, Koi 1,9–3,1 m, Pachinko 3,8–5,0 m, Ramen 2,3–3,4 m.

## 6. Etapy

Krakowskie przy klinice nie mieści się w jednym PR: z tabeli plików wychodzi ok. 1 800 linii kodu bez testów, do tego shader. Dlatego P3a dzieli się na trzy.

Każdy etap to osobny PR, niezależna ocena obrazu i kodu, wyłączony do czasu przyjęcia.

| Etap | Zakres | Rozmiar | Warunek |
|---|---|---|---|
| **P3a-1** | ściana i parter: siatka okien, rezerwacje, opaski, parapety, portale, witryny, gzymsy, balkony, wykusze, pilastry na 14 budynkach | M | `?look=` z P1 (commit 509a0d89) |
| **P3a-2** | dach i fabuła: grzebień, szczyt, własne projekty, low, daleki plan | M | P3a-1 |
| **P3a-3** | malunek i mrok: bit w shaderze, sieć, sadza, zacieki, migawka | M | P3a-2 i scalone P1 |
| **P3b** | narzędzie przydziału, reszta wschodniego Krakowskiego, nadbudowy 2077 (`vertical-plan.ts`) w stylu rodzin **jako pierwszy krok, od 9 domów etapu 1** (największa zmiana sylwetki w pomiarze: 16% pikseli z 20 m), zaplecza | M | P3a-3 przyjęte |
| **P3c** | Stare Miasto: Sieć, Ganek, skromny Wielki porządek i Fala, SAKE i DENKI | M | P3b i Brama Krakowska (ADR-0143, P3c-brama) |
| **P3d** | targ i Podzamcze: kamienice, Dom, Hala, Płyta | M | P3b |
| **P3-grunt** | odchudzenie siatki gruntu o co najmniej 100 tys. wierzchołków, bez zmiany obrazu | M | nic; nie blokuje innych etapów |
| **P3e** | zachodnie Krakowskie, Plac Litewski, Niecała, Chopina | M | P3b |
| **P3f** | Czechówka, Podwale, doki | S | P3d |

**P3a, lista budynków** (tylko ściany od Krakowskiego dostają pełny detal; trójkąty bez parteru). Pierwotny przydział powtarzał na północnej pierzei układ Wielki porządek, Kapsuła, Grzebień dwa razy z rzędu, dlatego trzy domy zmieniły rodzinę:
| Id | Strona, x | Front | Co tu jest | Rodzina | Trójk. high/low |
|---|---|---|---|---|---|
| w67499295 | pn. 274 | 8,5 m | kamienica | Kapsuła (wąski front, 4 kondygnacje) | 502/64 |
| w67499280 | pn. 284 | 19,0 m | kamienica | Koronka (najdłuższy front pn.) | 692/58 |
| w67499283 | pn. 300 | 12,4 m | Złoty Cyrulik, Galeria Dawnych Lat | Grzebień | 892/184 |
| w67499274 | pn. 308 | 7,3 m | PACHINKO, Aligator Lody | Wielki porządek, własny | 294/10 |
| w67499276 | pn. 316 | 7,6 m | RAMEN, Kebab Tendencja | Kapsuła, własny | 452/64 |
| w67499277 | pn. 322 | 9,3 m | KLINIKA | Grzebień i sieć, własny | 510/78 |
| w67499278 | pn. 334 | 10,7 m | Sieć Plaster | Fala | 704/118 |
| w67498732 | pn. 360 | 9,8 i 7,2 m | Lewantyński Ruszt, Obrączki i Sygnety | Koronka | 540/90 |
| w67504364 | pd. 273 | 16,2 m | Kongres Burgera | Wielki porządek | 1290/30 |
| w66330642 | pd. 298 | 11,4 m | KUSURI | Koronka, własny | 810/116 |
| w66330644 | pd. 315 | 21,3 m | NEON KOI, Bank Powszedni | Fala, własny | 842/98 |
| w66330638 | pd. 326 | 8,8 m | Hotel Vanilla, Stary Buks Kawa | Wielki porządek, własny | 1422/20 |
| w67498760 | pd. 353 | 18,0 m | Setka Krotek, Srebrna Kropla | Grzebień | 2400/508 |
| r1156579 | pd. 371 | 12,3 m | Cukiernia pod Kopułą | Kapsuła | 908/74 |

Obok zostają bez zmian: kościół Świętego Ducha w66264126, gmach w67498731, zaplecza w67499275, w67499279, w67504353, w67504354, w67504402. Skraje w67499290, w67504361, w67498759 wchodzą w P3b.

**Test przyjęcia każdego etapu:**
1. Bez `?look=elewacje` 0 różnych pikseli na migawkach NPR.
2. Bryły opasek trafiają w okna z maski shadera do 1 cm, na każdym budynku etapu.
3. 0 przecięć z drzwiami, neonami, szyldami, kablami, kładkami; 0 brył z wysięgiem ponad 0,12 m poniżej 2,5 m.
4. Budżety z punktu 4, liczone z włączonymi elewacjami; limit testu miasta bez zmian; wywołania rysowania bez zmian.
5. Każdy próg ma test z obu stron i dwie mutacje (×0,5 i ×3), obie padają; osobne mutacje: przesunięcie siatki okien o 5 cm, wyłączenie rezerwacji neonów, pominięcie sąsiada.
6. Zrzuty przed i po z tych samych kamer i z oczu gracza (1,5 m, 80°), noc w deszczu i dzień, plus low; udział barw przez `pnpm shots:palette`.
7. Różnica jest widoczna: z oczu gracza, wzrok poziomo, nocą i w dzień zmienia się co najmniej 20% pikseli ściany z 5 m i 25% z 10, 20 i 30 m wobec wersji wyłączonej (pełny zestaw w pomiarze bez gry: 45% z 5 m, 37% z 20 m). Opaska nocą co najmniej 1,2 raza jaśniejsza od tynku obok.
8. Niezależny weryfikator ocenia obraz obok wycinka i `rodziny.png`.
Od P3b także: sąsiedzi bez tej samej pary rodzina i układ, na jednej pierzei żaden ciąg trzech rodzin nie powtarza się zaraz po sobie, tabela przydziału zgodna z regułami.

## 7. Czego nie sprawdzono

- Wygląd w grze, liczba klatek, telefon i karta graficzna; migotanie lameli i cienkich żeber w ruchu; cienie księżyca od nowych brył.
- Dokładny koszt dalekiego planu (szacunek bez ograniczeń ok. 15 tys. wierzchołków, stąd limit 12 tys.).
- Koszt bitu +32 i sieci w shaderze; zachowanie kreski na prostokątach odkrywek (próg liczony z kodu `line-art.ts`).
- Czy gracz może przejść na dachy etapu 1 z sąsiedniego dachu; sprawdza budowniczy P3a-2 przed grzebieniem.
- Progi 20%, 25% i 1,2 są propozycją z pomiaru poza grą; pierwszy zrzut z gry może je przesunąć.
- Lampiony, girlandy i kładki poza zakresem etapu 1 tylko z kodu; sufit wysokości kabli po wykuszach nie był oglądany.
- P1 było w trakcie zmian w chwili pisania; nazwy `CityLook` i `toon-rooms.ts` trzeba porównać z wersją scaloną.
- Czy grunt da się odchudzić o 100 tys. wierzchołków bez zmiany obrazu.
- Czas budowy zmierzono na obciążonej maszynie, bez wysłania siatki do karty.


## 8. Zmiany po niezależnej krytyce (22.12)

1. Dopisany parter w każdej rodzinie: z 5–10 m gracz prawie nie widzi pięter, a projekt pomijał parter.
2. Trzy domy zmieniły rodzinę (w67499295, w67499280, w67504364): północna pierzeja powtarzała trójkę rodzin dwa razy z rzędu, a w67499280 z frontem 19 m łamał regułę „Kapsuła dla frontów 7–12 m”.
3. Stare Miasto ma cztery rodziny zamiast dwóch, a kara za powtórkę działa w promieniu 60 m. Tabela powtórek przed i po.
4. Opisane nadbudowy na 9 z 14 domów i skutek dla Koi (taras zamiast dachu spadzistego). Nadbudowy są pierwszym krokiem P3b.
5. Limit 2% światła zgodny z rodzinami: żar tylko na dole szczelin, sieć świeci tylko przy zapalonych oknach; usunięta sprzeczność z zakazem świateł na piętrach.
6. Poprawiona lista miejsc zależnych od bitu +32: `decoded` i `glassFree` go nie czytają.
7. Dopisane pułapki: migotanie nowego gzymsu ze starym, rura neonu, rura spustowa, przęsło za końcem ściany, wykusz bez zapalonych okien.
8. Test miasta liczony także z włączonymi elewacjami; limity etapu i komórki powiększone o parter.
9. P3a podzielone na trzy PR-y. Dodany warunek widocznej różnicy i jasności stiuku.
10. Poprawione liczby: 1211 budynków zamiast 1229, sprzeczny zapis o szczycie i 0,95 m.

Sprawdzone i potwierdzone: 14 identyfikatorów, fronty, kondygnacje i komórka `2:-1`; identyfikatory SAKE, KARAOKE i DENKI wobec `RYNEK_FRONTS`; trafienie w okna; wysokości neonów gry; trójkąty i wierzchołki prototypu; 84 zabytki, w tym 51 na Starym Mieście.
