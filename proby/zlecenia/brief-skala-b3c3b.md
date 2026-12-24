# Brief: ADR-0115 krok B3c3b (sim)

Zlecenie dla agenta lublin-rozrost (worktree, gałąź feat/mapa-kafle-b3c3b, od origin/main po #1494 B3c3 i #1497).

Specyfikacja: docs/adr/0115-sceneria-i-id-per-kafel.md, tabela kroków B3c, sekcje „Wykonanie” B3c1, B3c2, B3c2b, B3c3 (wzór pracy, sonda szpiega odczytów duchów, testy nad rejestrem wokół startu). Raport B3c3: scratchpad/skala-b3c3-raport.md, przeglądy: scratchpad/v1494-raport.md, k1494-raport.md, kb3c2b-raport.md.

Zakres B3c3b: w sim usunąć odczyty całego miasta przy imporcie, które zostały po B3c3:
- lista grup świateł scen i `ROOM_DETAIL_SCENERY` budują przez `METRO_STATIONS` także stację na nabrzeżu: per kafel albo leniwie, tak żeby start nie czytał chunków nabrzeża;
- `W3_SCENERY` czytane w całości przez katalog scenerii: per chunk sceny;
- uwaga kuratora z B3c2b (`GameScene.site`): test pełnego obrysu każdej rzeczy sceny z rozmiarem (nie tylko `block`) albo komentarz w `GameScene.site`, że rzeczy tylko do widoku mogą wystawać do granic chunka sceny; wybierz i uzasadnij;
- dług testów z B3c3 (k1494, v1494): asercja jedyności klucza budynku (pozycja 0,1 m plus liczba narożników) z bazą 0 w `packages/engine/test/map-reach-readers.test.ts` i poprawka zdania ADR-0115 o „POI w granicach chunka” (wskazać istniejący test sim `street-content-tiles`).
Wynik gry równy main, złoty hash bez zmian (zmiana organizacji odczytu, nie reguł). Odczyty nabrzeża przy starcie: dziś 106 (auta i sieć ruchu zostają na B3c4 i B3c5) — podaj, ile zostaje.

Wzorce: Lazy Load i Spatial Partition („Game Programming Patterns”), pierścienie streamingu (World Partition); opisz różnice w sekcji „Wykonanie (B3c3b)” ADR-0115.

Dowody: sonda odczytów duchów przed/po, skróty sceny i scenerii równe main w trzech kolejnościach, `hashes:check`, mutacje testów (ile czerwonych), `scan:diff` bez zmian. Migawka NPR tylko jeśli dotykasz engine.

Granice: sim (poza systems/ai) i testy; engine tylko jeśli konieczne przez kontrakt. `core` bez zmian bez ADR. Limity ADR-0031. W sim bez Math.random, Date.now, performance.now, `any`; nie dodawaj nowych `localeCompare` (G-1171). Znana niestabilność G-1165 (barrier-models po metro-roof-plain) — nie łap jej jako swojej.

Bramki: typecheck, lint, depcheck, code-health, test:related, testy sim, core, persistence, app (z root repo: z katalogu pakietu brakuje kafli mapy), hashes:check, scan:diff, build (usuń dist). Ciężkie komendy przez /home/user/bin/seki-heavy. Commity małe po polsku ze stopką (Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>, Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM), bez amend/rebase/force/gołego stash, nie pushuj. Raport: scratchpad/skala-b3c3b-raport.md (commity, liczby, bramki z logami w scratchpad/b3c3b/, czego nie sprawdzono, do decyzji, znaleziska jako polecenia `python3 -I tools/rejestry/rej.py g-new`).
