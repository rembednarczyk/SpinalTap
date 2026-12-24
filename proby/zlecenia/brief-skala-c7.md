Zadanie: ADR-0115, commit 7: sloty bytów per kafel (core i sim). Commit 6 (#1360, id widoków z kafli) jest scalony na main.

Przeczytaj najpierw:
- ADR-0115 w całości, zwłaszcza §3 (sloty id, Hi/Lo), §4 (zapis), §10 (punkt 7) i sekcję „Wykonanie (commit 6)”;
- ADR-0114;
- docs/agenci-zasady.md, w tym nową bramkę `tools/code-health` i czas testów.

Gałąź `feat/mapa-kafle-e2-sloty-bytow` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-e2-sloty-bytow origin/main && pnpm install --offline`

Ciężkie komendy puszczaj przez /home/user/bin/seki-heavy. Sondy miasta uruchamiaj partiami. Nie pushuj.

## Zakres (§3, §10 punkt 7)
- Byty chunków z kafla: `TILE_ENTITY_BASE = 100_000_000 + slot × 20_000 + lokalny`.
  - Lokalne numery idą po chunkach kafla w kolejności indeksu. W chunku: bryły, postacie, ulica, pokoje, potem urządzenia i metro.
  - `0–15 999` to treść, `16 000–19 999` to tłum i przechodnie.
- Chunki spoza kafli zostają przy dzisiejszych schematach. Złoty hash podłogi ma zostać bez zmian.
- Alokator obsługuje gracza, chunki spoza kafli, cele kontraktu i byty z gry.
- Przebieg Lublina zmienia się raz, z opisem w commicie. Test dwóch równych przebiegów zostaje.
- Uwaga z raportu commitu 6 do zrobienia tutaj: sprawdzenia „id < `SCENERY_ID_BASE`” (np. `WORLD_FURNITURE`, filtr w `scenery-rings-session`) zakładają, że byty leżą poniżej id widoków. Przenieś je na jawne zakresy. Poszukaj także innych takich założeń.
- Przepełnienie kafla:
  - w grze deterministycznie odcinamy nadmiar i zgłaszamy jeden błąd w konsoli;
  - test pojemności pada, gdy kafel zajmuje ponad połowę zakresu.
- Do decyzji przy E2 (§3, uwaga kuratora #1345): postać, która po zaokrągleniu wypada poza każdy chunk, przerywa dziś cały import (`ownerOf`). Jeśli to mieści się w zakresie, odrzuć takie miejsce przez `turn(...)` z licznikiem w raporcie importu. Błąd zostaje tylko dla słupków i drzwi. Jeśli nie mieści się, opisz to w ADR jako następny krok.

## Testy
- Dodanie kafla nie zmienia id ani skrótów innych kafli.
- Test pojemności.
- Zapis sprzed commitu wczytuje się tak samo (§4). `snapshot()` bez pól id jest równy, a `SAVE_SCHEMA_VERSION` się nie zmienia.
- Złoty hash podłogi bez zmian. Przebieg Lublina zmienia się raz, z opisem w commicie.
- Testy, które padają bez zmiany.

## Wzorce
Hi/Lo (Fowler PoEAA), w którym „hi” wyliczamy ze współrzędnych kafla. Różnice opisz w ADR-0115 w nowej sekcji „Wykonanie (commit 7)”. Popraw tam też „6 z 7” na „7 z 7” w sekcji commitu 6 (uwaga weryfikatora #1360).

## Bramki (ADR-0115 §10)
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy sim, engine i app.
- `pnpm exec vitest run tools/code-health`.
- Czas każdego nowego testu lokalnie poniżej ok. 5 s.
- Skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`).
- `hashes:check`, złoty hash podłogi bez zmian, skróty dwunastu struktur miasta z E1b. Jeśli się zmienią, napisz dlaczego.
- Test dwóch równych przebiegów Lublina.
- Migawka `npr-perf` (obejrzyj ją).
- Pomiar przed i po: import, `setup`, heap. Do porównania czasów użyj `pnpm bench:ab`, bo pojedynczy pomiar to szum (lekcja z #1360).
- Na końcu sondy kuratora z #1355 (scratchpad/topo-1355/).

## Commity i raport
Commity: Conventional Commits po polsku, zakończone liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.

Raport po polsku:
- liczby przed i po;
- testy, które padają bez zmiany;
- co zmieniło się w przebiegu Lublina;
- co zostało na commity 8–9;
- czego nie sprawdzono;
- gałąź i SHA.
