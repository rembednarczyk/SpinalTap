# Nadbudowy 2077: projekt po krytyce (ADR-0143, pierwszy krok P3b)

Arkusze: **noc `ark-noc-po.png` (dziś, projekt, wzór; obowiązuje)**, dzień i sylwetki z 20 i 50 m `ark-po.png`. Nieaktualne: `ark-1.png`, `ark-2.png`, `ark-noc.png`.
Jeden wariant (dawny B). Bryły i wymiary: `szkic4/typy2.mjs`, części: `szkic4/zestaw.mjs`. Kontrole: `szkic4/licz2.mjs`, `szkic4/mierz.py`, `szkic4/rabek4.py`, `szkic4/wzor.py`; kadry: `szkic4/kadry.json`. Zlecenie: `brief-budowa.md`.

## 1. Co jest dziś (pomiar na danych mapy)
- 1229 budynków, 500 ma `rise`, 392 mają nadbudowę na obrazie. W 187 z 392 (48%) warstwa jest szersza od niższej albo wystaje bez podpory. To są „nieforemne nakładki”.
- 108 domów ma `rise` i bryłę zderzeń, a na obrazie nic.
- Bryła zderzeń to cały obrys do dachu + `rise` (`solidTop`, `packages/sim/src/content/lublin/city.ts:159`). Prześwity pod Jarzmem i Akweduktem są tylko obrazem; tego etap nie zmienia.
- Kable dziewiątki kończą się najwyżej 1,02 m pod dachem, więc nowe bryły ich nie ruszają. Od nadbudowy zależą `stackAd`, `dish-big` i sprzęt dachowy.

## 2. Zasady konstrukcji
1. Układ od frontu: u wzdłuż ściany ulicy, v w górę od dachu, w ku ulicy. Prostokąt jest wpisany w obrys, nigdy przycięty.
2. Wszystko, co nośne, to osobny element z nazwą: cokół, słup, rygiel, zastrzał, wspornik, pręt, łuk. Kontrola czyta ich trójkąty, nie deklaracje.
3. Ku ulicy wolno wyjść do 0,95 m i tylko na nazwanej podporze (czoło Nawisu, blok Jarzma, pomost Wodociągu, latarnia Akweduktu, wysunięta kapsuła).
4. Jeden dom: jedna barwa ścian zmieszana z jego tynkiem, stal, jeden akcent z tabeli elewacji. Świeci jedno serce (punkt 8).
5. Osie słupów i okien z przęseł domu, środek na osi frontu.

## 3. Typy
| Typ | n | min. W × D, m | Pomysł i konstrukcja |
|---|---|---|---|
| Arkada | 2–3 | 6 × 6 | galeria kupców na niskim ruszcie; n 3 z oranżerią, n 2 z pergolą; pole arkady to pół przęsła domu |
| Gołębnik | 2–3 | 5 × 5 | poczta kurierska: wieża gniazd na czterech rozstawionych nogach |
| Warsztat | 2–3 | 5 × 5 | przeszklona hala z dachem szedowym i suwnicą przy prawej krawędzi; n 3 stoi na otwartym ruszcie |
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
| w67499280 | Nawis | 947 / 108 / 38 | CEBULARZ 5,4 × 2,7 m między wewnętrznymi zastrzałami |
| w67499274 Pachinko | Gołębnik | 593 / 77 / 28 | mała latarenka #39ff8a, ciepła galeryjka |
| w67499276 Ramen | Warsztat | 493 / 71 / 23 | oś frontu, odchyłka od osi okien do 0,36 m |
| w67499277 Klinika | Arkada, oranżeria | 985 / 70 / 24 | szyld 薬局 z istniejącego atlasu na własnym stelażu, na prawo od oranżerii |
| w67499278 Sieć Plaster, róg | Jarzmo | 802 / 128 / 34 | 4 piętra bloku, reklama z atlasu na boku od strony kliniki |
| w66330644 Neon Koi | Akwedukt | 1388 / 145 / 70 | karp P4 przed ciemnym łukiem, 0,9 m w lewo, talerza brak |
| w66330638 Hotel Vanilla | Kapsuły | 978 / 106 / 34 | bogaty bok od otwartej strony, gładki od Koi |
| w67498760 | Wodociąg | 1218 / 120 / 40 | 2 zbiorniki, na trzecim miejscu talerz |
| r1156579 | Arkada, pergola | 1066 / 88 / 26 | |
| **Razem** | | **8470 / 913 / 317** | dziś 1246 blisko, 200 daleko |

