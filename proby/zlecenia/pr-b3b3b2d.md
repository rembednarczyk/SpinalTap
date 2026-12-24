## Co
ADR-0115 krok B3b3b2d (sim): indeks Alchemii z grafem nawigacji, `metro-door` (przejście z hali metra B do P-1), `t1-dress`, `t2-dress`, girlandy Placu Zamkowego i targu z indeksem rzeczy ulicy, role sceny przed CK oraz indeks treści liczą się przy pierwszej potrzebie. Indeks treści eksportuje `trafficRoutes()` z `traffic-net.ts` zamiast `TRAFFIC_ROUTES` z fasady; fasada zostaje tylko dla systemów.

- 4 eksporty przejścia z hali metra są teraz funkcjami `metroDoor*()` (wartości równe).
- `world-map` i indeks treści wyszły z zapadki do testu nad chunkami-duchami; `world-map-lazy` nie wczytuje już Alchemii przed pomiarem; nowy test w `lazy-hot-readers` pilnuje, że gorące pętle czytają zwykłe rekordy.
- `tools/topo-review.sh`: `map_re` o `world/(ground|streaming)` i `content/(interior-floors|room-dressing-)` (uwaga k1442).
- ADR-0115: „Wykonanie (B3b3b2d)”, dług B3c.

## Wzorzec
Lazy Load (Fowler, PoEAA) jako Virtual Proxy (GoF), Spatial Partition (Nystrom), World Partition (Unreal), memoizacja z grafem zależności. Gorący czytelnik dostaje zwykłą tablicę albo funkcję z własną pamięcią (lekcja z #1436 i #1442). Różnice w ADR-0115.

## Liczby
- Import całego `@seki/sim`: 20 257 wywołań treści chunków z 2 instrukcji (main: 29 611 z 15). Zostaje sieć ruchu dla systemów i 5 wywołań bazowych.
- Import samej mapy świata 0,6 s (main 2,0 s), indeksu treści 0,7 s (main 3,8 s), z hakami sondy.
- `bench:ab` w parach: kroki miasta −5,6%, `determinism.test.ts` −0,8%, sesja +1,6% (w rozrzucie), 15 dotkniętych plików testów −4,5%.
- Gorące odczyty równe main; `stageStop` +0,01 µs przez `roles()` (opisane w ADR).

## Wynik równy main
Skróty scen, miejsc, postaci, nawigacji i rzeczy ulicy w 4 kolejnościach pierwszych odczytów równe main (różnią się tylko nazwy 4 eksportów przejścia i brak `TRAFFIC_ROUTES` w indeksie). Złoty hash bez zmian, `hashes:check`, `tables:check` zielone, `scan:diff` 4803 → 4803, zapis bajt w bajt jak main.

## Bramki (lokalnie)
typecheck, lint, depcheck, code-health, i18n-scan; sim, core, persistence 3786 testów; engine i app 3068; narzędzia Alchemii 186; build; sondy mutacyjne 92/107 czerwone (15 zielonych to grupy Alchemii, które nie pytają mapy); smoke bez M0 3/3.

## Nie sprawdzono
Rozmiar paczki i start w przeglądarce wobec main, pełne zestawy sim i app w parach z main, pełne e2e (CI), telefon.

Nit bez amend: commit `bb510278` podaje „36 list”, powinno być 38 (poprawione w treści `dd60a90b`).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
