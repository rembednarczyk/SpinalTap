# Brief: ADR-0115 krok B3c3 (engine)

Zlecenie dla agenta lublin-rozrost (worktree, gałąź feat/mapa-kafle-b3c3, od origin/main po #1483 B3c2b).

Specyfikacja: docs/adr/0115-sceneria-i-id-per-kafel.md, tabela kroków B3c (wiersz B3c3) i sekcje o rejestrze kafli i pierścieniach; sekcje „Wykonanie” B3c1, B3c2, B3c2b (wzór pracy i testów nad rejestrem wokół startu, sonda szpiega odczytów duchów).

Zakres B3c3: w engine `landmarks/match`, `remembrance` (`remembrancePlacesNear` gotowe), `utility-poles`, `steps-osm` per chunk z pierścieni (SCENERY_FAR_RADIUS / bliski); sceny czytane przy starcie (`ROOM_DETAIL_SCENERY`, `SCENE_LAMP_GROUPS`, `SCENE_RADIOS`, listy Alchemii) przez kafle pod nimi; test renderera nad rejestrem wokół startu (bez odczytu duchów). Wynik: równy main, migawka NPR bez zmian.

Wzorce: Spatial Partition i Lazy Load („Game Programming Patterns”), pierścienie streamingu (World Partition / level streaming); opisz różnice w sekcji „Wykonanie (B3c3)” ADR-0115.

Dowody: sonda odczytów duchów przed/po (liczby jak w B3c2b), skróty widoków/scenerii równe main w różnych kolejnościach, migawka NPR (`pnpm build && pnpm exec playwright test e2e/npr-perf.spec.ts`) zgodna bez aktualizacji, budżety wywołań rysowania i aktywnych siatek bez zmian, mutacje testów (ile czerwonych). Uwaga z kuratora B3c2b: test obrysu każdej rzeczy sceny (nie tylko bloków) albo komentarz w `GameScene.site` — dołóż, jeśli dotykasz scen.

Granice: tylko engine (renderer) i ewentualnie testy; zmiana w sim/core tylko przez ADR. Babylon tylko przez packages/engine/src/babylon.ts. Limity ADR-0031. Znana niestabilność G-1165 (barrier-models po metro-roof-plain w tym samym wątku) — nie łap jej jako swojej.

Bramki: typecheck, lint, depcheck, code-health, test:related, testy engine i app, hashes:check, scan:diff, build (usuń dist), e2e npr-perf lokalnie (jeden spec). Ciężkie komendy przez /home/user/bin/seki-heavy, testy z root repo. Commity małe po polsku ze stopką (Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>, Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM), bez amend/rebase/force/gołego stash, nie pushuj. Raport: scratchpad/skala-b3c3-raport.md (commity, liczby, bramki z logami w scratchpad/b3c3/, czego nie sprawdzono, do decyzji, znaleziska jako polecenia rej.py g-new).
