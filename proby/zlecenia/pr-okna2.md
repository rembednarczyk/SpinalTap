Naprawia: G-2048, G-2165, G-2064, G-2049, G-2050

Okna na padzie i klawiaturze oraz wysiadanie z zastawionego auta. Cztery usterki odtworzone na bazie i naprawione, do piątego wpisu dopisane brakujące testy.

## Zmiana
- **Strzałki rząd po rzędzie (G-2048, G-2165).** Wspólna nawigacja brała tylko cel w stożku 45°. Z lewej zakładki ustawień mijała wiersze leżące z boku, a w Breachu pod dwoma pierwszymi polami stożek był pusty, więc strzałka nic nie robiła. To jedna przyczyna i jedna poprawka, stąd wspólny commit. W dół i w górę cel jest teraz w najbliższym rzędzie, element najmniej z boku. Karty sklepu stojące obok siebie, a w ekwipunku miejsca na postaci i plecak, mają osobne rzędy: strzałka idzie najpierw swoją kolumną, a do sąsiedniej przechodzi dopiero z jej końca. W bok najpierw idzie sąsiad z tego samego rzędu. Reguły Breacha bez zmian.
- **Suwak i przycisk obok.** Suwak zużywa lewo i prawo, dlatego w dół przechodzi z niego do przycisku po prawej w tej samej linii (ilość, potem „Sprzedaj”). Bez tego część przycisków sprzedaży była nieosiągalna.
- **Tab zostaje w oknie (G-2064).** Przeciek był w każdym oknie nad grą, nie tylko w czekaniu. Jedna pułapka obejmuje czekanie, ekran końca, pauzę, śmierć, sklep, łup, Breacha, kiosk i telefon. Po zamknięciu fokus wraca tam, gdzie był. Otwarcie okna nadal nie przenosi fokusu. Karta postaci zostaje bez pułapki, bo Tab jest jej klawiszem.
- **Wysiadanie (G-2049).** Podpowiedź i odmowa czytają tę samą regułę wolnego miejsca. W aucie zastawionym z każdej strony podpowiedź mówi „Brak miejsca, by wysiąść” / „No room to get out”. Pytanie leci tylko poniżej 3 m/s.
- **Dosuwanie Seki do ściany (G-2050).** Tylko testy, w nowym pliku; trzy mutacje z wpisu teraz padają.

## Pomiary
Nawigacja: samo UI w Chromium, 45 stanów okien × 667 × 375, 854 × 480 i 1280 × 720 × polski i angielski (270 układów).

| okno | rozmiar | język | nieosiągalne przed | po |
|---|---|---|---|---|
| autorzy | wszystkie trzy | en | 1 | 0 |
| ekwipunek (dwa stany) | 854 × 480 | pl, en | 1 | 0 |
| sklep Oyajiego, sprzedaż | 1280 × 720 | en | 6 | 0 |
| pozostałe układy | wszystkie | pl, en | 0 | 0 |
| razem | | | 13 | 0 |

Elementy minięte strzałką w górę lub w dół: 2864 ruchy przed, 130 po. Te 130 to ruchy w swojej kolumnie obok elementów sąsiedniej (karty sklepu, ekwipunek).

Osobno policzone ruchy w dół i w górę, które w tym samym pasie wysokości trafiają na element bardziej z boku niż przed zmianą, bo poprzednia miara ich nie pokazywała. Pierwsza wersja poprawki miała ich w sklepach 55: strzałka przeskakiwała na suwak sąsiedniej karty, gdy jego karta miała krótszy opis. Teraz w sklepach jest 0. W ekwipunku zostały 22: z plecaka w dół strzałka idzie na „Sortuj” w plecaku zamiast na broń boczną w sąsiedniej kolumnie albo z filtra na przedmiot zamiast na „Zamknij szczegóły”. Pomiar: 13 rozmiarów od 640 × 360 do 1920 × 1080, polski i angielski, 1170 układów, nieosiągalnych 0. Porównanie z bazą obejmuje 798 z nich.

Klinika Mori i yatai prawdziwymi klawiszami w Chromium (1920 × 1080, 1024 × 768, 854 × 480, en): sprawdzone ruchy w dół i w górę kończą tam, gdzie przed zmianą.

Tab: 40 naciśnięć na okno w Chromium, 8 okien (kiosk tylko w teście jednostkowym). Przed zmianą fokus wychodził na HUD w każdym, po zmianie w żadnym.

Koszt pytania o miejsce: 6–48 µs na krok w mieście, 0,13 ms w aucie zamurowanym. Bez szybszego sprawdzania drogi przez ścianę byłoby 1,5 ms.

## Testy
`pnpm dowod` dla nawigacji, pułapki Tab i podpowiedzi wysiadania: test pada bez zmiany, przechodzi z nią. Dla G-2050, gdzie kod się nie zmienia, dowodem są mutacje z wpisu. Mutacje `docs/mutacje/okna-pad-klawiatura.json`: 49 z 49. `pnpm gates` zielone, złote hashe bez zmian. Wszystkie testy `packages/ui`: 590 z 590.

`e2e/settings-nav` sprawdza dodatkowo, że z każdej zakładki ustawień strzałka w dół nie mija wiersza i że strzałki sięgają wszystkiego (dwa rozmiary, dwa języki); lokalnie zielony. Tej rozszerzonej wersji nie uruchomiono na kodzie sprzed zmiany. Pełne e2e robi CI.

Dwie zmiany w starszych testach. `panel-keys-ui` zakładał, że Tab nie wchodzi w okno czekania; teraz sprawdza, że staje na pierwszym przycisku, że Enter wciska właśnie ten przycisk i że bez fokusu Enter czeka (reguła z G-1956 bez zmian). `car-boarding-limits` pyta o `exitPrompt` zamiast usuniętego `canGetOut`, z tymi samymi progami 2,9 i 3,1 m/s.

## Do wiadomości
- Na klawiaturze podpowiedź o braku miejsca ma przed sobą klawisz („[E] Brak miejsca, by wysiąść”), bo HUD dokłada go do każdej podpowiedzi. Bez poprawki tutaj.
- Telefon, kiosk metra oraz zakładki mapa, dziennik, karta i postępy nie mają wspólnej nawigacji strzałkami, tak samo jak przed zmianą. Wniosek z kodu, bez próby w przeglądarce.
- `pushPlayerOut` może przenieść Seki przez cienką ścianę, gdy stoi głęboko w obrysie pojazdu: sprawdzany jest tylko koniec odsunięcia. Zauważone przy testach do G-2050, bez poprawki tutaj.

Nie sprawdzono: prawdziwego pada, telefonu ani czytnika ekranu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
