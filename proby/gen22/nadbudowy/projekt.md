# Nadbudowy 2077: projekt po krytyce (ADR-0143, pierwszy krok P3b)

Arkusz: `ark-po.png` (dziś i projekt: noc i dzień z ulicy, z dachu, typy z bliska, sylwetki, domy skrajne). Poprzednie arkusze `ark-1.png` i `ark-2.png` są nieaktualne.
Bryły i wymiary: `szkic2/typy2.mjs`, części: `szkic2/zestaw.mjs`. Kontrole: `szkic2/licz2.mjs`, `szkic2/mutacje.mjs`, `szkic2/swiatlo.py`, `przydzial2.ts`. Zlecenie: `brief-budowa.md`.

## 1. Co jest dziś (pomiar na danych mapy)
- 1229 budynków, 500 ma `rise`, 392 mają nadbudowę na obrazie. W 187 z 392 (48%) warstwa jest szersza od niższej albo wystaje bez podpory. To są „nieforemne nakładki”.
- 108 domów ma `rise` i bryłę zderzeń, a na obrazie nic.
- Bryła zderzeń to cały obrys do dachu + `rise` (`solidTop`, `packages/sim/src/content/lublin/city.ts:159`). Prześwity pod Jarzmem i Akweduktem są tylko obrazem; tego etap nie zmienia.
- Kable dziewiątki kończą się najwyżej 1,02 m pod dachem, więc nowe bryły ich nie ruszają. Od nadbudowy zależą `stackAd`, `dish-big` i sprzęt dachowy.

## 2. Zasady konstrukcji
1. Układ od frontu: u wzdłuż ściany ulicy, v w górę od dachu, w ku ulicy. Prostokąt jest wpisany w obrys, nigdy przycięty.
2. Wszystko, co nośne, to osobny element z nazwą: cokół, słup, rygiel, zastrzał, wspornik, pręt, łuk. Kontrola czyta ich trójkąty, nie deklaracje.
3. Ku ulicy wolno wyjść do 0,95 m i tylko na nazwanej podporze (czoło Nawisu, blok Jarzma, pomost Wodociągu, latarnia Akweduktu, wysunięta kapsuła).
4. Jeden dom: jedna barwa ścian zmieszana z jego tynkiem, stal, jeden akcent z tabeli elewacji. Świeci jeden motyw.
5. Osie słupów i okien z przęseł domu, środek na osi frontu.

## 3. Typy
| Typ | n | min. W × D, m | Pomysł i konstrukcja |
|---|---|---|---|
| Arkada | 2–3 | 6 × 6 | galeria kupców na niskim ruszcie; n 3 z oranżerią, n 2 z pergolą; pole arkady to pół przęsła domu |
| Gołębnik | 2–3 | 5 × 5 | poczta kurierska: wieża gniazd na czterech rozstawionych nogach |
| Warsztat | 2–3 | 5 × 5 | hala z dachem szedowym i suwnicą nad ulicą; n 3 stoi na otwartym ruszcie |
| Kapsuły | 2–6 | 5 × 4 | regał hotelowy: rząd na kondygnację, pusta klatka w górnym rogu, jedna kapsuła wysunięta |
| Nawis | 4–6 | 11 × 8 | odwrócone schody: piętro na kondygnację, każde bliżej ulicy, zastrzały dokładnie pod krawędziami |
| Jarzmo | 4–8 | 8,5 × 7 | brama na czterech słupach, blok wisi na prętach, pod nim co najmniej 3 m powietrza |
| Akwedukt | 6–8 | 13 × 8 | sala na łukach z czterech stron; nad ulicę wychodzi okrągła latarnia obrad na wspornikach |
| Wodociąg | 3–8 | 4,6 × 4,6 | 1–3 zbiorniki do 7,4 m, wyżej rosną nogi; ratuje wąskie wysokie domy |
| Taras | 1 | 5 × 3,4 | pergola, zieleń, lampion |

Mniejsze domy dostają sam osprzęt (maszt, zbiornik, skrzynki).

## 4. Dziewięć domów (tabela ręczna)
Dobór: nośny motyw domu z ADR-0143, szerokość frontu, inny typ po każdej stronie. Trójkąty: pełna / średnia / daleka.

