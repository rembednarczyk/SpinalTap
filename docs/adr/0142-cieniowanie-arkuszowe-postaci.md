# ADR-0142: Cieniowanie arkuszowe postaci

Status: Przyjęty (22.12), włączony dla gracza (C4, 1.01; użytkownik: „Tak, cieniowanie odpowiada”). Użytkownik: „Na daną chwilę nowy Mori w cieniowaniu arkuszowym to dobry kierunek” i „Tak, zbuduj nowe cieniowanie za przełącznikiem i pokaż film”. **Włączenie dla gracza (C4):** bez czekania na osobną zgodę, gdy niezależna ocena da co najmniej 7/10 w każdym punkcie (użytkownik, 23.12: „Włącz po dobrej ocenie”). Film powstaje i tak, a stary wygląd zostaje pod przełącznikiem. Właściciel: Rendering / NPR (`packages/engine/src/{npr,renderer}`). Dotyczy ADR-0132 (generator postaci, styl obsady), ADR-0076 (obsada VRoid), ADR-0086 (barwione ubrania), ADR-0031 (rozmiar plików).

## Kontekst
- **Złe kolory:** tekstury postaci są dekodowane z sRGB (`useSRGBBuffers` w Babylonie), a `toon-shader.ts` mnoży je i nie koduje z powrotem. Stąd pomarańczowa skóra i czarne ubrania.
- **Zgubiony cień:** wypełnienie od kamery (`fill` 0,55) rozjaśnia twarz tam, gdzie powinien leżeć cień. W klinice 20–29% pikseli twarzy Seki jest prawie białych (dwie ramki pomiaru).
- **Jeden kolor cienia** na całą scenę, więc skóra i ubranie ciemnieją tak samo. Cień miasta i cień postaci czyta się jako minimum z dwóch map.
- **Próba z 22.12** (`proby/gen22/cien` na gałęzi `proby/generator-22-12`) pokazała nowe cieniowanie w pełnej grze. Niezależna kontrola: dziś 3/10, zmiana samych ustawień 2/10, zmiana shadera 7/10.

## Wzorzec
- **Cieniowanie progowe z teksturą sterującą** (Guilty Gear Xrd, Motomura, GDC 2015): dwa twarde progi, kolor cienia dobrany do materiału, kanał tekstury przesuwa próg na twarzy. Różnica: światło kluczowe liczymy z kierunku słońca i kamery, bez świateł ustawianych ręcznie dla każdej postaci.
- **Flaga funkcji** (Fowler): kod wchodzi do main wyłączony, a włączenie jest osobnym krokiem. Różnica: flaga zostaje po C4 (użytkownik, 23.12).

## Decyzja
1. **Zakres:** wszystkie postacie razem z tłumem i wrogami, żeby dwa style nie stały obok siebie. Rekwizyty z wypełnieniem postaci (parasole, broń w dłoni) sprawdza się osobno, a miasto się nie zmienia.
2. **Przełącznik:** od C4 to cieniowanie jest domyślne na każdej jakości, a parametr startu `?shading=dawne` daje wygląd sprzed zmiany. `?shading=sheet` znaczy to samo co brak parametru. W ustawieniach gry i w zapisie go nie ma. Wartość domyślna stoi w jednym miejscu, w konstruktorze `ToonMaterials`; gra, lalka w ekwipunku, arena i podgląd postaci biorą ją stamtąd.
3. **Kolor:** poprawka sRGB dotyczy tylko nowego cieniowania. Barwione ubrania (`TINT`) dostają współczynniki przeliczone tak, żeby kolor z katalogu został ten sam.
4. **Cień:** światło kluczowe po stronie słońca względem kamery, dwa progi, osobny kolor cienia dla skóry, ubrania, włosów i oczu, jasność ściśnięta poniżej bieli, światło z tyłu z jednej strony. Cień miasta czyta się oddzielnie od cienia postaci.
5. **Rodzaj powierzchni** (skóra, ubranie, włosy, oko) pochodzi z danych modelu ustalanych przy wczytaniu; nieznany materiał dostaje ton ubrania i ostrzeżenie w teście obsady. Tłum ma skórę i ubranie na jednym materiale, więc bierze ton z koloru wierzchołka.
6. **Mapa cienia twarzy** to kanał R `occlusionTexture` w pliku postaci. Robi ją generator (ADR-0132 E3); brak mapy jest poprawny.
7. **Granice:** bez zmian w `core`, `sim`, zapisie i złotym haszu.
8. **Kolor nie szarzeje** (użytkownik, 01.01.2027: „nie podoba mi się jedynie to wyszarzenie kolorów”): farba włosów i ubrań jest nasycona o 55% mocniej, a jej jasności rozsunięte wokół 0,3 (skóra słabiej, bez nasycania); biel zostaje biała i ma jaśniejszy cień; ciemne ubranie rozjaśnia się we własnym kolorze zamiast w szarym. Ubranie barwione zostaje przy kolorze z katalogu. W pełnym słońcu kanał czerwony jasnej skóry może dojść do 255 (światło skóry 1,1), pozostałe dwa zostają niżej. Liczby: `SHEET_LOOK` w `toon-shader-light.ts` i `SHEET_TONES` w `sheet-tones.ts`; każdej pilnuje test z liczbą wpisaną na stałe (`sheet-colour-pixel.test.ts`).

