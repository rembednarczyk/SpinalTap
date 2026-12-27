# Próba: jedna proteza ręki w czterech poziomach zamożności (22.12)
Zgoda użytkownika 22.12. Lewa ręka na `ganger.vrm`, projekt z `projekt.md`. W repo i w katalogu `modyfikacje` nic nie zmieniłem, pracowałem na kopii skryptów.

**Stan na dziś jest w części 2 na końcu (arkusze 5–10). Część 1 poniżej opisuje wersję sprzed oceny na ślepo: arkusze 1–4.**

# Część 1: wersja oceniona na ślepo
## Do obejrzenia (w tym katalogu)
- `arkusz-1.png`: cztery poziomy obok siebie, cała postać i zbliżenie ręki. `arkusz-2.png`: styk ze skórą, łokieć, dłoń, łokieć 90 stopni.
- `arkusz-3.png`: 3, 10 i 25 m w polu widzenia gry, ze zdrową ręką i szarością. `arkusz-4.png`: to samo z pasującym ubraniem i postawą.
- `slepo-1/`: 20 obrazów bez podpisów (P, R, S, T × cała, bliska, 3, 10, 25 m). Klucz w `klucz-1.txt`. Pierwsze losowanie dało kolejność 1-2-3-4, więc rosnącą i malejącą wykluczyłem i wylosowałem ponownie. Oceniający nie może widzieć arkuszy ani klucza.
- `obiegi/`: sześć obiegów (obrazy i kopie skryptów `kod1`–`kod6`).

## Jak zbudowane
- `parametry.py`: 25 parametrów kształtu i wykończenia oraz paleta, każdy z czterema wartościami. `proteza.py`: jedna funkcja dla wszystkich poziomów. `atlas.py`: rysowany kodem atlas z tego samego zestawu.
- Parametryzacja jest niepełna: rodzaj styku, szerokość szpary i rodzaj oznaczenia są wpisane w tabelę, ale kod ich nie czyta. Styk, oznaczenia i część wymiarów wybiera numer poziomu (warunki `lv ==`). Do generatora trzeba to przenieść do parametrów; szpar 4–9, 3 i 1,5 mm z projektu nie odtworzyłem.
- Wspólne: płaszczyzna cięcia barku, osie w kościach, rdzeń, siłowniki, widelec, szkielet dłoni. Osłony liczą się z obrysu zdrowej ręki tego modelu (promienie na siatkę) i odsunięcia z parametru.
- **Poziom 4 idzie inną drogą:** bierze siatkę zdrowej ręki z jej wagami, dostaje nowe UV, a rdzenia nie ma. Wspólne ma tylko cięcie i kości, więc „jedna część, cztery wersje” jest prawdą w pełni dla poziomów 1–3.
- Ciało, poza, światło, kadr i szary podkoszulek są w arkuszach 1–3 identyczne.

## Zmierzone: koszt
| poziom | trójkąty protezy (limit z projektu) | cała postać | PNG atlasu | GLB protezy ze szkieletem |
|---|---|---|---|---|
| 1 z odzysku | 5 454 (5 500) | 18 186 | 109 KB | 566 KB |
| 2 seryjna | 4 692 (4 900) | 17 424 | 86 KB | 466 KB |
| 3 służbowa | 3 992 (4 000) | 16 724 | 41 KB | 395 KB |
| 4 na miarę | 2 039 (2 500) | 14 771 | 38 KB | 158 KB |
- Materiał: 1 na protezę; cała postać ma dalej 17 (reszta z VRoid i ubrania próby).
- Pamięć tekstury (z obliczenia, RGBA z mipmapami): atlas 1024 px to 5,3 MB, cztery osobne 21,3 MB. W 512 px różnica z 3 m to 2–38 pikseli, w zbliżeniu do 625 z 365 tys. Cztery wersje zmieszczą się więc w jednym atlasie 1024 (5,3 MB, wspólny materiał); samego połączenia nie zrobiłem.
- Czas przy obciążonej maszynie: budowa 0,7–1,9 s, widok 480 × 960 ok. 5 s, wszystkie widoki jednego poziomu ok. 25–40 s. Skróty siatki i wag takie same w osobnych procesach.

