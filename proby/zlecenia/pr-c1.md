Na telefonie, którego karta graficzna nadąża, gra przygotowuje trzecią klatkę, zanim karta skończy poprzednie dwie (ADR-0079 C1, G-2103). Obraz i symulacja się nie zmieniają.

## Co się poprawi dla gracza
W pomiarach użytkownika (26.12, `?koszt=karta`, to samo ustawienie włączone tylko na okno pomiaru):

| Miejsce | Klatka dziś | Z trzema klatkami | p95 dziś | p95 z trzema |
|---|---|---|---|---|
| Krakowskie Przedmieście | 37,5 ms | 30,8 ms | 56-63 ms | 48,8 ms |
| Rynek | 29,0 ms | 26,1 ms | 50-54 ms | 36,4 ms |

Tej wersji na telefonie jeszcze nie zmierzono.

## Co się zmienia
- **`GpuPacer`:** trzy klatki w locie, gdy ostatnia gotowa klatka skończyła się najwyżej 300 ms po narysowaniu. Dwie w pozostałych przypadkach: zanim pierwsza jest gotowa, na wolnej karcie, po utracie kontekstu i po powrocie z tła.
  - Mierzony czas zamiast nazwy karty, bo obejmuje też słaby telefon, a wolna karta nie wyjdzie na szybką: sygnał gotowej klatki może się tylko spóźnić.
- **Ekran ładowania:** klatki rozgrzewki dalej najwyżej dwie naprzód, na każdej karcie (`canWarmUp`).
- **`?koszt=karta`:** okno „2 klatki w locie” w miejscu „3 klatki w locie”, liczba okien i czas biegu bez zmian. „Równe 30 kl./s” idzie teraz z trzema klatkami.
  - Żadne okno nie luzuje już ogranicznika, więc wynik nie twierdzi, że ogranicznik nie blokuje klatki, gdy ten wstrzymywał rysunek. Mówi wtedy, że pomiar tego nie sprawdza.
  - Kartę wskazuje przez wstrzymania tylko wtedy, gdy sama na pewno pracuje tak długo jak klatka. Bez tego atrapa z kartą 13 ms i spóźnionym sygnałem dawała fałszywe „klatkę trzyma karta”.
- **Nagłówek wyniku** podaje przeglądarkę, np. `Chrome 143` albo `Chrome 143 WebView`. Bez modelu telefonu, systemu i pełnej wersji. Nic nie jest wysyłane.

## Czego nie wprowadzono: pytanie karty na początku odświeżenia
Oszczędza procesor w pustych odświeżeniach, ale nie skraca klatki. Pytanie pada przed przygotowaniem klatki, więc sygnał, który przyszedłby w jego trakcie, czeka do następnego odświeżenia. Na atrapie ulicy z trzema klatkami: 31,8 ms wobec 31,7. Puste odświeżenia i tak prawie znikają (3,1 → 0,1 ms procesora na klatkę).

## Dowód
Atrapa telefonu dobrana do pomiarów z 26.12 (średnia z sześciu ziaren):

| | Klatka, 2 → 3 | p95 | Od ruchu gałki do obrazu |
|---|---|---|---|
| ulica | 37,3 → 31,7 ms | 51,7 → 39,6 | 69,8 → 66,7 ms |
| Rynek | 29,1 → 24,6 ms | 38,5 → 35,4 | 55,4 → 54,4 ms |
| karta 45 ms, sama trzyma klatkę | 44,9 → 45,0 ms | 50,7 → 50,8 | 121 → 166 ms |

- **Koszt:** gdy klatkę trzyma sama karta, trzecia klatka nic nie skraca, a obraz spóźnia się o jeszcze jedną klatkę karty.
- **Kolejka:** karta 45 i 90 ms najwyżej trzy klatki, 500 ms najwyżej dwie (`frames-in-flight.test.ts`).
- **Symulacja:** ok. 60 kroków na sekundę przy dwóch i trzech klatkach.
- **Czyszczenie kolejki:** testy utraty kontekstu, długiej przerwy bez odświeżeń (tło, wczytanie zapisu) i rozgrzewki (`gpu-pacer.test.ts`).
- **Mutacje:** `docs/mutacje/adr0079-c1.json`, 12 z 12 zgodnie z oczekiwaniem, próg 300 ms i obie liczby klatek z obu stron.
@E2E@

## Czego nie sprawdzono
- Prawdziwego telefonu z tą wersją: klatki, nagrzewania i tego, czy opóźnienie sterowania czuć.
- Marszu, tłumu i nowego wyglądu.
- Równych 30 kl./s z trzema klatkami. Rozstrzygnie to nowy pomiar.

## Adresy pomiaru po wejściu na main
- Rynek: <https://seki-senshi.onrender.com/?quality=high&crowd=off&koszt=karta>
- Krakowskie: <https://seki-senshi.onrender.com/?quality=high&crowd=off&koszt=karta,ulica>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