| Dom | Typ | Trójkąty | Uwagi |
|---|---|---|---|
| w67499280 | Nawis | 840 / 108 / 38 | CEBULARZ 5,4 × 2,7 m między wewnętrznymi zastrzałami |
| w67499274 Pachinko | Gołębnik | 526 / 74 / 28 | latarenka #39ff8a |
| w67499276 Ramen | Warsztat | 428 / 68 / 23 | oś frontu, odchyłka od osi okien do 0,36 m |
| w67499277 Klinika | Arkada, oranżeria | 918 / 66 / 24 | pionowy szyld 薬局 z istniejącego atlasu |
| w67499278 Sieć Plaster, róg | Jarzmo | 746 / 124 / 34 | 4 piętra bloku |
| w66330644 Neon Koi | Akwedukt | 1340 / 138 / 70 | karp P4 przed ciemnym łukiem, talerza brak |
| w66330638 Hotel Vanilla | Kapsuły | 880 / 106 / 34 | bogaty bok od otwartej strony, gładki od Koi |
| w67498760 | Wodociąg | 1312 / 118 / 40 | 2 zbiorniki, na trzecim miejscu talerz |
| r1156579 | Arkada, pergola | 1110 / 88 / 26 | |
| **Razem** | | **8100 / 890 / 317** | dziś 1246 blisko, 200 daleko |

## 5. Reszta miasta (reguły, próba na 500 domach)
Typ wybiera n, wpisany prostokąt W × D i kolejność dzielnicy; kara za ten sam typ u stykającego się sąsiada (obrysy do 0,6 m) i naprzeciwko (do 26 m). Wynik ma być tabelą wygenerowaną, z testem.
Wynik `przydzial2.ts`: taras 100, Warsztat 67, Arkada 62, Kapsuły 62, Nawis 50, Jarzmo 49, Gołębnik 38, Wodociąg 30, osprzęt 24, Akwedukt 18. **Powtórek w 289 parach sąsiadów: 0, naprzeciwko: 0.** Wersja średnia zbudowana na każdym domu: bez podpory 0, wiszących 0, ponad `rise` 0, wysięg ponad 0,95 m 0, najcięższa 144 trójkąty.

## 6. Szczegółowość i trzy budżety
Trzy poziomy: pełna (tylko dziewięć domów, komputer), **średnia do 145** (reszta miasta i telefon), daleka do 70. Wierzchołki szacuję na 2 na trójkąt.

| Budżet | Dziś | Po całym mieście | Zapas |
|---|---|---|---|
| test miasta, kamera (0,0): 93 domy blisko, 500 daleko | 18,8 + 15,2 tys. wierzch. | ok. 18,9 + 26,9 tys. (**+12 tys.**) | 32 830, wspólny z resztą P3 |
| komórka kliniki 2:-1 (17 domów) | 3,4 tys. wierzch. | ok. 19,6 tys. (+16 tys., ok. 0,9 MB) | poza testem (0,0), zmierzyć w grze |
| telefon low | 1,429 z 1,47 mln trójkątów | blisko bez zmian, daleko do +6 tys. | 41 tys. |

Sam etap za `?look=elewacje` (dziewięć domów) nie zmienia domyślnego obrazu ani testu (0,0).