## Zmierzone: przenikanie (pary części, które przecinają się w pozie, a w spoczynku nie)
- **Łokieć 90 stopni:** osłony ramienia i przedramienia nie dotykają się w żadnym poziomie. Największa nowa głębokość to 0,6 mm (sąsiednie palce, poziom 3); poziomy 1 i 2 poniżej 0,1 mm. W poziomie 3 bęben łokcia celowo wchodzi w osłonę ramienia (7,5 mm, tak samo przy ręce prostej).
- Poziom 4 to jedna miękka siatka: przy 90 stopniach 20 nowych par trójkątów przecinających się w rękawie, przy ręce opuszczonej 15. Nie sprawdzałem, które z nich leżą w łokciu.
- 110 stopni: osłony wchodzą w siebie w poziomie 2 (do 7,5 mm) i 3 (do 5,8 mm); 125 stopni: do 13,9 i 11,4 mm. Bezpieczny zakres potwierdzony pomiarem to 90. Głębokości dla otwartych skorup mogą być zawyżone.
- Ręka opuszczona o 75 stopni: osłona ramienia wchodzi w tułów i koszulkę do 17–19 mm, poziom 4 do 15 mm. Dlatego poza próby ma 62 stopnie. W grze potrzebny ogranicznik albo węższa osłona od wewnątrz.
- Pierwszy pomiar i widok z tyłu wykryły kabel poziomu 2 przechodzący przez staw. Dwie zmiany trasy nie pomogły, kabel usunąłem.

## Zmierzone: widoczność (piksele inne niż przy zdrowej ręce, różnica ponad 10 w Lab / średnia różnica)
| odległość | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| 3 m | 10 731 / 52 | 7 068 / 41 | 9 606 / 55 | 976 / 35 |
| 10 m | 791 / 46 | 466 / 39 | 695 / 47 | 102 / 23 |
| 25 m | 112 / 29 | 55 / 28 | 98 / 32 | 19 / 21 |

## Ocena okiem (autor zna odpowiedzi, rozstrzyga test na ślepo)
- **3 m:** wszystkie cztery wyraźnie różne. Poziom 4 zdradzają opaska, błysk, linia w łokciu i nadgarstku; ktoś bez wskazówki może uznać go za zdrową rękę z biżuterią.
- **10 m:** 1, 2 i 3 czytelne (cienkie ramię z grubym przedramieniem, dwa jasne bloki, granat z białym pasem). Poziom 4 to zdrowa ręka z plamką złota.
- **25 m:** widać „ciemna ręka” (1 i 3) albo „jasna ręka” (2 i 4). 1 od 3 odróżnia pomarańczowa taśma i biały pas po kilka pikseli, 2 od 4 ciemny łokieć.
- **Z ubraniem i postawą** wszystkie cztery typy rozróżniam także z 25 m. Różnicę niesie wtedy ubranie, więc z daleka zamożność powinna wynikać z niego.
- Ryzyko: granat ze świecącym paskiem może wyglądać drożej niż złota opaska. To sprawdza kolejność w teście na ślepo.

## Zmiany wobec projektu
- Siłowniki ramienia przesunięte z wewnętrznej strony na wewnętrzno-przednią (w pierwszym obiegu zasłaniał je rdzeń) i skrócone przy barku. Przez to luz do zdrowej ręki z projektu trzeba tam policzyć od nowa.
- Poziom 2 bez kabla. Poziom 3 dostał drugi biały pas 10 mm przy nadgarstku. Opaska poziomu 4 ma otwory narysowane w teksturze, bo ażur z rurek czytał się jako czarna kreska. Doszedł cienki szew w łokciu.

