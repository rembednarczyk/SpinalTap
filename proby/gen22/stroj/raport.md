# Seki: trzy wersje dojrzalszego stroju (22.12)

Katalog: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/`. W repo nic nie zmieniono.
Podstawa: karta `WYMAGANIA.md` i twarz Seki 2 (`seki/po/v2.vrm`). Modele: `A.vrm`, `B.vrm`, `C.vrm`.

## Arkusze

| Plik | Co pokazuje | Źródło obrazu |
|---|---|---|
| `arkusz_glowny.png` | dziś, A, B, C: przód, trzy czwarte, tył, ta sama skala | rysunek z modelu, cieniowanie arkuszowe |
| `arkusz_rozmowa.png` | kadr do pasa obok nowego Moriego | rysunek z modelu |
| `arkusz_porty.png` | kark z bliska | rysunek z modelu |
| `arkusz_gra.png` | dzień i noc | prawdziwy silnik gry |
| `arkusz_ruch.png` | stanie, chód, bieg, kucanie, pistolet, karabin | prawdziwy silnik gry |
| `arkusz_odleglosci.png` | 3, 10, 25 m, dzień i noc | prawdziwy silnik gry |
| `arkusz_ekwipunek.png` | kurtka Hebi, kamizelka, komplet z hełmem i karabinem | prawdziwy silnik gry |
| `arkusz_fpp.png` | rękawy w widoku z oczu | prawdziwy silnik gry |

„Prawdziwy silnik” to kopia strony podglądu w `gra/` z niezmienionym kodem z repo. Seki stoi tam na pustym placu, nie w mieście.

## Wersje

- **A. Ostatni kurs.** Granatowa skórzana kurtka kurierska, koszula z rozpiętym górnym guzikiem, proste płócienne spodnie, buty za kostkę. Z tyłu pomarańczowy pas przez barki i nadpalony znak z paczką. Ślad pasa bezpieczeństwa z przodu, zszyte cięcia na lewym rękawie.
- **B. Pasy z wraku.** Dzianina z podciągniętymi rękawami, szerokie robocze spodnie z wysokim stanem i łatami, szelki z pasów auta spięte z tyłu pomarańczową klamrą, rzemień na lewym nadgarstku, ciężkie buty.
- **C. Kurs dachami.** Krótka żółta kurtka na deszcz, czarny podkoszulek do bioder, wąskie spodnie z nakolannikami, wysokie buty. Kołnierz z tyłu wycięty w V, od niego czarny panel z pomarańczowym zamkiem.

Rekomendacja zostaje przy A: opis przedmiotu „Kurtka Seki” pasuje do niej bez zmian, a znak na plecach wiąże strój z nocą wypadku. C jest najlepiej czytelna z 25 m (ocena okiem). B wymaga nowego opisu przedmiotu.

## Zmierzone

| | Dziś | Seki 2 | A | B | C |
|---|---|---|---|---|---|
| Trójkąty razem | 34 395 | 34 778 | 39 495 | 39 887 | 39 522 |
| Materiały | 17 | 10 | 10 | 10 | 10 |
| Plik, MB | 7,05 | 5,65 | 5,60 | 5,55 | 5,40 |
| Dół góry stroju, m (biodro 0,91, granica 0,76) | | | 0,881 | 1,010 | 0,862 |
| Kołnierz z tyłu, m (granica 1,355) | | | 1,353 | 1,331 | 1,334 |
| Odstęp kołnierza od niższego portu, cm | | | 1,2 | 3,4 | 3,1 |
| Luz tułowia od ciała, mm: mediana / 95 proc. | | | 15,8 / 27,6 | 11,1 / 19,6 | 14,7 / 40,7 |
| Luz rękawa, mm: mediana / 95 proc. | | | 17,7 / 23,1 | 14,1 / 18,1 | 19,6 / 23,0 |

- Wzrost o ok. 4,7 do 5,1 tys. trójkątów względem Seki 2, mimo usunięcia ponad 4 tys. zakrytych trójkątów skóry.
- Miny (mrugnięcie i pięć samogłosek) oraz sprężyny włosów silnik wykrywa we wszystkich trzech plikach. Lista błędów strony jest pusta poza ostrzeżeniami sterownika o odczycie obrazu.

**Karta niespełniona:** luz miał być do ok. 15 mm. Mediana przekracza to w A (tułów i rękaw) i w C (rękaw), a górne 5 procent przekracza we wszystkich.

## Ocenione okiem

- Na 11 kadrach ruchu na wersję nie widać dziur ani skóry przebijającej przez ubranie. To wybrane klatki, bez pomiaru przenikania i bez całych animacji.
- Jasna plamka między nogami w „Bieg, tył” jest też w dzisiejszym modelu; wygląda na dłoń widoczną za udami.
- Porty widać z tyłu w każdej wersji, także w kurtce Hebi i w kamizelce. W silniku gry to dwie ciemne kropki.
- Kurtka Hebi i kamizelka zakładają się na każdy strój, a strój przez nie nie przebija. Czarne kropki na kurtce Hebi są też na dzisiejszej Seki.
- Szelki i klamra B znikają pod kamizelką z przodu i z tyłu.

## Obiegi: co było źle

**A (11 wersji, `obiegi/A_0` do `A_10`)**
- 0: dziury w barkach, krój jak dziecięca kurtka przeciwdeszczowa, zlane nogawki, otarcie jak szarfa.
- 1: buty zlane między nogami, kołnierz koszuli bez rogów, pas na plecach urwany, znak wygląda jak samolot.
- 2: kołnierz kurtki jak kaptur, prosta plama zamiast rogów koszuli.
- 3: kołnierz kurtki jak dwa prostokąty, pas nadal się urywa.
- 4: skóra obojczyka przebija przez kołnierz koszuli.
- 5: biały materiał koszuli przebija przez karczek.
- 6: pierwszy obraz z gry: barwy zbyt nasycone, w widoku z oczu pusty rękaw.
- 7: barwy za ciemne, rękaw nadal poszarpany przy łokciu.
- 8 i 9: domknięcie rękawa w innym odcieniu; dziura w kurtce pod kołnierzem z tyłu.
- 10: wersja końcowa.

**B (8 wersji)**
- 0: szelki sterczą nad barkami, odsłonięty kark z dziurą, zlane buty i nogawki, fałdy kroku zbyt mocne.
- 1: buty nadal złączone, dzianina wystaje falą nad pasek.
- 2: fałdy z tyłu bez oparcia w szwach (poprawione wspólnie), płaskie buty.
- 3: prześwit skóry pod ściągaczem szyi.
- 4 do 6: jak w A: barwy w grze, szelki wchodzą w dzianinę, pusty rękaw z oczu.
- 7: wersja końcowa.

**C (6 wersji)**
- 0: zlane cholewki, spodnie przebijają przez podkoszulek, dół jedną ciemną plamą.
- 1: paski nakolanników rwą się z tyłu, linie kieszeni i błyski skupiają wzrok na kroku.
- 2: zamek na plecach znika w materiale podczas ruchu.
- 3 i 4: barwy w grze, pusty rękaw z oczu.
- 5: wersja końcowa.

## Co nie działa albo nie jest sprawdzone

1. **Łokieć w widoku z oczu.** Przy gardzie z pałką w prawym dolnym rogu widać koniec rękawa: zamknięty, ale ciemniejszy i kanciasty, w A z ząbkiem. Gra tnie rękę przy łokciu; u dzisiejszej gołej ręki końca w kadrze nie widać.
2. **Barwy zależą od dzisiejszego shadera.** Gra odczytuje tekstury ciemniej, więc pliki VRM mają tekstury rozjaśnione (`zloz.py`: `GAM`, `JAS`, dobrane na oko). Po poprawce cieniowania z `cien/` trzeba je złożyć ponownie z `GAM=1`, `JAS=1`. W słońcu barwy są nadal żywsze niż na karcie: granat A idzie w błękit, żółć C w cytrynę.
3. **Drobny detal ginie w grze.** Otarcie pasa, szwy, popękana powłoka i lamówki słabo widać już z 3 m. Kontur gry strzępi krawędzie szelek B i dodaje pojedyncze ciemne kropki na spodniach B i C.
4. **Sylwetka.** Biodra są szersze niż barki w A i B; ciało VRoid zostało bez zmian.
5. **Kurtka Hebi** bywa w podglądzie raz ciemna, raz jasna, zależnie od klatki, także na dzisiejszej Seki. Przyczyny nie ustalono.
6. **Hełm i karabin na plecach** nachodzą na siebie tak samo jak dziś.
7. Nie sprawdzono: miasta, samochodu, siedzenia, płynności i wydajności na prawdziwym sprzęcie, bramek repo ani wczytania zapisu gry.
8. „Kurtka Seki” nie barwi stroju (w `loadout.ts` jej kolor to `null`). Zdjęcie jej w ekwipunku nie zmienia wyglądu, bo kurtka jest częścią modelu, tak jak dziś kamizelka mundurka.
9. Nowy Mori jest szkicem popiersia, więc na arkuszu rozmowy kończy się na piersi.

## Odtworzenie

`bash py.sh obieg.py A 11` składa wersję i jej arkusze robocze, `bash gra/wszystko.sh "dzis A B C"` renderuje w silniku, `bash py.sh arkusze.py glowny` (także `rozmowa`, `porty`, `gra`, `ruch`, `odleglosci`, `ekwipunek`, `fpp`) składa arkusze, `bash py.sh pomiar.py` podaje liczby.

---

# Po poprawkach (22.12)

Podstawa: uwagi dwóch sędziów, każda najpierw sprawdzona na obrazie. Wersje sprzed poprawek (`A.vrm`, `B.vrm`, `C.vrm` i arkusze bez końcówki) zostały bez zmian. Nowe modele: `A_po.vrm`, `B_po.vrm`, `C_po.vrm`. W repo nic nie zmieniono.

## Arkusze po poprawkach

Te same rodzaje co wyżej: `arkusz_glowny_po.png`, `arkusz_rozmowa_po.png`, `arkusz_porty_po.png` (rysunek z modelu) oraz `arkusz_gra_po.png`, `arkusz_ruch_po.png`, `arkusz_odleglosci_po.png`, `arkusz_ekwipunek_po.png`, `arkusz_fpp_po.png` (silnik gry). Dodatkowo `arkusz_przed_po.png`: każda wersja przed i po w silniku gry.

## Co zmienione

**Wspólnie**
- Węższe biodra stroju w A i B (ciało bez zmian).
- Rękaw w widoku z oczu jest przedłużony za łokieć. Przy gardzie z pałką nie widać już jego końca.
- Gładsze wagi w pasie i w kroku. Największe rozciągnięcie krawędzi spodni w kucaniu spadło z 5,5–11,0 do 2,5–3,0 raza.
- Prawy rękaw kończy się 11,5–13 cm od nadgarstka, więc wszczep na przedramieniu jest widoczny.
- Porty na karku nadal odsłonięte.

**A. Ostatni kurs:** krótsza kurtka ze stójką w miejsce kołnierza koszulowego, szary podkoszulek w miejsce koszuli, jedno długie zszyte cięcie na lewym rękawie, jaśniejszy ślad pasa z przodu, większy i czytelny znak paczki z przepaloną częścią, mały drugi znak na lewym ramieniu, pasek zrobiony z pasa auta z pomarańczową klamrą, cieplejsze i jaśniejsze spodnie wpuszczone w sznurowane buty. Granat mniej nasycony (`#23235a` na `#26244c`).