## 5. Reszta miasta (reguły, próba na 500 domach)
Typ wybiera n, wpisany prostokąt W × D i kolejność dzielnicy; kara za ten sam typ u stykającego się sąsiada (obrysy do 0,6 m) i naprzeciwko (do 26 m). Wynik ma być tabelą wygenerowaną, z testem.
Wynik `przydzial2.ts`: taras 100, Warsztat 67, Arkada 62, Kapsuły 62, Nawis 50, Jarzmo 49, Gołębnik 38, Wodociąg 30, osprzęt 24, Akwedukt 18. **Powtórek w 289 parach sąsiadów: 0, naprzeciwko: 0.** Wersja średnia zbudowana na każdym domu: bez podpory 0, wiszących 0, ponad `rise` 0, wysięg ponad 0,95 m 0, najcięższa 144 trójkąty. To wynik wersji sprzed zmiany światła: po niej przebieg na 500 domach nie był powtórzony, sprawdzono tylko dziewięć domów i 19 domów skrajnych (najcięższa średnia 145).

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
| Światło większe niż dziś | Zmienione decyzją z briefu nocnego: serca mają świecić mocniej niż dziś, punkt 8. |
| Dobór typów bez uzasadnienia, jedna farba | Przyjęte. Barwa ściany miesza się z tynkiem domu. |
| Powtórki u sąsiadów | Przyjęte. Sąsiedztwo z obrysów, 0 powtórek. |
| Nadbudowa nie łączy się z domem | Przyjęte: drabiny, piony i rury do gzymsu, klimatyzatory, pranie, ludzie za szkłem. Odrzucone: rury po elewacji (biją się z rezerwacjami `taken.ts`) i zacieki (P3a-3). |
| Szyld KOI, pionowy LUBLIN 2077 | Przyjęte. KOI usunięty, na klinice istniejący 薬局. |
| Wysokość z tolerancją 0,05 m | Przyjęte. Bez tolerancji; wyżej tylko maszty i małe zbiorniki jak dziś. |

## 8. Noc
Jedno serce na dom, reszta bryły w mroku. Światło ma cztery środki, każdy bez zmiany shadera:
1. **Szyba z gradientem**: jaśniejsza u góry, ciemniejsza ku podłodze (barwa na wierzchołkach, 0 dodatkowych trójkątów), szprosy, lampa jako jasny punkt, ludzie w trzech pozach i rośliny. Sąsiednie szyby różnią się barwą, część jest przygaszona albo ciemna.
2. **Poświata**: dodawane trójkąty z jasnym środkiem i brzegiem 0 na ścianie, gzymsie i dachu przy sercu albo szyldzie (186 trójkątów na dziewięć domów).
3. **Zimny rąbek**: na krawędziach pasek 7 cm, na zbiornikach odwrócona powłoka większa o 5 cm, więc linia wypada na sylwetce z każdej strony.
4. **Ciemna szyba**: odbicie nieba zamiast czarnego otworu.

Pomiar (`mierz.py`, ta sama miara co we wzorze, 14 kadrów z ulicy):
| Miara | Wzór | Poprzednio | Teraz |
|---|---|---|---|
| pole świecące domu z sercem, najlepszy kadr | 13–48% | 9–22% | 9–32% (Kapsuły 9, Nawis 10, Gołębnik 13, Arkada z tarasem 14, Akwedukt 20, klinika 26, Warsztat 32) |
| domy ciche | brak | 3,4–4,5% | Jarzmo 3,8%, Wodociąg 2,9% |
| trzy największe plamy | 81–100% | 64–100% | 77–100%, Arkada z tarasem 63% (pięć osobnych łuków) |
| nadbudowy w kadrze, średnio | 1,3% | 0,88% | 0,97% |
| mediana ściany / nieba w kadrze | 31 / 39 | 14–26 / 19–28 | 18–33 / 16–40 |
| barwy ciepłe w sercu | 67–97% | 54–100% | 78–98%, Gołębnik 56% |

Rąbek jaśniejszy od nieba o co najmniej 12: Nawis 86% obwodu, Wodociąg 92%, Jarzmo 72% (przy niebie przyciemnionym do 40%: 87, 93, 77%).

**Tło.** Wieże i niebo szkicu pochodzą teraz z danych gry (P1, `?look=wieze`). Od Krakowskiego na południe wieże stoją ok. 490 m dalej i wypełniają tło Akweduktu i Wodociągu. Na północ najbliższe są ok. 1150 m dalej, z chodnika niskie, więc za kliniką i Nawisem jest głównie niebo. Tego etap nadbudów nie naprawi: megabudowle zostają na miejscu (ADR-0143). Propozycja dla P1b: łuna nad horyzontem × 1,7. Kadry bez niej są w arkuszu, punkt 5.