## Co się nie udało i czego nie sprawdzono
- Twarz, wiek i proporcje zostały z VRoid, a dłoń poziomów 1–3 jest pudełkowata w porównaniu ze zdrową ręką. Błysk poziomu 4 załamuje się w zgiętym łokciu.
- Ubrania z arkusza 4 są robocze: płaskie kolory, stopień w talii płaszcza, postrzępiona pacha i lamówka poziomu 4. Ich przenikania i kosztu materiałów nie mierzyłem.
- Ciemne plamki cienia na koszulce są we wszystkich poziomach takie same i pochodzą z siatki ciała.
- Nie sprawdzono: Babylon i światła gry, noc, deszcz, animacje, inne ciało niż `ganger`, rękaw na protezie, broń w lewej dłoni.

# Część 2: ocena na ślepo, poprawki i wnioski (22.12)
## Trafność przed poprawkami
Dwie oceny obrazów bez podpisów, od najbiedniejszej do najbogatszej. Klucz: S = 1, P = 2, R = 3, T = 4. Obie podały S, P, R, T na każdej odległości.

| odległość | sędzia 1: miejsca / pary | sędzia 2: miejsca / pary | co z tego sędziowie sami oznaczyli jako zgadywane |
|---|---|---|---|
| 25 m | 4 z 4 / 6 z 6 | 4 z 4 / 6 z 6 | obaj: P przed R oraz T na górze |
| 10 m | 4 z 4 / 6 z 6 | 4 z 4 / 6 z 6 | sędzia 1: P przed R; sędzia 2: T umiarkowanie pewne |
| 3 m | 4 z 4 / 6 z 6 | 4 z 4 / 6 z 6 | para P i R najmniej pewna (sędzia 1: ok. 70 %) |
| z bliska | 4 z 4 / 6 z 6 | 4 z 4 / 6 z 6 | jak z 3 m |

Wynik jest pełny, ale mówi mniej, niż wygląda:
- Losowe ustawienie trafia całą kolejność raz na 24. Cztery odległości to te same cztery ręce, więc nie jest to osiem niezależnych potwierdzeń.
- Sędziowie wiedzieli z polecenia, że każdy ma protezę. Obaj napisali, że bez tego z 25 m wzięliby poziom 4 za zdrową osobę.
- Spisywali oceny po obejrzeniu wszystkich odległości albo porównywali postacie obok siebie. W grze gracz widzi jedną osobę.
- Zadanie mierzyło kolejność. Nie sprawdziło, czy ktoś widzący jedną postać nazwie jej poziom.

**Nowe arkusze (5–10) nie przeszły ponownej oceny na ślepo.** Wszystko, co niżej o ich czytelności, to pomiar pikseli albo ocena autora, który zna odpowiedzi.

## Co zmieniono (trzy obiegi, kopie kodu `obiegi/kod7`–`kod9`, sprzed poprawek `obiegi/kod6-pelny`)
| poziom | zmiana |
|---|---|
| 1 z odzysku | jedna płyta dłoni z innej protezy, brak dwóch członów małego palca, stalowe cięgno i czerwony przewód do gołych palców, zdarta farba, smar przy nadgarstku, rozdarta taśma, taśma na przewodzie, rdza na szkielecie, cena „214 zł” widoczna w całości |
| 2 seryjna | matowy szary plastik zamiast kremowego, pomarańczowy naramiennik, pożółkła wymieniona płyta przedramienia, odpryski, chudszy odsłonięty łokieć (szczelina 62 → 84 mm) i nadgarstek (14 → 30 mm), prawdziwa szczelina między płytami |
| 3 służbowa | większy zamknięty bark, jaśniejszy granat, pas z numerem 45 → 62 mm, większa świecąca kreska, płyta łokcia na widocznej osi, węższa dłoń z osłoną kłykci |
| 4 na miarę | chłodna porcelana, złota obręcz 24 → 40 mm (pod pachą węższa, bez poszarpania), druga obręcz 38 mm na przedramieniu, złota oś w łokciu, linie w łokciu, nadgarstku i palcach, inkrustacja, lekko wysklepione mięśnie; odblask wynika z kształtu, a nie z narysowanego pasa |
| wspólne, z `modyfikacje/v2` | siłownik przechodzący przez łokieć na dwóch kościach pomocniczych (1 i 2), dłoń z płyt zwężona do nadgarstka z nasadą kciuka, chłodny kolor cienia. Usunięte siłowniki, które niczego nie poruszały |

