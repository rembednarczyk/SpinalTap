# Seki w nowym stylu: trzy warianty

Repo bez zmian. Wszystko w tym katalogu. Pliki do wczytania w grze: `v1.vrm`, `v2.vrm`, `v3.vrm`.

## Arkusze
- (a) `arkusz_glowny.png` (dziś i trzy warianty: przód, 3/4, bok), skrót: `arkusz_obok_siebie.png`
- (b) `arkusz_rozmowa.png` (każdy wariant i dzisiejsza z nowym Morim B z glowa2)
- (c) `arkusz_miny.png` (spokój, mrugnięcie, usta „a”)
- (d) `arkusz_gra.png` (prawdziwy render silnika, shader bez zmian, dzień i noc), `arkusz_shader.png` (moje przybliżenie shadera)
- (e) `arkusz_porty.png` (wariant 2 z portami na karku)
- (f) `arkusz_odleglosci.png` (render silnika, 3 i 10 m)
- dodatkowo `arkusz_ruch_wlosow.png`, `arkusz_magenta.png`; obiegi w `obiegi/` (v1: 6, v2: 7, v3: 7)

## Warianty
1. Blisko dziś: ta sama siatka odkształcona, żuchwa pełniejsza, broda niżej o 1 cm, nos i usta wyraźniejsze. Oczy −12% szerokości, −20% wysokości (w planie 10–15%; wysokość zeszła niżej, bo przy −15% twarz dalej była dziecięca).
2. Pośrodku: nowa twarz z parametrycznej rzeźby. Oczy −21% szerokości, −35% wysokości (3,24 × 1,73 cm).
3. Pełny styl: ta sama metoda i proporcje bliżej Moriego. Oczy −24% szerokości, −52% wysokości (3,11 × 1,27 cm).
Dziś otwór oka ma ok. 4,1 × 2,65 cm. Fryzura w 2 i 3 to jej własna siatka włosów dopasowana do nowej czaszki; spinka po tej samej stronie. Tęczówki w 2 i 3 są w całości pomarańczowe z ciemną źrenicą; dziś i w 1 pomarańczowy jest tylko dół tęczówki.

## Zmierzone
| | dziś | 1 | 2 | 3 |
|---|---|---|---|---|
| trójkąty razem | 34 395 | 34 395 | 34 838 | 34 810 |
| głowa bez włosów | 3 150 | 3 150 | 4 407 | 4 379 |
| włosy | 19 994 | 19 994 | 19 600 | 19 600 |
| materiały w pliku | 17 | 17 | 10 | 10 |
| siatki w grze po scaleniu | 16 | 16 | 10 | 10 |
| kształty twarzy (blink, a, i, u, e, o) | 6 | 6 | 6 | 6 |
| plik, MB | 7,05 | 7,02 | 5,65 | 5,65 |
- Eksport działa: wszystkie trzy pliki wczytują się do silnika, miny są rozpoznane, sprężyny włosów włączone (podgląd zgłosił `springs: true`, bez błędów strony).
- Włosy dalej mogą się ruszać: 14 łańcuchów jak dziś. Test obrotu stawów o 7° przesuwa grzywkę do 3,6 cm w dzisiejszym modelu, 2 i 3. Boki i tył idą razem z nią (widać na arkuszu).
- W 1 siatka i wagi są bez zmian, więc obrotu nie testowałem osobno.

## Wada znaleziona w grze (nie w moich plikach)
Dzisiejsza Seki ma w silniku magentowe białka oczu i skórę głowy przy spince. `npr/toon-shader.ts:318` maluje przezroczyste piksele na magentę i nic ich potem nie wycina. To ta sama przyczyna co zgłoszony G-493 (klamra paska Kaito, S4), tylko tu trafia w twarz głównej bohaterki.
Wariant 1 ma to samo, bo używa tych samych tekstur. Warianty 2 i 3 tego nie mają.
`arkusz_magenta.png` pokazuje próbę z `discard` w mojej kopii podglądu: magenta znika. Tej poprawki w grze nie ma, a skutków dla innych postaci nie sprawdzałem.
Porównanie 1 z 2 i 3 w `arkusz_gra.png` jest przez to dla 1 niekorzystne; do oceny stylu lepszy jest arkusz główny.

## Ocenione okiem
- Obok nowego Moriego dzisiejsza Seki i 1 wyglądają jak z innej gry, 2 i 3 jak z tej samej.
- 1 dalej wygląda na nastolatkę lub bardzo młodą kobietę. 2 i 3 czytam jako ok. 25–30 lat (wiek to propozycja, kanon go nie podaje).
- 3 jest najbliżej Moriego, ale twarz jest najsurowsza i najmniej podobna do dzisiejszej.
- Z 3 m w 2 i 3 dalej widać pomarańczowe oczy. Z 10 m wszystkie cztery różnią się głównie włosami.
- Mundurek z kokardą odmładza każdy wariant. Zostawiłem go, żeby porównywać same twarze.

## Mój wybór: 2, Pośrodku
Pasuje do Moriego, wygląda dorośle, a duże pomarańczowe oczy zostają znakiem Seki. Jeśli cała obsada ma przejść na nowy styl, 2 jest dobrą miarą dla głównych postaci. Raport glowa2 radził zostawić Seki bez zmian; po kadrze rozmowy się z tym nie zgadzam.
Modyfikacja: dwa porty na karku, z `m3-echo.ink` (Mori: „Nowe łącze neuronowe, dwa porty na karku”). Widać je pod włosami od tyłu. Kształt obręczy i sześć śladów po szwach to moja propozycja. Portów nie ma w `v2.vrm`, są tylko na arkuszu.

## Nie działa / nie sprawdzone
- W grze pod brodą 2 i 3 prawie nie ma cienia, więc żuchwa zlewa się z szyją z boku. Shader czyta tylko teksturę koloru; pomógłby cień w teksturze albo mapa cienia twarzy.
- Jasna obwódka shadera na krawędzi policzka wyszczupla twarz 2 i 3.
- Na arkuszach 2 i 3 mają drobne kreski przy kącie żuchwy, a przy mrugnięciu nierówny cień powieki.
- Usta „a” w 2 i 3 to ciemne wnętrze z górnymi zębami, bez języka. Miny i, u, e, o są w plikach, ale ich nie oglądałem.
- Bez sprawdzenia: pełna gra (tylko strona podglądu z kodem silnika), chód i inne animacje, wydajność na prawdziwym GPU.