**B. Pasy z wraku:** jeden skośny pas zamiast szelek, klamra przy obojczyku, płaska saszetka kurierska na lędźwiach, luźniejsza i cieplejsza dzianina z granatowymi ściągaczami na wierzchu spodni, węższa nogawka, granatowa łata na lewym kolanie.

**C. Kurs dachami:** piaskowa kurtka w miejsce żółtej (`#94805a`), węższy panel na plecach z lamówką, niższa stójka, łaty na łokciach w tonie kurtki, zamknięte podeszwy, luźniejsze spodnie i podkoszulek, mniej fałd.

## Uwagi odrzucone albo wykonane inaczej

| Uwaga | Co zrobiono | Powód |
|---|---|---|
| B: szelki szersze (sędzia 1) albo węższe i gładkie (sędzia 2) | jeden pas 4,7 cm, gładkie brzegi, strzępiony tylko koniec | uwagi sprzeczne; to szerokość prawdziwego pasa auta |
| B: granatowe spodnie | granat tylko na ściągaczach, łacie i saszetce | granat jest o 6,4 od barwy Tessen (ΔE, CIE76) i zlewa się z asfaltem |
| A: znak 3 cm wyżej (sędzia 1) albo 5 cm w lewo i w dół (sędzia 2) | znak większy i wyżej, drugi na ramieniu | uwagi sprzeczne |
| A: granat o 30 proc. mniej nasycony | zmniejszony częściowo | pełna zmiana zbliża kurtkę do munduru (ΔE 11,0 zamiast 14,7) |
| Policzki, brwi, usta, nos, białko oka | bez zmian | twarz została już przyjęta |
| Lewa kabura wchodzi w rękaw | próba poza repo | poprawka jest w `loadout.ts`; sprawdzona, opis niżej |
| Chowanie dodatków pod kamizelką | bez zmian | wymaga kodu gry |
| Dłoń przebija spodnie w biegu | bez zmian | źródłem jest animacja ręki; dotyczy też dzisiejszej Seki |

