Miasto bez tłumu zajmuje na telefonie użytkownika 28,6 ms z 33,3. Ten PR dodaje adresy deweloperskie, które mówią, ile z tego bierze każda część. Bez parametru gra się nie zmienia, zapis i złote hashe też.

## Co dochodzi
- `?koszt=miasto`: jeden adres przechodzi po 12 oknach (12 s ustalania, 15 s pomiaru, razem 5 min 24 s i wczytanie). Wyłącza po kolei: kreskę z buforem geometrii, efekty na cały obraz, cień, połowę pikseli, meble uliczne, dalekie miasto, odbicia mokrego bruku, obrys, symulację. Cała klatka jest na początku, w środku i na końcu, a różnica liczy się do bazy przeciągniętej między sąsiednimi bazami, więc nagrzewanie telefonu nie udaje kosztu części.
- `?koszt=wyglad`: `full`, `kreska`, `okna` i `wieze` z ADR-0143. Są wkompilowane w programy, więc każdy to osobne wczytanie strony; wyniki przechodzą przez `sessionStorage`.
- `?koszt=panel[,bez-cienia,…]`: przełączniki ręczne ze sterowaniem dla gracza.
- Wynik to jeden wiersz do skopiowania: średnia bez klatek ponad 100 ms, różnica do bazy, p95, czas procesora (w nim krok symulacji i rysowanie), czas GPU, jeśli przeglądarka go daje, wywołania, trójkąty.
- Okres ekranu mierzy się osobno dla każdego okna: 5 s po przełączeniu części gra na około sekundę przestaje rysować, potem obraz ma jeszcze co najmniej 5 s na ustalenie. Mieści się to w tych samych 12 s, chyba że pomiar okresu skończy się później niż 7 s po przełączeniu. `?koszt=panel` mierzy go raz, na początku.
- Okno, którego średnia jest najwyżej 0,1 okresu nad tym, na co pozwalają ekran i procesor, ma dopisek „przy granicy”: jego różnica to dolne oszacowanie.
- Nagłówek podaje najszybsze odświeżanie ze wszystkich okien. Okno o innym odświeżaniu podaje swoje, a zamiast różnicy do bazy o innym odświeżaniu ma „bez porównania”.
- Klatki ponad 100 ms są na liście z tym, co się wtedy działo: nowe programy z nazwami, bufory w MiB, tekstury (materiał do G-2042).
- W przebiegu godzina i deszcz stoją (6 minut to 6 godzin gry), dotyk nie rusza kamery, ekran nie gaśnie (Wake Lock), a wyjście z karty zaczyna bieżące okno od nowa i nie liczy się jako klatka.
- Panel mieści się w tym, co telefon pokazuje z paskiem adresu (806 × 271), a wynik przebiegu przewija się palcem. Panel `?tlum=` mieści się tak samo, bez przewijania.

## Jak
- `CityCost` (engine, `renderer/trial`) wyłącza część i oddaje ją taką, jaka była.
- `FrameCost`, `GlWatch`, `GpuTimer` (engine, `perf`) mierzą klatkę; tworzy je tylko `?koszt=`.
- Przycisk kopiowania z panelu tłumu przeszedł do wspólnego `MeasurePanel`.
- W `npr`: `setShadow` zwraca poprzedni cień, `ToonWetGround.setMirroring` wyłącza odbicia lamp, siła sondy ma nazwę.

## Sprawdzone
- `pnpm gates`: 7 z 7 (typy, lint, zależności, code-health, testy powiązane, hashe, build).
- `docs/mutacje/koszt-miasta.json`: 73 mutacje progów i strażników, wszystkie padają.
- Przeglądarka (`e2e/city-cost.spec.ts`, bez zmiennych `CITY_COST_*` pomijany w CI): oba przebiegi od adresu do gotowego wiersza, zegar 20:00, bez błędów strony. Zrzut i liczby bez każdej części, na końcu klatka wraca do liczb z początku. Przy 806 × 271 przycisk kopiowania jest cały na ekranie, a wynik da się przewinąć do końca.
- Model telefonu w teście (60 i 120 Hz, wybrane czasy procesora i karty): dopisek „przy granicy” jest w tych oknach, w których czas karty nie zmienia średniej. Cały przebieg w modelu: ekran schodzi ze 120 na 60 Hz albo odwrotnie między oknami i stoi na 60, 90 i 120 Hz, procesor 6 i 18 ms.
- Z liczb przy 1280 × 720 (same wywołania i trójkąty, bez czasów): bez kreski i bufora geometrii 130 wywołań i 2,51 mln trójkątów, bez mebli ulicznych 180 i 1,75 mln, bez cienia 169, bez obrysu 179, bez dalekiego miasta 178.

## Czego ten PR nie mówi
- Zmiana odświeżania w trakcie okna, już po pomiarze okresu: gdy ekran wtedy zwolni, w tym jednym oknie dopisku „przy granicy” może zabraknąć. Gdy przyspieszy, to jedno okno może podać stare odświeżanie i za wysoką granicę. Następne okno mierzy okres od nowa i poda inne odświeżanie. Ekranu, który zwalnia tylko podczas rysowania, pomiar bez rysowania nie wykryje. W `?koszt=panel` zwolnienie ekranu po starcie nie jest widoczne.
- Żadnych czasów z telefonu: pomiar robi użytkownik po wdrożeniu. Czasy ze SwiftShadera nic nie znaczą.
- Miary migotania nie ma, bo czytanie pikseli z kolejnych klatek zmieniałoby mierzony czas i wymagałoby osobnego przebiegu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