Nowe arkusze: `arkusz-5.png` cztery poziomy obok siebie, `arkusz-6.png` zbliżenia i tył, `arkusz-7.png` odległości, `arkusz-8.png` ubranie z protezą i bez, `arkusz-9.png` przed i po, `arkusz-10.png` dwa wykończenia poziomu 4. Kod: `arkusze2.py`, liczby: `tmp/liczby-po.txt`. Arkusze 1–4 bez zmian (sumy sprawdzone).

**Do rozstrzygnięcia przez użytkownika:** sędziowie chcieli, żeby poziom 4 było widać z daleka. Słowa użytkownika mówią o wszczepach „lepiej wkomponowanych”. Porcelana jest wkomponowana kształtem, ale nie kolorem. Dlatego wersja w kolorze skóry została jako wariant tego samego poziomu (`arkusz-10.png`). Propozycja: porcelana dla kogoś, kto chce pokazać majątek, kolor skóry dla kogoś, kto wszczep ukrywa.

## Zmierzone: piksele inne niż przy zdrowej ręce (różnica ponad 10 w Lab), przed → po
| odległość | 1 | 2 | 3 | 4 porcelana | 4 w kolorze skóry |
|---|---|---|---|---|---|
| 3 m | 10 731 → 10 617 | 7 068 → 9 166 | 9 606 → 10 113 | 976 → 7 468 | 1 000 |
| 10 m | 791 → 784 | 466 → 619 | 695 → 718 | 102 → 524 | 109 |
| 25 m | 112 → 110 | 55 → 73 | 98 → 104 | 19 → 45 | 20 |

Para 2 i 3 z 25 m: 81 pikseli i średnia różnica 22,7 przed, 72 i 23,0 po. **Liczbowo ta para nie jest lepiej rozdzielona z 25 m**; zmieniło się to, co niesie różnicę (pomarańczowy bark kontra niebieski). Czy to pomaga, pokaże dopiero nowa ocena na ślepo.

## Co widać z jakiej odległości (ocena okiem autora, wersja po poprawkach)
- **Z bliska i 3 m:** wszystko: materiał, naprawy, numer, marka „N” i „NR-3”, inkrustacja, obręcze. „NEUROTEK” z 3 m jest na granicy odczytu, kodu i „SR 88/2” odczytać się nie da.
- **10 m:** 1 chude ciemne ramię, grube przedramię i pętla przewodów; 2 pomarańczowy bark i szare bloki z przerwą w łokciu; 3 niebieska ręka, biały pas, świecąca kreska; 4 biała ręka ze złotą plamą na barku. Poziom 4 w kolorze skóry wygląda jak zdrowa ręka.
- **25 m:** 1 ciemna, przerywana sylwetka; 2 kilka pomarańczowych pikseli na barku; 3 niebieski bark i słaba poświata; 4 kilka białych i złotych pikseli w górze ramienia. Przedramię w każdym poziomie ginie w konturze gry (6 mm z każdej strony), więc znak rozpoznawczy na 25 m musi leżeć na barku.
- W odcieniach szarości z 10 m poziom 4 różni się od zdrowej ręki tylko obręczą: porcelana i skóra mają podobną jasność.

## Ile daje samo ubranie i postawa
Zmierzone przez założenie tych samych czterech strojów i póz na postać ze zdrową ręką (`arkusz-8.png`, wiersze „samo ubranie”). Podane piksele różniące dwa poziomy, od najmniejszej do największej pary:

| odległość | sama proteza (szary podkoszulek) | samo ubranie i postawa | ubranie, postawa i proteza |
|---|---|---|---|
| 3 m | 8 532–10 691 | 81 327–98 530 | 85 887–98 981 |
| 10 m | 558–793 | 6 929–8 297 | 7 182–8 300 |
| 25 m | 67–102 | 1 052–1 225 | 1 055–1 214 |

