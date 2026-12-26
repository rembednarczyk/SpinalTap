# Seki, głowa „Blisko dziś” do stroju A: raport

Plik: `seki-glowa.vrm` (całe ciało, stary mundurek został), tekstury do arkuszy: `seki-glowa.pkl`, arkusz: `ark-twarz.png`.
Źródło: `../po/v1.vrm`. Skrypt: `glowa.py`.

## Co zmienione
- Skóra: jeden płaski ton i plamy z ostrą krawędzią. Zniknęły różowa plama i twardy cień nosa, smuga pod wargą przy „u” oraz ząb cienia na brodzie. Cień nosa ma ten sam kształt i jaśniejszy ton.
- Dorosłość rysunkiem: fałd powieki, kreska i trzy kliny rzęs, brew, usta w dwóch tonach, płaszczyzna boku twarzy od kości policzkowej do żuchwy, cień żuchwy na szyi. Zmienione są tylko normalne (światło) i tekstury.
- Mrugnięcie: górna powieka domknięta, gałka cofa się w głąb. W wariancie 1 przez szparę widać było tęczówkę. „U” ma 0,72 dawnej siły.
- Włosy: płaskie pasma w czterech tonach, geometria bez zmian. Czepiec trafił do siatki włosów, na karku jest przycięty nad portami.
- Dwa porty (x −1,45 cm, y 138,15 cm, promień 8,3 mm; x 1,85 cm, y 137,15 cm, promień 7,0 mm) i szew za ucho, w materiale skóry ciała.

## Pomiary (wariant 1 / dopracowany)
| | wariant 1 | dopracowany |
|---|---|---|
| otwór oka | 3,12 × 1,72 cm | 3,12 × 1,72 cm |
| rozstaw środków tęczówek | 8,27 cm | 8,27 cm |
| szerokość twarzy na y 138 / 140 / 142 / 145 cm | 10,37 / 12,82 / 13,87 / 16,05 | bez zmian |
| położenia wierzchołków twarzy, włosów, ciała | | identyczne |
| materiały | 17 | 10 |
| trójkąty | 34 395 | 35 419 |
| plik | 7,02 MB | 5,4 MB |

Kolory w silniku, RGB (wariant 1 / dopracowany): policzek w dzień 232 201 213 / 223 168 175, ten sam punkt czoła w dzień 225 168 167 / 255 237 238, policzek w nocy 138 106 143 / 133 89 118.
Włosy: przy obrocie stawów o 7° największy ruch 3,57 cm w obu plikach, wagi te same. Silnik zgłasza działające sprężyny.

## Co było źle w kolejnych obiegach
1. Cień żuchwy jak broda, czepiec zasłaniał porty.
2. Brak górnej kreski oka, dolna wyglądała jak worek.
3. W silniku kreski na policzkach jak blizny, usta za ciemne, włosy za niebieskie.
4. Baza skóry `#f7dccf` wypalała czoło do bieli, wróciła `#f4d3c3`.
5. Przy mrugnięciu widać było tęczówkę.
6. Szew chował się pod włosami, poprowadzony niżej.

## Nadal słabe
- W silniku w dzień skóra jest ciemniejsza i bardziej różowa niż w wariancie 1.
- W silniku czoło i skroń po stronie słońca są prawie białe, z miękką poświatą od silnika.
- W trzy czwarte kreska rzęs dalszego oka jest gruba.
- Brzeg cienia na policzku jest miejscami lekko schodkowy.
- Stary kołnierz częściowo zasłania niższy port, szew widać tylko na krótkim odcinku.

## Dla stroju
- Próbne złożenie stroju A na tej głowie działa (kopia skryptów w `_t/proba`): czytać `seki-glowa.vrm` i `.pkl` zamiast `v2`.
- `pokaz.py`, linia 44: przy użyciu `.pkl` pomija przezroczystość i daje czarne plamy wokół oczu. Warunek ma brzmieć `if k and (not over or 'FaceEyeline' in nm)`.
- Nie dodawać portów z `kroj.porty()`: są już na głowie i się dublują.
- Kołnierz z tyłu najwyżej na 1,355 m, wtedy widać oba porty.
- Tekstury są strojone pod dzisiejszy shader. Po jego zmianie trzeba złożyć plik ponownie (`do_gry`, `podnies`, `SG`).

## Niesprawdzone
Niezależna ocena wieku, pełna gra i miasto (tylko strona podglądu), prawdziwa karta graficzna, ruch włosów jako film, strój A na tej głowie w silniku, nałożony ekwipunek.
Bez poprawki G-493 z gałęzi feat/adr0132-e0-obsada magenta pozostanie, zgodnie ze zleceniem.

## Incydent
Jedno moje polecenie zawierało zbędny zapis do `stroj/pokaz.py`, poza moim katalogiem, i opróżniłoby ten plik. Blokada uprawnień je zatrzymała. Plik porównany z kopią sprzed polecenia: bez zmian.

## Odtworzenie
`python3 -I glowa.py`, `bash gra.sh nowa`, `python3 -I ark_twarz.py render grm dzis,v1,nowa`, `python3 -I ark_twarz.py sklad`, pomiary: `python3 -I pomiar.py`.