### Decyzje o uwagach z oceny
| Uwaga | Decyzja |
|---|---|
| Dwa warianty | Zostaje dawny B, przełącznika wariantu nie ma. |
| Puste niebo za bryłami | Częściowo. Prawdziwe wieże gry i reklama na boku Jarzma jako plan pośredni. Odrzucone: przesuwanie wież (ADR-0143) i billboard ponad `rise` (warunek 4). Północ zależy od łuny P1b. |
| Ściana tak jasna jak niebo | Przyjęte. Mediany wyżej, rąbek na trzech najciemniejszych bryłach. |
| Rąbek w środku walca | Przyjęte. Odwrócona powłoka. |
| Nawis: równa listwa | Przyjęte. Osiem kwater różnej szerokości, dwie ciemne, jedna zimna; niżej jedna klatka schodowa. |
| Płaskie szyby, kanciaste łuki | Przyjęte. Gradient, szprosy, lampy, łuk z 6 odcinków. |
| Ludzie jak pionki | Przyjęte. Trzy pozy, 13 trójkątów każda. |
| Oranżeria zasłonięta szyldem, zbyt równa | Przyjęte. Szyld obok, kwatery miodowe, kremowe, różowa, cyjanowa i brudne. Odrzucone: oranżeria na kolejnych dachach (sąsiedzi mają mieć różne typy). |
| Arkada: małe łuki | Przyjęte. Pięć z sześciu łuków świeci, każdy w innym odcieniu. Odrzucone: przygaszenie wieżowca obok, bo to dzisiejsza bryła spoza dziewiątki. |
| Warsztat: suwnica na szybach | Przyjęte. Przeszklona hala, suwnica przy krawędzi. |
| Gołębnik ucięty w kadrze | Przyjęte. Kamera obrócona, także w rzędzie „dziś”; podpisy nad obrazami. |
| Pastelowe elewacje konkurują z sercami | Częściowo. Piętra przyciemnione w szkicu; w grze robi to P1b. |
| Brak poświaty | Przyjęte (środek 2). |
| Akwedukt: trzy konkurujące akcenty | Przyjęte. Witraż ciemniejszy, neon słabszy, sala najjaśniejsza, karp 0,9 m w lewo. Karp dalej zasłania część lewego łuku. |
| Kapsuły: plansze i girlanda | Przyjęte. Wnętrza, odbicia w ciemnych, kabel zdjęty ze szkicu. |
| Czarna plama spod pomostu | Częściowo. Dwie lampy, światło na nogach i dachu. Spód poza lampami jest dalej ciemny, bo dom jest cichy. |
| Wersja średnia zbyt uboga | Przyjęte. Galeryjka, barwne szyby, łuki sali, witraż ze szprosami. |
| Za mało światła wobec wzoru | Częściowo: 0,97% wobec 1,3%. Serca stoją stromo nad chodnikiem; więcej dałoby dopiero rozświetlenie ścian, a to łamie „mrok 2”. |

## 9. Wyniki kontroli szkicu
- Dziewięć domów, pełna i średnia: bez podpory 0 z 14 382 próbek w pełnej, wiszących 0, ponad `rise` 0, poza obrysem 0. Domy skrajne: bez podpory 0, ponad `rise` 0; w najmniejszym Wodociągu (4,8 × 5 m) poświata na dachu wychodzi 2 cm za obrys, w budowie przyciąć.
- Akwedukt skrajny (n 8, 20 m) ma w wersji pełnej 1416 trójkątów, Kapsuły n 6 i Wodociąg n 5 na 18 m też przekraczają 1400. Limit 1400 dotyczy dziewiątki; reszta miasta dostaje wersję średnią.
- **Kontrola podpory ma luki** (próba na `szkic2`, po zmianie światła niepowtórzona). Usunięcie całego rodzaju elementów nie zapala jej dla: dźwigarów, kratownicy i zastrzałów Jarzma, wielkich wsporników Akweduktu, słupów regału, wsporników Wodociągu i r1156579. Pojedynczy zastrzał Nawisu łapie w 2 z 4 przypadków. Budowa musi dodać kontrolę wolnego końca belki (`brief-budowa.md`, krok 2).
- **Warstwy wzoru i sylwetki** (moja ocena z `ark-po.png`): strona północna 6 z 6, Neon Koi 5 z 6, dach w67498760 6 z 6, kadr `dachy` 4 z 6; z 50 m odróżniam 9 z 9 domów, z 20 m 8 z 9.

## 10. Czego nie sprawdzono
Niczego nie uruchomiono w grze. Szkic ma własny renderer, umowne światło, poświatę obrazu i kable, a karp to bryła zastępcza. Dane wież są z gałęzi P1, ich mgła i jasność są odtworzone. Deszczu i telefonu nie sprawdzono. Wierzchołki są szacunkiem. Miejsca na talerz „za nadbudową” policzono z wymiarów, bez ustawiania. Noc powinien ocenić ktoś niezależny.
