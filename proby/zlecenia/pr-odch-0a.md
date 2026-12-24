Na telefonie klatkę miasta wyznacza procesor, a 9,9 ms z niej było dotąd jedną liczbą „reszta”. Ten PR rozbija ją na części, żeby etapy odchudzania dało się rozliczyć. Zwykła gra się nie zmienia.

## Co się zmienia w `?koszt=miasto`
- Baza jest co drugie okno: 6 części (cień, kreska, efekty, meble, dalekie miasto, symulacja), 7 baz, 13 okien, 5 min 51 s. Połowa pikseli, odbicia i obrys zostają w `?koszt=panel`.
- Reszta: pozy, sprężyny, drony, auta, kafle, HUD, pytanie do karty, inne. Rysowanie: cień, bufor, obraz, efekty. W wierszu są raz, jako średnia baz.
- Przed każdym oknem stała pętla (ok. 2 ms, 15 powtórzeń, bez pięciu najwolniejszych) mierzy tempo procesora. Obok rozrzutu baz jest rozrzut ich czasu procesora po korekcie na to tempo.
- Czas procesora obejmuje teraz HUD, który React rysuje po klatce (wcześniej wypadał z pomiaru), więc bywa większy niż 24.12. Średnia klatki liczy się tak samo.
- Wiersz 13 okien ma poniżej 2000 znaków: wywołania i trójkąty bazy są raz, a „GPU brak” tylko w nagłówku.

## Jak
- `WorkSplit` (`engine/perf/frame-work.ts`) przypisuje każdą chwilę dokładnie jednej, najgłębszej części, więc suma części to czas procesora. Krok symulacji jest jedną częścią, cokolwiek w nim działa.
- `countCityWork` (engine) i `countSessionWork` (app) stają przed wywołaniami od zewnątrz, dopiero gdy pomiar rusza. W kodzie gry nie ma żadnego licznika; `spring-bones.ts` bez zmian.

## Sprawdzone
- `pnpm gates`: 7 z 7, złote hashe bez zmian.
- `docs/mutacje/koszt-miasta.json`: 103 mutacje. Nowe (30) i te, które ruszają `frame-cost.ts`, wszystkie padają; pozostałych sprzed tego PR-a nie puszczałem drugi raz.
- Test: części sumują się do czasu na zegarze z błędem poniżej 0,001 ms, także gdy część działa w części, wywołanie rzuca wyjątek albo obrót się urywa. W przeglądarce średnia baz: procesor 20,11 ms, krok i części razem 20,12.
- Test zwykłej gry: bez `?koszt=` ani `?tlum=` metody są własne klas, a `main.tsx` ładuje pomiar tylko pod tym warunkiem.
- Przeglądarka (`e2e/city-cost.spec.ts`, 2 z 2, SwiftShader): cały przebieg od adresu do wiersza, zegar 20:00, bez błędów strony. Pętla w 13 oknach 1,67–1,75 ms. Panel 806 × 271: przycisk cały na ekranie, tekst ręcznego panelu bez ucięć, wynik przebiegu przewija się do końca.
- Przebieg w przeglądarce wykrył dwa błędy, których testy w Node nie widzą: `queueMicrotask` wołane jako metoda (0 klatek) i pętlę, którą Chromium kompilował dopiero po trzech oknach (8,2–9,2 ms zamiast 1,7). Oba poprawione.
- Pamięć strony po odśmieceniu taka sama jak na main: 846–849 MB w każdym oknie.

## Czego ten PR nie mówi
- Sprężyny w przebiegu przeglądarki mają 0, bo spec idzie bez modeli postaci; ich licznik sprawdza test jednostkowy.
- Czasów z telefonu: pomiar robi użytkownik po wdrożeniu. Czy rozrzut baz po korekcie zejdzie do 1 ms (dziś 4,8), pokaże dopiero telefon.
- „obraz” to także wybór siatek do narysowania i sonda odbić, „kafle” to strumień kafli sesji bez budowania ich siatek (te są w „inne”).
- Podłączenia liczników i pętli (`city-cost.ts`) pilnuje tylko spec przeglądarki, który w CI się pomija; niezależna kontrola potwierdziła je własnym przebiegiem (suma części równa procesorowi w 213 klatkach).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