- Z 25 m ubranie i postawa zmieniają ponad dziesięć razy więcej pikseli niż proteza. Część tej przewagi robi sama zmiana pozy, która przesuwa całą sylwetkę. Liczba pikseli nie mierzy też, czy widz odczyta zamożność.
- Okiem: z 25 m cztery typy rozróżniam po samym ubraniu, a dołożenie protezy prawie nic nie zmienia. Z 10 m proteza dodaje informację, której ubranie nie ma. Z 3 m niesie najwięcej szczegółów.
- Wniosek: do 10 m może mówić proteza, dalej musi mówić ubranie i postawa. Samych strojów nikt nie oceniał na ślepo.

## Zmierzone: koszt i ruch po poprawkach
| poziom | trójkąty protezy (limit) | cała postać | PNG atlasu 1024 | GLB protezy ze szkieletem |
|---|---|---|---|---|
| 1 | 5 366 (5 500) | 18 098 | 192 KB | 638 KB |
| 2 | 4 776 (4 900) | 17 508 | 104 KB | 493 KB |
| 3 | 3 736 (4 000) | 16 468 | 41 KB | 372 KB |
| 4 porcelana | 2 475 (2 500) | 15 207 | 63 KB | 210 KB |
| 4 w kolorze skóry | 2 039 (2 500) | 14 771 | 38 KB | nie mierzono |

- Materiał: 1 na protezę, 17 na postać, bez zmian wobec części 1. Cel z ADR to 5, próba go nie osiąga.
- Atlas 512 zamiast 1024: z 3 m różnica 6–23 pikseli, w zbliżeniu do 316. Cztery poziomy nadal zmieszczą się w jednym atlasie 1024; połączenia nie zrobiono.
- Łokieć 90 stopni: osłony nie dotykają się w żadnym poziomie, największa nowa głębokość 0,7 mm (sąsiednie palce, poziom 3). Poziom 4 ma 20 nowych par trójkątów przecinających się w miękkim rękawie, tyle co wcześniej.
- Łokieć 110 stopni: poziomy 1 i 2 poniżej 1 mm (poziom 2 wcześniej 7,5 mm), **poziom 3 dalej 6,8 mm** (wcześniej 5,8). Przy 125: poziom 1 do 3,0, poziom 2 do 3,0 (wcześniej 13,9), poziom 3 do 9,3 mm; poziom 4 ma 51 par w rękawie.
- Ręka opuszczona o 75 stopni: dalej źle, osłona wchodzi w ciało na 18 mm (2) i 19 mm (3), rękaw w koszulkę na 15 mm (4), a rdzeń ramienia w kołnierz na 11 mm (1 i 2).
- Powtarzalność: po drodze skrót wag poziomu 4 wychodził inny w każdym uruchomieniu, bo kolejność kości pochodziła ze zbioru. Po posortowaniu skrót jest ten sam w trzech procesach (`7d37a0be9b32`). W generatorze skrót siatki i wag trzeba porównywać w dwóch osobnych procesach.
- Czas: budowa 0,5–2 s, wszystkie widoki jednego poziomu ok. 40–50 s przy obciążonej maszynie.

## Co nadal nie działa
- Poziom 4 może wyglądać jak długa rękawiczka z biżuterią. Ma o tym przypominać oś w łokciu i inkrustacja, ale nikt niezależny tego nie sprawdził.
- Prośby sędziów niewykonane: okienko z mechanizmem w poziomie 4; prosty chwytak w poziomie 1 (zamiast niego brak palca); numer poziomu 3 nadal zawija się za krawędź, gdy patrzy się z przodu.
- Zgięcie poziomu 3 powyżej 90 stopni i ręka opuszczona o 75 stopni, jak wyżej. Skóra przy łokciu poziomu 4 ma krótką czarną kreskę w zgięciu.
- Jaśniejszy granat poziomu 3 (`#3b618f`) odszedł od koloru Tessen z gry (`#2f4a6b`). Do decyzji: kolor frakcji czy czytelność na ciemnym tle.
- Bark poziomów 1 i 2 ma nadal otwartą ciemną wnękę kołnierza.
- Twarz, ubrania robocze, 17 materiałów i jedno sprawdzone ciało (`ganger`) bez zmian. Nie sprawdzono: Babylon i światła gry, noc, deszcz, animacje, rękaw na protezie, broń w lewej dłoni.

