# Brief: ADR-0115 B3c8b3b (warstwy ruchu puszczane z kaflem)

Rola: lublin-rozrost. Gałąź `feat/mapa-kafle-b3c8b3b` od origin/main (99095776, po B3c8b3a #1677). Tylko nowe commity, bez amend/reset, bez push. Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c8b3b-raport.md`. Budżet startu 40 tys. tokenów.

## Cel (ADR-0115, „Etapy”, wiersz B3c8b3b)
Warstwy ruchu: `TrafficLayers.leave` i `TrafficTiles.leave` (trasa wraca do ducha), strumień zwalnia warstwy `traffic` poza pierścieniem, pamięci trasy w systemach (plany, `bendsOf`, `samplesOf`, `stretchesOf`, `pointsBoxes`). Złoty hash bez zmian. Limit ok. 25 plików, twardy: przy większym zakresie oddaj spójną część z zielonymi bramkami i opisz resztę.

## Wejścia
- ADR-0115: wiersz B3c8b3b w „Etapy” (grep „B3c8b3b”) i sekcja „Wykonanie” B3c8b3a (grep „B3c8b3a”), bez czytania całego ADR.
- Mapa kodu toru: `docs/tory/lublin-kod.md` (sekcje kafli i ruchu).
- Diff B3c8b3a dla wzorca: `git show 99095776 --stat` i potrzebne pliki.
- Obszar `packages/sim/src/systems/ai` należy do roli AI/NPC: zmiana tam tylko w zakresie pamięci trasy z wiersza ADR, opisana w raporcie.

## Warunki z poprzedniego kroku (v1677)
- warunek: test kafla wracającego z inną treścią, który zabija mutacje M1 (`GentleBlocks.forget` bez działania), M2 (brak zerowania miejsc urządzeń w `tileTail`) i M4 (`resolveActor` bez zdjęcia starego id); jeśli dziś nieosiągalne przez strumień, test na poziomie katalogu/gruntu.
- warunek: w teście gruntu odwróć kolejność asercji `bridge.ring` tak, żeby `check` mostu był sprawdzony sam (M7 przeżywał, bo wcześniej rzucał `heightAt`).
- uwaga: `keptSince` zwraca false dla chunka bez kafla, więc `GroundChunks.drop` przy każdym wyjściu kafla puszcza i czyta od nowa W-3 i Trasę Podziemną; popraw, jeśli mieści się w zakresie, inaczej opisz.

## Narzędzia (ADR-0122, w main)
- Pomiar Lublina: `pnpm lublin:pomiary --ref origin/main --out <scratchpad>/b3c8b3b-pomiary` (przed zmianą i na końcu); zastępuje ręczne reach:equal, ring:edge, tiles:measure, stertę i skan.
- Dowód: `pnpm dowod <testy> --files <pliki src> --base origin/main`; mutacje: plik `docs/mutacje/b3c8b3b.json` i `pnpm mutate` (docs/agenci-kroki/dowod.md).
- Koszt pamięci treści: `pnpm bench:memo --ref origin/main`.
- Bramki: `pnpm gates --out <scratchpad>/b3c8b3b-gates --pkgs sim,app`.
Ciężkie przez `/home/user/bin/seki-heavy`. Bez npx (pnpm exec), testy z katalogu głównego worktree, nie przełączaj gałęzi w cudzych worktree.

Nie kończ, dopóki każda bramka i pomiar nie da wyniku. Nie kończ tury z „czekam na wynik”. Dokumentacja (ADR-0115 „Wykonanie”, mapa kodu toru, backlog przez rej.py) w commicie `docs:` na końcu.
