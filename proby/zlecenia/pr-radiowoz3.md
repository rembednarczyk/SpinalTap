Naprawia: G-2151, G-2007

Część G-2150: na Hipotecznej radiowóz nadal uderza w zaparkowane auto, słabiej niż dotąd. Wpis zostaje otwarty.

Trzy usterki radiowozów i ruchu przy stojących autach. Każda ma osobny commit i test, który pada bez poprawki.

## Zmiana
- **Radiowóz na wezwaniu widzi auta zaparkowane przy ulicy (G-2150).** To bryły mapy, nie pojazdy, więc nic ich nie czytało. Na Biernackiego zjazd do krawężnika kończył się w zaparkowanym aucie, a na Narutowicza radiowóz ocierał jedno, wychodząc z zakrętu 1,1 m od swojej linii. Teraz zjazd kończy się 0,4 m od takiego auta, a przed autem, które zaczepiłby poza linią, radiowóz zwalnia (na Hipotecznej za późno, niżej). Zostawia im 5 cm. Z 712 zaparkowanych aut mapy 709 stoi co najmniej 1,4 m od osi pasów, więc ich rzędy go nie zatrzymują i nie zwalniają. Bliżej stoją trzy: Plac Zamkowy S 55 (1,08 m) i S 28,5 (1,36 m) oraz 3 Maja, trasa 26, S 410 (1,26 m). Pierwsze zachodzi 4 cm na jego tor, więc odsuwa się od niego w swoim pasie, najwyżej o 0,3 m. Przed autem stojącym głębiej w pasie staje. Nie pojawia się też na ulicy tuż przed takim autem. Pyta tylko o auta w pobliżu. W pościgu Tessenu bez zmian.
- **Ruch hamuje przed stojącym autem, w które wychyliłby się na ostrym zakręcie (G-2151).** Auto ruchu czytało auta z fizyką przy linii swojego pasa i na jego szerokość, a na ostrym załamaniu trasy 95 przy Turystycznej jego przód wychyla się w bok. Tak samo uderzało w auto graczki, wrak i zaparkowany radiowóz (18-27 kJ). Teraz przykłada swoje nadwozie na drodze przed sobą do aut, które stoją albo zaraz staną (poniżej 3 m/s), i staje metr przed miejscem zetknięcia.
- **Radiowóz z martwą załogą nie zajmuje miejsca w pościgu (G-2007).** Zostaje na ulicy jako auto porzucone, a następny wyjeżdża w ciągu sekundy, nie po końcu kontaktu (do 192 s). Liczba radiowozów na poziom (1, 2, 3) i odstępy bez zmian.

## Pomiar przed i po
80 scen: 8 ziaren, ruch mały i duży, 5 ulic.

| | przed | po |
|---|---|---|
| dojechało | 75 | 75 |
| mediana dojazdu | 28,1 s | 28,1 s |
| suma czasów dojazdu | 2100 s | 2104 s |
| postoje ponad 60 s | 5 | 5 |
| uderzenia w zaparkowane | 28 (do 3,2 kJ) | 0 |
| uderzenia z ruchem | 3 (do 18,3 kJ) | 2 (do 0,8 kJ) |
| uderzenia w ścianę | 3 (do 13,1 kJ) | 3 (do 13,1 kJ) |

Drugi zestaw, 93 sceny z drugim wezwaniem i powrotem: dojechało 96 i 97, mediana 25,8 s bez zmian, uderzenia w zaparkowane 9 i 0. W pierwszym zestawie przebieg jest identyczny co do kroku na Grafa i 3 Maja, trasa 25 (32 z 32 scen), a na Turystycznej w 12 z 16. W drugim zestawie na Grafa zmieniła się jedna scena (wezwanie S 240, ziarno 17: dojazd 43,2 i 34,9 s).

