Naprawia: G-2150, G-2151, G-2007

Trzy usterki radiowozów i ruchu przy stojących autach. Każda ma osobny commit i test, który pada bez poprawki.

## Zmiana
- **Radiowóz na wezwaniu widzi auta zaparkowane przy ulicy (G-2150).** To bryły mapy, nie pojazdy, więc nic ich nie czytało. Na Biernackiego zjazd do krawężnika kończył się w zaparkowanym aucie, a na Narutowicza radiowóz ocierał jedno, wychodząc z zakrętu 1,1 m od swojej linii. Teraz zjazd kończy się 0,4 m od takiego auta, a przed autem, które zaczepiłby poza linią, radiowóz zwalnia. Zostawia im 5 cm. Z 712 zaparkowanych aut mapy 709 stoi co najmniej 1,4 m od osi pasów, więc ich rzędy go nie zatrzymują i nie zwalniają. Bliżej stoją trzy: Plac Zamkowy S 55 (1,08 m) i S 28,5 (1,36 m) oraz 3 Maja, trasa 26, S 410 (1,26 m). Pierwsze zachodzi 4 cm na jego tor, więc odsuwa się od niego w swoim pasie, najwyżej o 0,3 m. Przed autem stojącym głębiej w pasie staje. Nie pojawia się też na ulicy tuż przed takim autem. Pyta tylko o auta w pobliżu. W pościgu Tessenu bez zmian.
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

Drugi zestaw, 93 sceny z drugim wezwaniem i powrotem: dojechało 96 i 97, mediana 25,8 s bez zmian, uderzenia w zaparkowane 9 i 0. Na ulicach bez takich aut przebieg jest identyczny co do kroku (Grafa i 3 Maja: 32 z 32 scen).

## Do wiadomości
- **Powrót z Biernackiego:** w drugim zestawie doszły 4 uderzenia w ścianę (S 562, 12-19 kJ), a znikło 6 słabszych. Radiowóz wychodzi tam z ostrego zakrętu 3-4 m szeroko. Baza robi to samo: przy wezwaniu z S 480 uderza w to miejsce z 17,5 i 21,8 kJ. Wcześniej zasłaniał to start z pozycji zaczepionej o zaparkowane auto. Do osobnego wpisu, bo wymaga zmiany jazdy w zakręcie.
- Małe auto ruchu, które wcześniej przeciskało się na tym załamaniu o 10 cm od porzuconego auta, teraz też staje.
- Gdy z porzuconymi jest na ulicy więcej radiowozów niż trzy, następny jedzie tylko z trasy, którą gra i tak trzyma w pamięci. Gdy takiej nie ma, nikt nie jedzie.

## Testy
`pnpm dowod` dla każdego wpisu: pada bez zmiany, przechodzi z nią. Mutacje `docs/mutacje/radiowoz-zaparkowane.json` z progami automatycznymi: 71 z 71. `pnpm gates`: zielone (lint po poprawce trzech miejsc w testach puszczony drugi raz). Wszystkie testy `police*`, `traffic*` i `determinism*` zielone. Złote hashe i migawki `police-unit-golden` i `traffic-golden` bez zmian.

Dwa starsze testy (`police-block-rules`, `police-kept-on-hunt`) budowały radiowóz bez foteli. Dostały je, bo zasada czyta teraz, czy ktoś go prowadzi; oczekiwania bez zmian.

Wrak zwykłego auta ruchu (bez fizyki) sprawdzony tylko w kodzie: czyta go istniejąca reguła nadwozi (`giveWayToBody`).

Nie sprawdzono: gry w przeglądarce (zmiana tylko w `packages/sim`, bez e2e).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