## 7. Odpowiedź na krytykę
| Uwaga | Decyzja |
|---|---|
| Typy działały tylko dla jednego n | Przyjęte. Wzory dla zakresów, sprawdzone i narysowane na krańcach (`ark-po.png`, punkt 6). Akwedukt od n 6, Kapsuły do n 6. |
| Za dużo wersji i brak prawdziwej średniej | Przyjęte. Trzy poziomy, średnia zbudowana dla wszystkich typów. |
| Budżet liczony jedną liczbą | Przyjęte. Trzy liczby powyżej. Odrzucone: bogatsza wersja poza komórkami testu. Miasto z dwiema jakościami trudniej utrzymać; wrócić po pomiarze w grze. |
| Masa nie ciąży nad ulicą | Przyjęte. Wysięg 0,84–0,95 m w Nawisie, Jarzmie, Wodociągu, Akwedukcie i Kapsułach. Gzyms nad księżycem Koi odrzucony: z chodnika zasłaniałby okno, dlatego okno wyszło nad ulicę. |
| Zastrzały Nawisu mijały piętra | Przyjęte. Nachylenie zastrzału równa się nachyleniu krawędzi, pod każdym piętrem podciąg. |
| Kontrola podpory wierzyła deklaracjom | Przyjęte. Liczy z trójkątów: pion 0,1 m, podpora do 1,6 m od każdej próbki, droga do dachu, rozpiętość belki do 8,1 m. |
| Kapsuły: zła strona, płaski bok | Przyjęte. |
| Talerz na Koi i na Wodociągu | Przyjęte. Miejsc na talerz w mieście: 136 dziś, 23 na dachach nadbudów i do 62 na dachu domu za nadbudową albo na pomoście. |
| Obwiednia i rysunek pomieszane | Przyjęte. Obwiednia (dach, talerz, reklama) osobno od rysunku; `stackTiers` w tym etapie bez zmian. |
| Kadry sztuczne, warstwy liczone z drona | Przyjęte. Kadry 80° z oczu gracza, w tym 0° i 15°. |
| Koi: karp, oranżeria, różowa bryła | Przyjęte. Łuki cofnięte do 3 m, oranżeria usunięta, bryła brązowa, róż tylko w neonie i oknie. |
| Światło większe niż dziś | Przyjęte. Pomiar w punkcie 8. |
| Dobór typów bez uzasadnienia, jedna farba | Przyjęte. Barwa ściany miesza się z tynkiem domu. |
| Powtórki u sąsiadów | Przyjęte. Sąsiedztwo z obrysów, 0 powtórek. |
| Nadbudowa nie łączy się z domem | Przyjęte: drabiny, piony i rury do gzymsu, klimatyzatory, pranie, ludzie za szkłem. Odrzucone: rury po elewacji (biją się z rezerwacjami `taken.ts`) i zacieki (P3a-3). |
| Szyld KOI, pionowy LUBLIN 2077 | Przyjęte. KOI usunięty, na klinice istniejący 薬局. |
| Wysokość z tolerancją 0,05 m | Przyjęte. Bez tolerancji; wyżej tylko maszty i małe zbiorniki jak dziś. |

## 8. Wyniki kontroli szkicu
- Dziewięć domów, wersje pełna i średnia: bez podpory 0 z 14 293 próbek w pełnej, wiszących 0, poza obrysem 0 (tolerancja 2 cm), ponad `rise` 0. Domy skrajne: to samo.
- **Kontrola podpory ma luki.** Usunięcie całego rodzaju elementów nie zapala jej dla: dźwigarów, kratownicy i zastrzałów Jarzma, wielkich wsporników Akweduktu, słupów regału, wsporników Wodociągu i r1156579. Pojedynczy zastrzał Nawisu łapie w 2 z 4 przypadków. Budowa musi dodać kontrolę wolnego końca belki (`brief-budowa.md`, krok 2).
- **Światło**, 15 kadrów nocnych: piksele świecące dzięki nadbudowom średnio 0,33% dziś, 0,23% w projekcie. W 7 kadrach jest ich więcej (gołębnik i oranżeria z bliska, latarnia Koi, dach przy Pachinko). Średnia jasność kadrów spada.
- **Warstwy wzoru** (moja ocena): strona północna 6 z 6, Neon Koi 5 z 6, dach w67498760 6 z 6, kadr `dachy` 4 z 6 (bez kabli i gzymsu). Kamera pozioma z chodnika widzi 3 z 6: nadbudowy zaczynają się ok. 15° w górę.
- **Sylwetki** (moja ocena): z 50 m odróżniam 9 z 9, z 20 m 8 z 9 (słabsze Kapsuły).

## 9. Czego nie sprawdzono
Niczego nie uruchomiono w grze: szkic ma własny renderer, umowne światło i kable, karp to bryła zastępcza. Wierzchołki są szacunkiem. Tabela miasta nie uwzględnia rodziny elewacji poza dziewiątką. Miejsca na talerz „za nadbudową” policzono z wymiarów, bez ustawiania. Sylwetki i warstwy powinien ocenić ktoś niezależny.
