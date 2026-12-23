# ADR-0142: Cieniowanie arkuszowe postaci

Status: Przyjęty (22.12), budowa za przełącznikiem. Użytkownik: „Na daną chwilę nowy Mori w cieniowaniu arkuszowym to dobry kierunek” i „Tak, zbuduj nowe cieniowanie za przełącznikiem i pokaż film”. **Włączenie dla gracza wymaga osobnej zgody po filmie (etap C4).** Właściciel: Rendering / NPR (`packages/engine/src/{npr,renderer}`). Dotyczy ADR-0132 (generator postaci, styl obsady), ADR-0076 (obsada VRoid), ADR-0086 (barwione ubrania), ADR-0031 (rozmiar plików).

## Kontekst
- **Złe kolory:** tekstury postaci są dekodowane z sRGB (`useSRGBBuffers` w Babylonie), a `toon-shader.ts` mnoży je i nie koduje z powrotem. Stąd pomarańczowa skóra i czarne ubrania.
- **Zgubiony cień:** wypełnienie od kamery (`fill` 0,55) rozjaśnia twarz tam, gdzie powinien leżeć cień. W klinice 20–29% pikseli twarzy Seki jest prawie białych (dwie ramki pomiaru).
- **Jeden kolor cienia** na całą scenę, więc skóra i ubranie ciemnieją tak samo. Cień miasta i cień postaci czyta się jako minimum z dwóch map.
- **Próba z 22.12** (`proby/gen22/cien` na gałęzi `proby/generator-22-12`) pokazała nowe cieniowanie w pełnej grze. Niezależna kontrola: dziś 3/10, zmiana samych ustawień 2/10, zmiana shadera 7/10.

## Wzorzec
- **Cieniowanie progowe z teksturą sterującą** (Guilty Gear Xrd, Motomura, GDC 2015): dwa twarde progi, kolor cienia dobrany do materiału, kanał tekstury przesuwa próg na twarzy. Różnica: światło kluczowe liczymy z kierunku słońca i kamery, bez świateł ustawianych ręcznie dla każdej postaci.
- **Flaga funkcji** (Fowler): kod wchodzi do main wyłączony, a decyzja o włączeniu jest osobna. Flaga znika w C4 albo razem z kodem, jeśli użytkownik odmówi.

## Decyzja
1. **Zakres:** wszystkie postacie razem z tłumem i wrogami, żeby dwa style nie stały obok siebie. Rekwizyty z wypełnieniem postaci (parasole, broń w dłoni) sprawdza się osobno, a miasto się nie zmienia.
2. **Przełącznik:** parametr startu `?shading=sheet`. Bez niego obraz jest identyczny z dzisiejszym co do piksela. W ustawieniach gry go nie ma.
3. **Kolor:** poprawka sRGB dotyczy tylko nowego cieniowania. Barwione ubrania (`TINT`) dostają współczynniki przeliczone tak, żeby kolor z katalogu został ten sam.
4. **Cień:** światło kluczowe po stronie słońca względem kamery, dwa progi, osobny kolor cienia dla skóry, ubrania, włosów i oczu, jasność ściśnięta poniżej bieli, światło z tyłu z jednej strony. Cień miasta czyta się oddzielnie od cienia postaci.
5. **Rodzaj powierzchni** (skóra, ubranie, włosy, oko) pochodzi z danych modelu ustalanych przy wczytaniu; nieznany materiał dostaje ton ubrania i ostrzeżenie w teście obsady. Tłum ma skórę i ubranie na jednym materiale, więc bierze ton z koloru wierzchołka.
6. **Mapa cienia twarzy** to kanał R `occlusionTexture` w pliku postaci. Robi ją generator (ADR-0132 E3); brak mapy jest poprawny.
7. **Granice:** bez zmian w `core`, `sim`, zapisie i złotym haszu.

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
| C0 | podział `toon-shader.ts` (539 linii na main) na części, obraz bez zmian | S | ADR-0132 E0 scalone (linia `discard`) | `npr/toon-shader*.ts` |
| C1 | nowe cieniowanie z próby za `?shading=sheet`, ton powierzchni, mapa cienia z pliku | M | C0 | `toon-shader*.ts`, `toon-material-factory.ts`, `toon-material.ts`, `model-library.ts`, `boot-params.ts` |
| C2 | strojenie z tabeli wyżej, tłum, barwione ubrania, rekwizyty | M | C1 | jak C1, `outline.ts` |
| C3 | film i ujęcia dla użytkownika, pomiary | S | C2 | skrypt w `tools`, bez zmian w grze |
| C4 | włączenie dla gracza, nowe migawki NPR, usunięcie starej ścieżki i parametru | M | zgoda użytkownika po C3 | `toon-shader*.ts`, `presets.ts`, `e2e/__snapshots__` |

**Film (C3):** ok. 40 s, dziś i nowe obok siebie, klatka po klatce ze stałym krokiem: chód i obrót kamery wokół Seki, przejście z pełnego słońca w cień budynku, rozmowa w klinice, noc przy neonach w deszczu, tłum z bliska, walka z błyskiem wystrzału. Nowe postacie z generatora wchodzą do filmu, jeśli będą gotowe.

## Test przyjęcia
- **C0 i C1 bez parametru:** 0 różnych pikseli na czterech migawkach NPR w tych samych warunkach przed i po.
- **C1:** test na wartościach shadera albo materiału dla każdego progu z obu stron; każdy plik obsady ma ton dla każdego materiału, bez wpadania w domyślny.
- **C2:** cele z tabeli zmierzone w pełnej grze; kolor barwionego ubrania różni się od katalogu najwyżej o 5 na kanał w pełnym świetle.
- **C3:** użytkownik ogląda film. Czas klatki podany razem z rozrzutem i warunkami; pomiar na prawdziwym GPU to 15 minut z telefonem użytkownika.
- **C4:** migawki obejrzane przed commitem, stara ścieżka usunięta, `reference-m0` w progu.

## Ryzyka i czego nie wiadomo
- Koszt: w pełnej grze ok. +7% czasu procesora przy szumie ok. 6% (SwiftShader). Na GPU nie mierzono.
- Mapy cieni łączą się na chwilę, gdy gracz idzie (`shadow-maps.ts`). Wymuszone połączenie zmieniło 0,15% i 1,2% pikseli w dwóch kadrach; w pełnym słońcu nie sprawdzono.
- Nie sprawdzono: W-3, Alchemii i innych wnętrz, burzy, mgły, smogu, świtu i zmierzchu, niższych ustawień jakości.
- Dwie ścieżki shadera naraz to więcej kompilacji; dlatego C4 usuwa starą.

## Konsekwencje
- Dzisiejsze modele VRoid też wyglądają inaczej: jaśniejsze ubrania, ciemniejsza skóra Kaito i Seki. Nowe modele z ADR-0132 projektuje się od razu pod to cieniowanie.
- Podgląd postaci (ADR-0132 E2b) pokazuje oba cieniowania z tego samego kodu silnika.

**Włączenie (C4), decyzja użytkownika 23.12:** bez czekania na osobną zgodę, gdy niezależna ocena da co najmniej 7/10 w każdym punkcie. Film powstaje i trafia do użytkownika, stary wygląd zostaje pod przełącznikiem.