## Sprostowanie dawnego raportu

- Raport podawał, że na kadrach ruchu nie widać dziur. Buty C miały otwór w podeszwie i schodziły 2 cm pod ziemię. Teraz są zamknięte i stoją na 0,000 m.
- Jasna plamka w „Bieg, tył” była opisana jako dłoń za udami. Sześć ujęć pokazuje, że palce przechodzą przez spodnie. Rację miał sędzia 1.

## Zmierzone po poprawkach

| | A przed | A po | B przed | B po | C przed | C po |
|---|---|---|---|---|---|---|
| Trójkąty razem | 39 495 | 40 408 | 39 887 | 40 545 | 39 522 | 39 893 |
| Plik, MB | 5,60 | 5,51 | 5,55 | 5,46 | 5,40 | 5,35 |
| Dół góry stroju, m (granica 0,76) | 0,881 | 0,934 | 1,010 | 0,916 | 0,862 | 0,842 |
| Kołnierz z tyłu, m (granica 1,355) | 1,353 | 1,341 | 1,331 | 1,333 | 1,334 | 1,327 |
| Zapas do niższego portu, cm | 1,2 | 2,4 | 3,4 | 3,2 | 3,1 | 3,8 |
| Biodra stroju, cm | 32,6 | 30,8 | 33,5 | 31,2 | 32,6 | 32,4 |
| Luz tułowia, mm: mediana / 95 proc. | 15,8 / 27,6 | 14,5 / 33,3 | 11,1 / 19,6 | 21,9 / 36,0 | 14,7 / 40,7 | 18,4 / 42,2 |
| Luz rękawa, mm: mediana / 95 proc. | 17,7 / 23,1 | 17,0 / 21,3 | 14,1 / 18,1 | 14,5 / 18,6 | 19,6 / 23,0 | 18,0 / 21,4 |

