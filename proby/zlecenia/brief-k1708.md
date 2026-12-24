# Brief: przegląd kuratora PR #1708 (ADR-0115 B3c7b, etykiety obszarów siatki marszu z importu)

Rola: topography-curator. Gałąź `feat/mapa-b3c7b-etykiety`, head 998e4ced. Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/k1708-raport.md`. Nie edytujesz kodu. Budżet startu 20 tys.

## Wejścia
- Diff: `git fetch origin feat/mapa-b3c7b-etykiety && git diff origin/main...FETCH_HEAD --stat` i `-- docs/`. Opis PR: `gh api repos/rembednarczyk/SpinalTap/pulls/1708 --jq .body`.
- ADR-0115 „Warunki kuratora (k1657) na B3c7b” i „Wykonanie (B3c7b, 13.12)” (grep). T-022 w `docs/topografia.md`, G-1264 w `docs/glitches.md`. Twój raport k1657: `scratchpad/k1657-raport.md`, lista obszarów `scratchpad/topo-k1657-comps.out`.
- Raport autora `scratchpad/b3c7b-raport.md`, pomiary `scratchpad/b3c7b-pomiary/pomiary.txt`.

## Sprawdź
1. Każdy warunek k1657 spełniony: test równości etykiet na wszystkich obszarach, `tables:check` przy zmianach chodników, budynków, wody, płotów i PADS (czy tablica `WALK_AREAS` jest w `map:bake` i `tables:check`), liczba i obrys obszarów.
2. Obszary: 247, z nich 26 ≥ 400 m², dwa główne jak w k1657 (zachód, Nabrzeże z mostami Mełgiewskiej i Lutosławskiego, T-022). Czy obraz zgadza się z Twoją listą k1657; nowe odcięcie albo złączenie, którego nie ma w Lublinie, to odstępstwo.
3. Strażnik nieaktualnej tablicy: czy zmiana danych mapy bez przeliczenia tablicy nie da GPS-owi błędnej odpowiedzi „brak drogi”.

## Zasady
Nie kończ, dopóki każde pytanie nie ma odpowiedzi; nie kończ tury z „czekam na wynik”. Bez npx (pnpm exec). Nie przełączaj gałęzi w cudzych worktree. Nowe odstępstwa jako gotowe polecenia `rej.py` w raporcie.
