## Co
ADR-0119 etap E1: zwłoki w symulacji po każdej śmierci, przyczyna śmierci, tymczasowy limit 12, znalezienie zależne od `byPlayer`. Zapis v56 z migracją.

## Zmiany
- Zapis v56: `CorpseDeath {cause, tick, byPlayer}` (`core/src/save/corpse-death.ts`), migracja 55 → 56 (`dateCorpses`: martwe ciała w `entities`, posiłkach i `strayBodies` dostają `{takedown, 0, true}`), walidator.
- `lastHitCause` w 8 miejscach (strzał, odbicie, cios, quickhack, upadek, wybuch, takedown, potrącenie).
- `deathSystem`: każda postać zostawia zwłoki z tym samym id; `capCorpses` po każdej śmierci.
- Limit 12 (`world/corpses.ts`): pula z wypieraniem najstarszego po `death.tick` (Object Pool, Nystrom, „Game Programming Patterns”); liczy świat i uśpione, bez niesionych i schowanych.
- `body-watch`: zwłoki zabite nie przez gracza dają tylko `BodyFound` i płoszenie, bez zgłoszenia i heatu.
- `contract-plan`: palacz W-3 leży też po fladze `dead:<klucz>`.
- Odstępstwo od ADR do E3: torba zabitego wroga 0,8 m za ciałem (od strony Seki w chwili śmierci, jak G-918), bo pod ciałem „Podnieś” wygrywało z „Przeszukaj”. Skutek uboczny zgłoszony jako G-1170.
- `changelog.d/2026-12-06-zwloki-po-kazdej-smierci.md`.

## Złoty hash podłogi
3e2e2aaf → 5666f917. Reguły: podbicie wersji zapisu (952706f0), zabici gangerzy `floor-*` zostają jako zwłoki (43b64f8f), torba za ciałem (5666f917).

## Dowody (pada bez, przechodzi z)
death-system 14/15 nowych testów, body-watch „killed by somebody else”, migracja i walidator 3/5 testów persistence, contract-plan palacz, corpse-bag (0 m zamiast 0,8 m).

## Pomiary
Krok symulacji z 12 zwłokami 1,00 → 1,45 ms; pierwsza sekunda po 12 zabójstwach naraz 11,5 ms/krok (reakcja ulicy); zapis +7 059 B (ok. 335 B na zwłoki); loot-300 w bench:ab +5,3%.

## Bramki
Pełne testy sim/core/persistence/app 668 plików, 4649 testów (3 pliki poprawione w dc00b28e i przepuszczone osobno); typecheck, lint, depcheck, code-health, test:related, hashes:check, build zielone. Po merge main: typecheck, determinizm i persistence zielone (311 testów).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
