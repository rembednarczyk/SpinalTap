## Co
ADR-0115 krok B3b3b2c: mapa świata i jej sceny liczą się przy pierwszej potrzebie, nie przy imporcie `@seki/sim`. Wynik dla gracza bez zmian.

- 39 list scen jako `lazyArray`; nowy pomocnik `lazyFields`; Pomnik i Głaz Katowski oraz pawilon B Dworca jako funkcje; grupy świateł z getterem `lamps` (zwykła tablica); `lazyNav` dla `METRO_NAV` i `WORLD_NAV`, streamer bierze zwykły graf `worldNav()`; pola chunków `terrain`, `decks`, `rooms` jako gettery; `interiors()` z własną pamięcią modułu; podłoga pokoju kapsułowego jako liczba planu 1,22 z testem równości z gruntem.
- `parked-cars` i `barrier-room` biorą trasy z `traffic-net.ts`.
- `tools/topo-review.sh`: `map_re` obejmuje pliki treści z położeniami (uwaga k1436).
- Podział: indeks Alchemii z nawigacją, `metro-door`, `t1-dress`, `t2-dress`, girlandy, `ck-stage` i reeksport fasady w indeksie treści idą do B3b3b2d (plan w ADR-0115).

## Liczby
Sonda wywołań przy imporcie (main → gałąź): sama mapa świata 33 218 → 11 708 (29 → 11 instrukcji), cały `@seki/sim` 33 619 → 29 611 (32 → 15). Gorący czytelnicy (lekcja z #1436): `interiorAt` mediana 0,40 µs main, 0,43 µs gałąź; `SceneLamps.update` +0,2%; `GroundField.heightAt` jak main. Kroki miasta +1,6%, determinism −1,3%, sesja +3,2% przy dużym rozrzucie (maszyna dzielona).

## Testy
Skróty w czterech kolejnościach pierwszych odczytów równe main (886–985 kluczy), złoty hash bez zmian, `hashes:check`, `tables:check`, `scan:diff` 4803 → 4803, zapis bajt w bajt jak main. Nowe testy: `places-ghosts` (19 modułów nad duchami, zapadka dla `world-map` i indeksu), `world-map-lazy`, `lazy-hot-readers`, `capsule-floor`. Sondy mutacyjne 73/77 czerwone (4 zielone zależą od grafu Alchemii, B3b3b2d). Bramki lokalnie przed i po scaleniu main zielone.

## Nie sprawdzono
e2e i gra w przeglądarce, czas klatki z rendererem, telefon. Przegląd `topography-curator` i `change-verifier` w toku.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