Materiałów jest nadal 10 w każdej wersji (dziś 17), plik dzisiejszej Seki ma 7,05 MB i 34 395 trójkątów.

Kontrast (ΔE, CIE76, mediany z pól na zrzutach silnika na pustym placu; więcej znaczy czytelniej):

| | A przed | A po | B przed | B po | C przed | C po |
|---|---|---|---|---|---|---|
| Dzień 10 m: tors od tła | 25,5 | 22,3 | 7,2 | 27,4 | 46,4 | 25,4 |
| Dzień 10 m: nogi od tła | 3,0 | 11,0 | 13,1 | 13,1 | 9,1 | 7,8 |
| Noc 10 m: tors od tła | 12,7 | 10,3 | 7,9 | 19,8 | 32,0 | 17,9 |
| Noc 10 m: nogi od tła | 2,7 | 8,2 | 9,3 | 9,6 | 5,6 | 2,8 |
| Dzień 25 m: tors od nóg | 29,0 | 28,1 | 9,4 | 40,2 | 51,1 | 36,3 |
| Noc 25 m: tors od nóg | 20,6 | 17,1 | 6,4 | 22,7 | 26,9 | 19,5 |

- A zyskało na nogach, B na całej sylwetce. C straciło część czytelności razem z żółcią; nogi C nocą są bliżej tła niż przedtem.
- Odsetek krawędzi spodni rozciągniętych ponad 1,5 raza w kucaniu zmienił się nierówno: w jednej z dwóch prób mniej, w drugiej więcej. Zniknęły skrajne wartości.

## Ocenione okiem

- A i B wyglądają na strój dorosłej kurierki, bez skojarzenia z mundurkiem. A najmocniej opowiada noc wypadku: pas, znak, zszyte cięcie, klamra.
- B po zmianie najlepiej odcina się od tła z daleka.
- C jest poprawne, ale najmniej własne: z przodu to zwykła piaskowa kurtka robocza.
- W kurtce Hebi i w kamizelce nic nie przebija. Pod kurtką Hebi klamra B nachodzi na jej brzeg, a suwak C pokazuje na plecach dwa małe jasne punkty.

## Co dalej źle

1. **Dłoń przechodzi przez spodnie** w biegu widzianym od tyłu, we wszystkich wersjach i dziś.
2. **Jasne plamy** w kroku i pod udem w biegu i kucaniu. To światło obrysowe shadera; zmniejszone tylko częściowo.
3. **Barwy w słońcu** są żywsze niż na karcie: granat idzie w błękit, dzianina B prawie w biel, piasek C w krem. Zależy to od dzisiejszego shadera (`GAM`, `JAS` w `zloz.py`).
4. **Kontur gry** daje pojedyncze czarne kropki na spodniach i przerywaną linię pod kurtką.
5. **Garda z pałką:** w B i C na rękawie przy krawędzi kadru została cienka biała kreska lub trójkąt.
6. **Luz** nadal przekracza kartę (ok. 15 mm): w B i C mediana tułowia, w A i C mediana rękawa. W B tułów jest luźniejszy celowo.
7. **Kamizelka** barwi rękawy A na zielono i zostawia widoczny kawałek pomarańczowego pasa na plecach.
8. **Błąd światła po zmianie ubrania:** na arkuszu ekwipunku góra C jest prześwietlona. Powtarza się w tym ujęciu, na innych klatkach mają to też dzisiejsza Seki, A i B. Przyczyny nie ustalono; może być po stronie podglądu.
9. Nie sprawdzono: miasta, samochodu, telefonu, wydajności, testów i bramek repo ani całych animacji.

