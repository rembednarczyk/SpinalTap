# Próba: jedna proteza ręki w czterech poziomach zamożności (22.12)
Zgoda użytkownika 22.12. Lewa ręka na `ganger.vrm`, projekt z `projekt.md`. W repo i w katalogu `modyfikacje` nic nie zmieniłem, pracowałem na kopii skryptów.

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
