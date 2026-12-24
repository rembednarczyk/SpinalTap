## Co

Linia GPS omija ławki, donice, skrzynie i stragany (trasa „pierwsze 2 godziny”, T3 nr 1; problemy 5 i 6 z pomiaru T1 3.12).

## Przyczyna

`paintSolids` (`walk-grid.ts`) pomijał każdą część bryły mniejszą od progu 2 m × 1,5 m. Stragany w (268; -81) i (237; -75) to blat, słupki i pudła, z których żadna część osobno nie przechodziła progu; ławki i donice przed Neon Koi i kliniką też. Gracz idący za linią stawał przy nich na 3–5 s (6–25 s na przebieg aktu I).

## Wzorzec

Przestrzeń konfiguracji (Lozano-Pérez 1983) i promień agenta jak w Recast: rasteryzacja konserwatywna części wyższej od kroku, poszerzonej o promień ciała 0,38 m (`touchPolygon`, test osi rozdzielających). Różnica od wzorca: drobna bryła nie blokuje, tylko podnosi koszt (komórka dotknięta 6, ze środkiem w obrysie 40 i bez kroku po skosie; chodnik 2), bo blokada odcinała 336 komórek podwórek za latarnią w przejściu na jedną komórkę. `pullStraight` (`route.ts`) prostuje linię przez takie komórki tylko tam, gdzie szła ścieżka.

## Dowód

- `gps-route.test.ts`: nowy test (4 trasy) pada na main (trasy dochodzą do brył na 0 m), z poprawką odstęp ≥ 0,38 m.
- T1 na ziarnach 77, 1, 2, 3, 4, 5: zero zatorów przy linii GPS (wcześniej 6–25 s), żadne ziarno nie utyka. Ziarno 2: 275 s / 1347 m → 268 s / 1375 m; ziarno 3: 117 s / 502 m → 109 s / 534 m; ziarno 4: 172 s / 748 m → 150 s / 773 m. Obejście ławek kliniki i Koi to ok. 5 m (szczelina 1,2 m węższa niż komórka 2 m).
- Budowa siatki: mediana 96 → 115 ms; trasa 900 m: 19 → 20–32 ms.
- Bot T1 (tylko test): bez naboi dostaje cztery magazynki (`resupplies` w raporcie), bo nie przeszukuje ciał; ziarno 2 po walce z 10 wrogami wracało z pustą bronią i przekraczało limit 600 s. Opisane w `trasa-2h.md`.
- Bez zmian w `sim` i `core`, złote hashe nietknięte. typecheck, lint, depcheck, `test:related`, `gps-*`, `m4-*`, `minimap-*`, `route-act-one`, `test-time`, `i18n-scan` zielone.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
