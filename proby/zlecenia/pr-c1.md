Na telefonie, którego karta graficzna nadąża, gra przygotowuje trzecią klatkę, zanim karta skończy poprzednie dwie (ADR-0079 C1, G-2103). Obraz i symulacja się nie zmieniają.

## Co się poprawi dla gracza
W pomiarach użytkownika (26.12, `?koszt=karta`, to samo ustawienie włączone tylko na okno pomiaru):

| Miejsce | Klatka dziś | Z trzema klatkami | p95 dziś | p95 z trzema |
|---|---|---|---|---|
| Krakowskie Przedmieście | 37,5 ms | 30,8 ms | 56-63 ms | 48,8 ms |
| Rynek | 29,0 ms | 26,1 ms | 50-54 ms | 36,4 ms |

Tej wersji na telefonie jeszcze nie zmierzono.

## Co się zmienia
- **`GpuPacer`:** trzy klatki w locie, gdy 60 ostatnich klatek było gotowych najwyżej 300 ms po narysowaniu (1-2 s gry). Dwie w pozostałych przypadkach: na starcie, na wolnej karcie, po utracie kontekstu i po powrocie z tła.
  - Mierzony czas zamiast nazwy karty, bo obejmuje też słaby telefon, a wolna karta nie wyjdzie na szybką: sygnał gotowej klatki może się tylko spóźnić.
  - Dlaczego 60 klatek: jedna szybka klatka, jeszcze bez miasta, nic nie mówi o następnych. Start tytułu na SwiftShader ma ok. 30 klatek, więc zostaje przy dwóch. Ceną jest 1-2 s z dwiema klatkami po każdym zacięciu ponad 300 ms.
  - Sprostowanie: opis commita `a0b9c68af` podaje, że bez tego warunku tytuł startował dłużej. To się nie potwierdziło: policzone wprost w przeglądarce, tamta wersja też nie miała na starcie trzech klatek w locie, a czasy 51-73 s to rozrzut maszyny.
- **Ekran ładowania:** klatki rozgrzewki dalej najwyżej dwie naprzód, na każdej karcie (`canWarmUp`).
- **`?koszt=karta`:** okno „2 klatki w locie” w miejscu „3 klatki w locie”, liczba okien i czas biegu bez zmian. „Równe 30 kl./s” idzie teraz z trzema klatkami.
  - Żadne okno nie luzuje już ogranicznika, więc wynik nie twierdzi, że ogranicznik nie blokuje klatki, gdy ten wstrzymywał rysunek. Mówi wtedy, że pomiar tego nie sprawdza.
  - Kartę wskazuje przez wstrzymania tylko wtedy, gdy sama na pewno pracuje tak długo jak klatka. Bez tego atrapa z kartą 13 ms i spóźnionym sygnałem dawała fałszywe „klatkę trzyma karta”.
- **Nagłówek wyniku** podaje przeglądarkę, np. `Chrome 143` albo `Chrome 143 WebView`. Bez modelu telefonu, systemu i pełnej wersji. Nic nie jest wysyłane.

## Czego nie wprowadzono: pytanie karty na początku odświeżenia
Oszczędza procesor w pustych odświeżeniach, ale nie skraca klatki. Pytanie pada przed przygotowaniem klatki, więc sygnał, który przyszedłby w jego trakcie, czeka do następnego odświeżenia. Na atrapie ulicy z trzema klatkami: 31,7 ms wobec 31,7, na atrapie Rynku 25,0 wobec 24,7. Puste odświeżenia i tak prawie znikają (3,0 → 0,1 ms procesora na klatkę).

## Dowód
Atrapa telefonu dobrana do pomiarów z 26.12 (średnia z sześciu ziaren):

| | Klatka, 2 → 3 | p95 | Od ruchu gałki do obrazu |
|---|---|---|---|
| ulica | 37,2 → 31,7 ms | 51,6 → 39,5 | 69,6 → 66,7 ms |
| Rynek | 29,0 → 24,7 ms | 38,3 → 35,3 | 55,4 → 54,2 ms |
| karta 45 ms, sama trzyma klatkę | 45,1 → 45,2 ms | 50,8 → 51,2 | 122 → 167 ms |

- **Koszt:** gdy klatkę trzyma sama karta, trzecia klatka nic nie skraca, a obraz spóźnia się o jeszcze jedną klatkę karty.
- **Kolejka:** karta 45 i 90 ms najwyżej trzy klatki, 500 ms najwyżej dwie (`frames-in-flight.test.ts`).
- **Symulacja:** ok. 60 kroków na sekundę przy dwóch i trzech klatkach.
- **Czyszczenie kolejki:** testy utraty kontekstu, długiej przerwy bez odświeżeń (tło, wczytanie zapisu) i rozgrzewki (`gpu-pacer.test.ts`).
- **Mutacje:** `docs/mutacje/adr0079-c1.json`, 12 z 12 zgodnie z oczekiwaniem, progi 300 ms i 60 klatek z obu stron.
- **Bramki lokalnie:** 7 z 7 zielone, hashe bez zmian. Po nich zmieniły się tylko komentarze i nazwa jednego testu.
- **Przeglądarka bez karty (SwiftShader):** na starcie tytułu najwyżej dwie klatki w locie, tak samo jak z limitem dwóch. Z `e2e/gpu-queue.spec.ts` przeszły podgląd postaci (1 klatka naprzód, limit 3) i powrót po utracie kontekstu, oba na pierwszej, łagodniejszej wersji reguły.
- **Test tytułu z tego speca lokalnie nie przeszedł** trzy razy na trzy: tytuł nie był gotowy w 60 s. Na tej maszynie start trwa 51-73 s, a z limitem dwóch 51-58 s, więc próg jest na granicy. Kolejkę zmierzył osobny skrypt bez tego progu: 2, 1, 1 klatki naprzód przy limicie 3. Rozstrzyga CI.

## Czego nie sprawdzono
- Prawdziwego telefonu z tą wersją: klatki, nagrzewania i tego, czy opóźnienie sterowania czuć.
- Marszu, tłumu i nowego wyglądu.
- Równych 30 kl./s z trzema klatkami. Rozstrzygnie to nowy pomiar.

## Adresy pomiaru po wejściu na main
- Rynek: <https://seki-senshi.onrender.com/?quality=high&crowd=off&koszt=karta>
- Krakowskie: <https://seki-senshi.onrender.com/?quality=high&crowd=off&koszt=karta,ulica>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