## Koszt przeniesienia do gry

**Wspólny dla każdej wersji**
- Podmiana `packages/app/public/models/seki.vrm`. Razem ze strojem wchodzi twarz Seki 2, więc trzeba powtórzyć `seki-eyes.test.ts` (wysokość oczu).
- `seki-skirt.test.ts` sprawdza nogi w spódnicy, której już nie będzie: do zastąpienia testem spodni. Do powtórzenia także `garment-assets.test.ts` i `model-variants.test.ts`.
- `grab-pose.ts` ma pozę dobraną pod krótką spódnicę: do obejrzenia.
- Lewa kabura w `loadout.ts`: 3,5 cm dalej od biodra. Sprawdzone w kopii strony (`gra/strona_po/build.mjs`, wyniki `gra/wyniki/*_po_kab`): rękojeść pałki leży wtedy na rękawie, wcześniej tkwiła w środku. Trochę odstaje od biodra.
- Jeśli wcześniej wejdzie poprawka cieniowania, modele trzeba złożyć ponownie z `GAM=1`, `JAS=1`.
- Nowa migawka `e2e/npr-perf.spec.ts`, obejrzana przed commitem, i wpis w `changelog.d/`. Format zapisu gry bez zmian.

**Dodatkowo**
- **A: najtaniej.** Opis przedmiotu „Skórzana kurtka z wypalonym logo kuriera” pasuje bez zmian.
- **B: trochę drożej.** Nowy opis „Kurtki Seki” po polsku i angielsku, bo B nie ma kurtki; być może inna nazwa przedmiotu. Saszetka i pas pod kamizelką wymagają decyzji, czy je chować (kod).
- **C: trochę drożej.** Nowy opis po polsku i angielsku. Suwak na plecach trzeba schować pod kurtką Hebi.

Kosztu w godzinach nie podaję, bo nie mam go z czego policzyć.

## Kroki policzalne i ręczne

- **Policzone z wymiarów ciała:** powierzchnia ubrania z odległości od ciała, długości rękawów i nogawek od stawów, wysokość kołnierza od portu, usuwanie zakrytej skóry, wagi kości, przedłużenie rękawa, układ tekstur, redukcja siatki.
- **Ręczne, na oko:** kształt kołnierza i kieszeni, przebieg szwów i fałd, znak, otarcia i łaty, położenie klamry i saszetki, dobór barw.
- **Parametry karty ubrania:** luz tułowia, rękawa i nogawki; wysokość dołu i kołnierza; długość każdego rękawa osobno; szerokość bioder; rodzaj zapięcia; wysokość cholewki; barwa główna, dodatkowa i detalu; lista naszywek z położeniem i rozmiarem; ślady zużycia; warstwa (pod kamizelką czy na wierzchu).

## Rekomendacja

**A.** Najmocniej łączy strój z nocą wypadku, pasuje do istniejącego opisu przedmiotu i jest najtańsza we wdrożeniu. Główna słabość z oceny, zlewające się nogi, jest poprawiona (ΔE od tła z 10 m: 3,0 na 11,0). B jest teraz dobrym drugim wyborem i lepiej widać ją z daleka. C odradzam: po uspokojeniu barwy została najmniej charakterystyczna.

## Obiegi po poprawkach

A: 6, B: 5, C: 5 (`obiegi/*_po_*`). Najważniejsze błędy po drodze: ślad pasa wyglądał jak taśma, znak jak okno (A 1); spodnie przebijały ściągacz (B 1); kołnierz dzianiny wisiał nad dekoltem (B 2); łydka przebijała nogawkę (B 3); przedłużenie rękawa dawało szpice przy karabinie i strzelbie (wszystkie, 2–3).

## Odtworzenie

`bash py.sh obieg_po.py A 7` składa wersję, `bash gra/wszystko_po.sh "A_po B_po C_po"` renderuje w silniku, `bash py.sh arkusze_po.py glowny` (i pozostałe nazwy) składa arkusze, `pomiar_po.py`, `pomiar_po2.py`, `pomiar_po3.py` podają liczby.