## Wnioski do ADR-0132 (propozycje, wymaganiem użytkownika jest tylko związek zamożności z wkomponowaniem)
**1. Parametry poziomu.** Jeden rekord na poziom, w grupach:
| grupa | parametry z próby |
|---|---|
| osłony | odsunięcie od obrysu zdrowej ręki (naramiennik, ramię, przedramię, dłoń), zakres kątów, liczba boków, szczelina między płytami |
| przerwy | łokieć 160 / 84 / 24 / 0 mm, nadgarstek 32 / 30 / 3 / 0 mm |
| mechanizm na widoku | siłownik, cięgna, liczba, średnica i pętla kabli, zamknięty bęben łokcia |
| braki i naprawy | palce bez osłon, brakujący palec, opaski, wymieniona płyta |
| styk ze skórą | typ (klamry, śruby, opaska, biżuteria), szpara, blizna |
| wykończenie | paleta 16 kolorów, połysk, zużycie, porcelana albo kolor skóry, obręcze |
| oznaczenia | tabliczka, marka, numer, brak |

W kodzie jest 34 parametrów z czterema wartościami. Tabela nadal nie wystarcza sama: rodzaj oznaczenia nie jest z niej czytany, a w `proteza.py` zostało 29 warunków na numer poziomu. Przed budową w `tools/blender/characters/` trzeba je zamienić na parametry, bo inaczej piąty poziom albo druga część znowu wymaga pisania kodu.

**2. Co jest geometrią.** Wszystko, co zmienia sylwetkę albo rusza się w stawie: odsłonięty łokieć i nadgarstek, masa barku, kable, siłownik, cięgna, brakujący palec, obręcze, oś łokcia, osłona kłykci, jedna główna szczelina na osłonę.

**3. Co jest teksturą.** Wszystko poniżej ok. 8 mm albo płaskie: rdza, zdarta farba, odpryski, smar, rozdarcia taśmy, napisy i numery, śruby, linie podziału, inkrustacja, kolor wymienionej płyty. Świecąca kreska jest dziś rozpoznawana po kolorze tekstury; w grze potrzebuje osobnej maski świecenia. Odblask i kolor cienia należą do cieniowania w grze, a nie do pliku postaci.

**4. Dwie drogi budowy.** Poziomy 1–3 to ten sam szkielet mechaniczny z innymi osłonami. Poziom 4 bierze siatkę zdrowej ręki z jej wagami i dokłada biżuterię. Generator potrzebuje obu, więc zapis „jedna część daje cztery wersje” trzeba zmienić na „trzy wersje z części i czwarta z ciała”.

**5. Reguły czytelności do kryteriów odbioru.**
- Znak poziomu widoczny z 10 m ma co najmniej 24 mm, z 25 m musi leżeć na barku; na przedramieniu ginie w konturze.
- Każdy poziom ma własny kolor, którego nie używają inne: ciemny szkielet z zielenią, szary z pomarańczem, niebieski z bielą, porcelana ze złotem. Złoto tylko na poziomie 4.
- Poza 10 m zamożność pokazują ubranie i postawa. Poziom protezy i strój muszą więc pochodzić z jednego parametru zamożności.
- Odbiór: ocena na ślepo pojedynczych postaci, także ze zdrową ręką w zestawie i bez informacji, że ktoś ma protezę; do tego obraz z rendera gry.

**6. Koszt.** Cztery poziomy mieszczą się w limitach trójkątów i w jednym atlasie. Warunkiem odbioru zostaje zejście z 17 materiałów. Kości siłownika (2 na rękę) wymagają obsługi w grze albo wypieczenia w animacji; dziś celuje nimi tylko skrypt Blendera.
