# Brief: ADR-0115 B3c8d (zwalnianie kafli włączone w grze)

Rola: lublin-rozrost. Gałąź `feat/mapa-kafle-b3c8d` od origin/main (po B3c8c #1694). Tylko nowe commity, bez amend/reset, bez push. Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c8d-raport.md`. Budżet startu 40 tys.

## Cel (ADR-0115, „Etapy”, wiersz B3c8d)
`release` włączone w grze (app): dzierżawy stron GPS do pomalowania (k1657, v1657), śpiących przy wczytaniu i kafli stacji metra, `crimeInReach` (#1650), postój w pasie histerezy (v1657), wiszące żądanie kafla bez limitu czasu, pomiar pamięci. Kryterium: wynik równy main, mniej pamięci z dala od części miasta; złoty hash, migawka NPR i budżety bez zmian.

## Wejścia
- ADR-0115: wiersz B3c8d w „Etapy” (grep `| B3c8d`), akapit „Strumień (`release`, `hold`)” (grep), sekcje „Zostaje” po B3c8b2, B3c8b3, B3c8b3b i B3c8c (grep „B3c8d” daje linie). Bez czytania całego ADR.
- Mapa kodu toru `docs/tory/lublin-kod.md` (kafle, strumień, app).
- Kroki: `docs/agenci-kroki/lublin-pomiary.md`, `dowod.md`, `bramki.md`, `czekaj.md`.

## Warunki z poprzednich weryfikacji (wprost)
Z v1694 (B3c8c):
- warunek: test przypinający słupy (`utility-poles.ts:48` ze zwykłą Map przeżywa) i `keyedAt` (`map-reach.ts:40` z własną Map przeżywa) osobno;
- warunek: `robodogs.ts` `WALL_READ` (mutacja na 0 przeżywa; `madeOf` tylko z własnego chunka też): test albo usunięcie zapasu;
- warunek: indeks scenerii z chunkiem kafla innym niż pierwszy (`scenery-held.ts:42`);
- warunek: `LanePlanner` (`lane-planner.ts:84`, 109-113): po zwolnieniu `kept` pole `wanted` zostaje; kafel czytany wychodzi i wraca bez zmiany klucza pierścienia, a `planned` zostaje sprzed wyjścia;
- uwaga: bloki mebli bez oznaczania przy podmianie tablic (`street-props.ts:83`) przeżywa; w grze tablice się nie podmieniają.
Z v1682 (B3c8b3b):
- warunek: test, że dzierżawa zatrzymuje warstwę ruchu kafla bez treści w pamięci (mutacja „release bez pominięcia dzierżaw” przeżywa);
- warunek: test strumienia, że `release` nie zwalnia warstwy ruchu obok treści chcianej, a jeszcze niepobranej;
- warunek: `sweeps` w `traffic-bodies.ts` bez `routesLeftCheck` zamknąć przed sprawdzaniem sha warstwy przy powrocie;
- uwaga: komentarz `TrafficLayers.leave` popraw, jeśli dotykasz pliku.
Kandydat z b2/b3: sprawdzenie sha warstw `chunks`/`props` przy powrocie kafla (G-188, `keptSince` W-3) — zrób, jeśli mieści się w limicie, inaczej opisz jako następny krok.

## Zakres i narzędzia
- Limit 25 plików, twardy: gdy więcej, oddaj spójną część (np. d1: warunki testów + `release` w grze z dzierżawami; d2: reszta) z zielonymi bramkami.
- `pnpm lublin:pomiary --ref origin/main --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c8d-pomiary`; dowód `pnpm dowod`, mutacje `pnpm mutate docs/mutacje/b3c8d.json`; pamięć w przeglądarce: jeden spec e2e przez `pnpm e2e --bg --out …-e2e` i `pnpm czekaj`.
- Bramki: `pnpm gates --pkgs sim,engine,app --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c8d-gates`.
- Nowe testy do 50% limitu czasu; bez podnoszenia limitów i wyjątków. Złoty hash: jeśli się zmienia, stop i powód w raporcie.
- Bez npx (pnpm exec), testy z katalogu głównego worktree, nie przełączaj gałęzi w cudzych worktree. Commity po polsku ze stopką z `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopka.txt`. ADR: sekcja „Wykonanie (B3c8d)” w commicie `docs:`. Changelog przez `pnpm changelog:nowy`, jeśli gracz coś zauważy.
- Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