Plac Zamkowy, trasa 60, 35 scen (wezwania S 90, S 110 i S 135, także z graczką blisko zaparkowanego auta): mediana dojazdu 25,1 i 25,5 s, najdłuższy postój 6 s w obu wersjach, uderzenia w zaparkowane tylko na bazie (w każdej scenie z wezwaniem S 135).

## Do wiadomości
- **Hipoteczna, trasa 119, zostaje (G-2150):** niezależna kontrola na ulicach spoza tabeli: w 15 z 16 przejazdów z wezwań S 125, S 140 i S 160 radiowóz uderza w zaparkowane auto przy S 115-116 (1,2-5,4 kJ), w szesnastym w ścianę (4,5 kJ). Na bazie były tam po dwa uderzenia na przejazd, do 20 kJ. Wychodzi z zakrętu 2-3 m w bok od linii, przyspiesza i hamuje dopiero 5 m przed autem.
- **Inne ulice z tej kontroli:** Peowiaków bez uderzeń w zaparkowane (na bazie do 21,1 kJ), zostaje uderzenie w ścianę przy S 17-20 (3,3-9,1 kJ, na bazie do 12,1 kJ). Żołnierzy Niepodległej, S 60: dwa nowe lekkie uderzenia w ścianę, do 1,8 kJ. Hipoteczna S 3: ściana 9,9-34,3 kJ w każdym przejeździe, tak samo na bazie.
- **Powrót z Biernackiego:** w drugim zestawie doszły 4 uderzenia w ścianę (S 562), a znikło 6 słabszych. Po wezwaniu z S 500 i drugim wezwaniu radiowóz uderza tam w 4 z 4 dodatkowych ziaren, do 22,8 kJ; na bazie w tych scenach najwyżej 0,6 kJ. Wychodzi z ostrego zakrętu 3-4 m szeroko. Baza robi to samo przy wezwaniu z S 480 (17,3-21,8 kJ). Wcześniej zasłaniał to start z pozycji zaczepionej o zaparkowane auto. Wpis G-2164, bo wymaga zmiany jazdy w zakręcie.
- **Uderzenie w autobus, którego nie ma na bazie:** drugi radiowóz pojawia się tuż przy autobusie trasy 13 (S 1627, 13,2 kJ, wezwanie na trasie 70, ziarno 11, mały ruch). Jedna scena z 93.
- **Łącznik przy Kalinowszczyźnie** (z trasy 101 na 96) przechodzi przez zaparkowanego hatchbacka (2381, 422). Żaden patrol nie dojeżdża tamtędy na te dwie trasy, gdy droga ma do 400 m. Gdyby jechał, stanąłby. Do poprawy w danych mapy.
- Małe auto ruchu, które wcześniej przeciskało się na tym załamaniu o 10 cm od porzuconego auta, teraz też staje.
- Gdy z porzuconymi jest na ulicy więcej radiowozów niż trzy, następny jedzie tylko z trasy, którą gra i tak trzyma w pamięci. Gdy takiej nie ma, nikt nie jedzie.

## Testy
`pnpm dowod` dla każdego wpisu: pada bez zmiany, przechodzi z nią. Mutacje `docs/mutacje/radiowoz-zaparkowane.json` z progami automatycznymi: 94 z 94. `pnpm gates`: zielone. Wszystkie testy `police*`, `traffic*` i `determinism*` zielone. Złote hashe i migawki `police-unit-golden` i `traffic-golden` bez zmian.

Dwa starsze testy (`police-block-rules`, `police-kept-on-hunt`) budowały radiowóz bez foteli. Dostały je, bo zasada czyta teraz, czy ktoś go prowadzi; oczekiwania bez zmian.

Wrak zwykłego auta ruchu (bez fizyki) sprawdzony tylko w kodzie: czyta go istniejąca reguła nadwozi (`giveWayToBody`).

Nie sprawdzono: gry w przeglądarce (zmiana tylko w `packages/sim`, bez e2e).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
