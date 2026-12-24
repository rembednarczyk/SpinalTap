# Brief B3c5c4 (ADR-0115): ruch policji i rewiry nad częścią kafli (W3, W1), domknięcie uwag U1, U2

Polecenie użytkownika 10.12: łańcuch Lublina B3c5c (c1–c4) → migracja zapisu v58 → B3c6. Scalone: c1 (#1536), c2 (#1544), B3c5c3a (#1548), B3c5c3b (#1551), B3c5c3 (#1556). Ten etap to c4, ostatni etap B3c5c.

## Start
- Gałąź `feat/mapa-kafle-b3c5c4` od `origin/main` (zawiera #1556 i docs #1560).
- Przeczytaj: ADR-0115 (plan B3c5c i wszystkie „Wykonanie”), `docs/backlog.md` (akapit „Cały Lublin”, wpisy 10.12 o c3 i zakresie c4), w scratchpadzie `kb3c5c3-raport.md` (uwagi U1, U2, W3, W1, sondy w `topo-kb3c5c3/probe/`), `v1556-raport.md`, `skala-b3c5c3-raport.md` (uwagi do c4), `kb3c5c2-raport.md` (definicje W1, W3).
- Nie pushuj. Tylko nowe commity, bez amend i reset. Conventional Commits po polsku, stopka:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
- Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`, `rm` z pełną ścieżką.

## Zakres
1. **W3:** graf policji (`police-lanes.ts`, ok. l. 157 i 181) łączy trasy przez `then` i przez krawędzie skrzyżowań. Potrzebuje własnego domknięcia po krawędziach, żeby patrol nad częścią kafli nie wjechał w ducha. Test na siatce W4 (środki kafli, co ćwierć kafla): każda krawędź z węzła w zasięgu kończy się w trzymanym kaflu.
2. **W1:** `routeDistrict` bierze dzielnicę z `ROAD_CHAINS` (`police-patrol.ts:49`), czyli z całego miasta. Przenieś to na tabelę tras (dane pieczone albo pole trasy). Test: mutacja „dzielnica z `ROAD_CHAINS`” czerwona nad pierścieniem QUAY. Sprawdź też `patrolAt`, który czyta całe `TRAFFIC_ROUTES`: nad częścią kafli ma czytać tylko trzymane albo mieć powód w ADR.
3. **U1:** syntetyczny test budowy `near` w `TrafficRing`: kawałki 4,9 m od chunka wchodzą, 5,1 m nie. Mutacja `reach = 0` ma być czerwona.
4. **U2:** w teście W4 trasa `far` z własnym `then` do trasy na innym kaflu (łańcuch dłuższy niż jeden skok). Mutacja „domknięcie o jeden skok” ma być czerwona.
5. **isNode/isEdge:** zaostrz do `Number.isInteger` i id >= 0 (z v1556), z testem.
6. **`crowd.ts` ma 499 z 500 linii.** Jeśli c4 musi go zmienić, najpierw wydziel część do osobnego modułu (osobny commit `refactor`, bez zmiany zachowania, test równości). Jeśli nie, zostaw.
- Wzorce: World Partition (ring streaming), domknięcie grafu w zasięgu (closure po krawędziach), Virtual Proxy dla duchów; opisz różnice w ADR-0115 („Wykonanie (B3c5c4)”).
- Poza zakresem: migracja zapisu v58 (`parked-taken:<n>` do miejsc), sylwetka zamku W7 (B3c6), krok systemów ruchu nad częścią kafli (opisz w raporcie, co zostaje).

## Wynik gry równy main
Złoty hash bez zmian (nie aktualizuj; jeśli się zmienia, opisz i zatrzymaj się), `hashes:check`, test dwóch równych przebiegów Lublina, `tables:check`, skan bez nowych miejsc, zapis bez zmian, patrole policji w Lublinie jak na main (np. `police-patrol.test.ts`).

## Testy
- Nowe testy krótkie: bramka „Unit test time” odrzuca nowy test ponad 50% limitu 20 s w tempie main. Pierwsze zbudowanie miasta jako oprawa pliku (`beforeAll`). Limitów nie podnosimy.
- Każdy nowy test pokazuje czerwień na mutacji (sonda mutacyjna w scratchpadzie, wynik w raporcie).

## Bramki
typecheck, lint, depcheck, `tools/code-health`, `pnpm test:related` (bez argumentu), `pnpm hashes:check`, złoty hash bez zmian, test dwóch równych przebiegów Lublina, `pnpm tables:check`, `pnpm orto:diff` (0), `pnpm scan:diff origin/main report` (bez nowych miejsc), `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2 przez seki-heavy), build. e2e tylko `pnpm e2e e2e/smoke-play.spec.ts`, jeśli zmienia się rozruch w app. **Nie kończ pracy, dopóki każda bramka nie da wyniku; nie zostawiaj testów w tle i nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c5c4-raport.md`: W3, W1, U1, U2, isNode/isEdge (dowody, mutacje), czy dzielono `crowd.ts`, wzorce i różnice, bramki z logami (`scratchpad/b3c5c4/`), czego nie sprawdzono, obszary cudze, uwagi do migracji v58 i B3c6, gotowe polecenie rejestru. Odpowiedz krótko z commitami i nazwą gałęzi.