## Do poprawienia względem próby
| Wada | Pomiar z próby | Cel (propozycja) |
|---|---|---|
| szara twarz w cieniu dnia | średnia jasność twarzy Seki 155 → 88 | co najmniej 115 |
| neony prawie nie barwią postaci | barwa światła w 35% mieszana z bielą | różowy i turkusowy neon widać na skórze z 2 m, twarz w nocy nie ciemniejsza niż 80 |
| przerywany kontur okularów i włosów | ocena okiem | ciągły z 2 m |
| płaty cienia zależą od kamery | nieoglądane w ruchu | bez skoku przy obrocie; zmiana płynna |

## Etapy
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| C0 (zrobione 31.12, #2237) | miejsce w `toon-shader.ts` na kod z C1, obraz bez zmian: plik ma 500 linii, czyli cały limit; część gotowa: miasto, mrok, otoczenie, pokoje, lampy i mokry grunt są w osobnych plikach `npr/toon-*.ts` | S | nic, można robić już teraz | `npr/toon-shader*.ts` |
| C1 (zrobione 1.01, #2266) | nowe cieniowanie z próby za `?shading=sheet`, ton powierzchni, mapa cienia z pliku | M | C0 | `toon-shader*.ts`, `toon-material-factory.ts`, `toon-material.ts`, `model-library.ts`, `boot-params.ts` |
| C2 (zrobione 1.01, #2266) | strojenie z tabeli wyżej, tłum, barwione ubrania, rekwizyty; neony na postaciach przez istniejące `npr/figure-neon.ts` (ADR-0143 P1d-2c, #2156, `?look=neony,postacie`), bez drugiego mechanizmu, mierzone razem z `?look=full` | M | C1 | jak C1, `outline.ts`, `figure-neon.ts` |
| C3 (zrobione 1.01, #2266) | film i ujęcia dla użytkownika, pomiary, niezależna ocena | S | C2 | skrypt w `tools`, bez zmian w grze |
| C4 | włączenie dla gracza, nowe migawki NPR; stary wygląd zostaje pod przełącznikiem | M | ocena z C3 co najmniej 7/10 w każdym punkcie | `toon-shader*.ts`, `presets.ts`, `e2e/__snapshots__` |

**Stan (1.01):** C1 i C2 zbudowane, obraz rundy 5 przyjęty, C4 włącza je dla gracza razem z lalką w ekwipunku (G-2378). Progów pilnuje `docs/mutacje/adr0142-cieniowanie.json`; liczb koloru i podłączeń `docs/mutacje/adr0142-c4.json`. Pliki z `paint.film` (Seki) mają w manifeście `film`: shader cofa krzywą, a cień włosów i kurtki ma własne liczby (`sheetPaint`). Szyja Seki obraca normalne do przodu tylko w przedniej połowie (`neckNormals`), bo kark oglądany z tyłu był przez to cały w cieniu. Zostaje na później: kreski konturu w szczelinach włosów Kaito, linia na brzegu szelek Ume, włosy i kurtka Seki w cieniu miasta (płat światła bez zmian: 44, 53, 79 i 97, 88, 129).

**Drobne wady po C4 (2.01):** linia ekranu na postaci nie rysuje się w szczelinie do 4 px ani na końcówce węższej niż 3 px, a od 4 do 5 m wraca do reguły miasta (`npr/figure-line.ts`; postać poznaje się po alfie normalnych). Światło krawędzi na włosach ma w słońcu, w mroku i przy neonie barwę włosów, najwyżej 2x jaśniejszą, i zanika na 3 cm; bryły tłumu mówią o włosach alfą wierzchołka 0,9. Obrys skóry leży 3 cm z tyłu, bo obrys czaszki świecił kropkami przez szpary włosów. Kreska jasnej grzywki ma 30% siły. Progów pilnuje `docs/mutacje/adr0142-resztki.json`. Zostaje: poświata miasta prześwituje przez głowę Moriego z profilu pod `?look=full,elewacje` (postać ma ją zasłaniać, przyrost jasności na skórze najwyżej 5/255), osobne zgłoszenie.

**Film (C3):** ok. 40 s, dziś i nowe obok siebie, klatka po klatce ze stałym krokiem: chód i obrót kamery wokół Seki, przejście z pełnego słońca w cień budynku, rozmowa w klinice, noc przy neonach w deszczu, tłum z bliska, walka z błyskiem wystrzału. Nowe postacie z generatora wchodzą do filmu, jeśli będą gotowe.

**Nowa Seki (ADR-0132 E8s):** wchodzi do gry od razu po zgodzie na arkusz, a to cieniowanie rusza teraz i nie czeka na nią (użytkownik, 31.12: „Dać nowe cieniowanie postaci i Seki od razu do gry”).

## Test przyjęcia
- **C0 i C1 bez parametru:** 0 różnych pikseli na czterech migawkach NPR w tych samych warunkach przed i po.
- **C1:** test na wartościach shadera albo materiału dla każdego progu z obu stron; każdy plik obsady ma ton dla każdego materiału, bez wpadania w domyślny.
- **C2:** cele z tabeli zmierzone w pełnej grze; kolor barwionego ubrania różni się od katalogu najwyżej o 5 na kanał w pełnym świetle.
- **C3:** film trafia do użytkownika, a ocenia osoba, która nie budowała zmiany. Czas klatki podany razem z rozrzutem i warunkami; pomiar na prawdziwym GPU to 15 minut z telefonem użytkownika.
- **C4:** migawki obejrzane przed commitem, stary wygląd działa pod przełącznikiem, `reference-m0` w progu.

## Ryzyka i czego nie wiadomo
- Koszt klatki po C4 wobec main (SwiftShader, mediany 3 par biegów): low słońce -1%, klinika +3%; w rozdzielczości telefonu (1209×407, 2 pary) od -1% do +1%. High tłum 0%, klinika +6 i +7% w dwóch parach, trzecia odstaje (-32%). Na GPU nie mierzono.
- Skaner (C4, runda 3): postać w fokusie ma w obu cieniowaniach obrys co najmniej 44 mm na każdej siatce (przed C4 tyle miało ciało VRM, płaszcz z połami 6,6 mm, a postać z kodu 40 mm); bez fokusu jej linie zostają czarne i gasną z odległością, bo dawniej postacie VRM też nie miały wtedy koloru, a zabarwione wracały wszystkim na placu. Kto mierzy bryłę albo coś do niej dopasowuje, bierze normalne z pliku (`filedNormalsOf`), nie te, którymi świeci się głowa.
- Gotowość miasta (C4, runda 3): osobna mapa cienia postaci ustala się od razu, więc `citySettled` nie czeka już przy okazji trzech klatek cienia. Liczy komórki zaznaczone po flush, a klatka, która rysowała sondę mokrej ulicy, nie jest gotowa: sceneria dochodzi po dwie części na klatkę.
- Kontur to dwa wywołania na siatkę, więc gaśnie z odległością postaci (`lineShare` w `outline.ts`): na high i medium od 0,36 do 0,22 piksela, na low od 0,55 do 0,4. Płaszcz z połami ma go zawsze. Rynek z ludźmi: 364 wywołania przy limicie 378, przed tą zmianą 428.
- Cień i normalne głowy liczą się przy wczytaniu pliku (72 do 126 ms w przeglądarce); w trakcie gry po pół kawałka klatki (`FrameWork`, 4 ms przy 60 klatkach), a postać pokazuje się po ostatnim.
- Mapy cieni łączą się na chwilę, gdy gracz idzie (`shadow-maps.ts`). Wymuszone połączenie zmieniło 0,15% i 1,2% pikseli w dwóch kadrach; w pełnym słońcu nie sprawdzono.
- Nie sprawdzono: W-3, Alchemii i innych wnętrz, burzy, mgły, smogu, świtu i zmierzchu, niższych ustawień jakości.
- Dwie ścieżki shadera to więcej kodu i kompilacji, a obie zostają po C4. Czas startu zmierzyć w C3.

## Konsekwencje
- Dzisiejsze modele VRoid też wyglądają inaczej: jaśniejsze ubrania, ciemniejsza skóra Kaito i Seki. Nowe modele z ADR-0132 projektuje się od razu pod to cieniowanie.
- Podgląd postaci (ADR-0132 E2b) pokazuje oba cieniowania z tego samego kodu silnika.
