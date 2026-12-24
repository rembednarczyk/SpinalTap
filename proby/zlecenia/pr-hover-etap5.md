## Co
ADR-0116 etap 5a: wezwania radiowozów Tessenu. Udaremnione przestępstwo wzywa Tessen; radiowóz dojeżdża po grafie pasów, prowadzi go kierowca AI, po interwencji wraca do ruchu. Tytuł przy squash: `feat(sim): wezwania radiowozów Tessenu, graf pasów, A* i kierowca (ADR-0116 etap 5a)` (dwa pierwsze commity mają typ `wip`).

## Wzorce
- Graf pasów i A* z heurystyką czasu jazdy (Hart, Nilsson, Raphael 1968), wyszukiwanie wstecz dla miejsca startu nowej jednostki.
- Kierowca przez `DriveInput`: pure pursuit (Coulter 1992), prędkość jak w modelu podążania Gippsa (1981), przewidywanie ruchu innych aut na 2 s.
- Maszyna stanów `respond` → … → `return` (State, GoF / „Game Programming Patterns”); daleko od gracza jazda bez fizyki (LOD symulacji).
Szczegóły i różnice: ADR-0116 „Wykonanie (etap 5a, 6.12)”.

## Liczby
- Graf: 563 węzły, 773 krawędzie, 285 łuków; zapytanie A* 0,19 ms (mediana).
- Krok bez wezwania (`bench:ab`, 6 par): high −7,7%, off −4,9% (szum).
- Zapis bez zmian (v55), złoty hash bez zmian.

## Dowody
- Bez przewidywania ruchu test ziarna 9 pada (12 401 J), z nim poniżej 5000 J.
- Bez zmiany `isPoliceCar` test przejęcia pada.
- depcheck: 222 cykle przed b7374331, 0 po.

## Bramki
typecheck, lint, depcheck, code-health, test:related (295), sim/core/persistence 3821, app 791, hashes:check, build. Po scaleniu main (E0, G-1141, G-1143): typecheck i testy hover/determinism/zmienione 25/25.

## Ryzyka i znaleziska
- Przycięcie 0,65–1,6 s przy pierwszym wezwaniu (budowa grafu): G-1161.
- Radiowóz stoi na pasie, gdy ulica nie mieści zjazdu: G-1160.
- Trasy Śródmieścia bez połączenia w grafie: G-1159.
- `traffic-system.ts` 685 linii (za długi już przed zmianą).
- Najdłuższy nowy test 5,5 s przy load 8,5.

## Dalej
5b: zapis (v56, chyba że wcześniej weźmie go ADR-0119 E1) z migracją i bramką „zapis w trakcie dojazdu”, załoga. 5c: syrena i zjeżdżanie ruchu.

## Czego nie sprawdzono
Przeglądarka i telefon, wezwania poza Grafą w teście sesji, trzy jednostki naraz, e2e (CI).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
