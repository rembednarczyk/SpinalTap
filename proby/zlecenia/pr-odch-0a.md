feat(app): ?koszt=miasto pokazuje, z czego składa się czas procesora i o ile zwolnił telefon (ADR-0079 E3b, etap 0a)

Na telefonie klatkę miasta wyznacza procesor, a 9,9 ms z niej było dotąd jedną liczbą „reszta”. Ten PR rozbija ją na części, żeby etapy odchudzania dało się rozliczyć. Zwykła gra się nie zmienia.

## Co się zmienia w `?koszt=miasto`
- Baza jest co drugie okno: 6 części (cień, kreska, efekty, meble, dalekie miasto, symulacja), 7 baz, 13 okien, 5 min 51 s. Połowa pikseli, odbicia i obrys zostają w `?koszt=panel`.
- Reszta: pozy, sprężyny, drony, auta, kafle, HUD, pytanie do karty, inne. Rysowanie: cień, bufor, obraz, efekty. W wierszu są raz, jako średnia baz.
- Przed każdym oknem stała pętla (ok. 2 ms, 15 powtórzeń, bez pięciu najwolniejszych) mierzy tempo procesora. Rozrzut baz jest podany także po korekcie na to tempo.
- Czas procesora obejmuje teraz HUD, który React rysuje po klatce (wcześniej wypadał z pomiaru), więc bywa większy niż 24.12. Średnia klatki liczy się tak samo.
- Wiersz 13 okien ma poniżej 2000 znaków: wywołania i trójkąty bazy są raz, a „GPU brak” tylko w nagłówku.

## Jak
- `WorkSplit` (`engine/perf/frame-work.ts`) przypisuje każdą chwilę dokładnie jednej, najgłębszej części, więc suma części to czas procesora. Krok symulacji jest jedną częścią, cokolwiek w nim działa.
- `countCityWork` (engine) i `countSessionWork` (app) stają przed wywołaniami od zewnątrz, dopiero gdy pomiar rusza. W kodzie gry nie ma żadnego licznika; `spring-bones.ts` bez zmian.

## Sprawdzone
@@

## Czego ten PR nie mówi
- Czasów z telefonu: pomiar robi użytkownik po wdrożeniu. Czy rozrzut baz po korekcie zejdzie do 1 ms (dziś 4,8), pokaże dopiero telefon.
- „obraz” to także wybór siatek do narysowania i sonda odbić, „kafle” to strumień kafli sesji bez budowania ich siatek (te są w „inne”).
- Korekta na tempo zakłada, że klatkę wyznacza procesor. Przy oknie „przy granicy” nic nie znaczy.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
