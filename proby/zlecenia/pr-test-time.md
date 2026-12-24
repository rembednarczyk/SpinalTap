# test-time-lpt: nowy plik bez czasu nie przestawia podziału shardów (ADR-0109)

Gałąź `fix/test-time-nowy-plik-bez-przestawiania` od origin/main fcd30b39, worktree
/home/user/SpinalTap/.claude/worktrees/agent-a9b4ee25eeac91fe4. Bez push.
- e9aa02ed fix(test-time): nowy plik bez czasu nie przestawia podziału shardów
- b1e2defd docs(adr): ADR-0109, wykonanie: plik bez czasu z haszu, usunięty trzyma miejsce

## Przyczyna
`splitByTime` wkładał plik bez czasu do LPT z medianą, więc każdy plik lżejszy od mediany po nim
(i kaskadą wszystkie dalsze) mógł zmienić shard. Tak samo plik usunięty: jego czas znikał z LPT.
Na main jest dziś 184 plików bez czasu (czasy z #1234), co wzmacnia efekt.

## Zmiana (tools/test-time/src/split.ts, sequencer.ts)
1. LPT tylko po plikach z zapisanym czasem (reguła remisów bez zmian).
2. Plik bez czasu: shard z haszu rendezvous (HRW, Thaler i Ravishankar 1996/1998), `hashShard(key, count)`:
   zależy tylko od klucza i liczby shardów.
3. Plik usunięty (czas zapisany, nie ma go w przebiegu ani na dysku): zostaje w LPT jako miejsce bez pliku
   (parametr `gone` w `splitByTime`; sequencer liczy go po `existsSync`, więc plik pominięty w `vitest related`
   nie jest brany za usunięty). Przemianowanie = usunięcie + nowy plik.
4. Log shardu: liczba plików bez czasu (z haszu) i usuniętych z zachowanym miejscem.
Bramka „Unit test time” i jej progi bez zmian (gate.ts nie używa podziału).

## Wzorzec i różnice (w ADR-0109, sekcja „Wykonanie”)
LPT (Graham 1969), CircleCI timings, Knapsack Pro regular. Odstępstwo od briefu („dokładane do najlżejszych
shardów po ścieżce”): sprawdziłem ten wariant na liście main i przy 184 plikach bez czasu nowy plik przesuwa
0-184 innych (rotacja kolejki), więc wybrałem hasz: 0 przesunięć. Koszt: pliki bez czasu wyrównane tylko
statystycznie (ok. 6 plików na shard przy medianie 0,23 s).

## Test (pada bez, przechodzi z)
Nowe w tools/test-time/test/split.test.ts: nowy plik nie rusza innych (też obok starszych bez czasu);
usunięty i przemianowany nie ruszają innych; rozkład z haszu (zastąpił test „dokładnie 2/2/2” po liczbie,
sprzeczny ze stałością). W sequencer.test.ts: nowe pliki nie ruszają innych; usunięty plik trzyma miejsce.
Bez zmiany (src z e9aa02ed^): 5 czerwonych z 22 (test-time-lpt/proof-without.log, test-before.log).
Z zmianą: 52/52 w tools/test-time (test-time-lpt/test-after.log).

## Przydział przed i po (test-time-lpt/sim.log, skrypt test-time-lpt/sim.ts, lista `vitest list` main, 4 shardy)
- nowy plik (3 ścieżki): przenosił 605 / 488 / 420 z 1345 plików; teraz 0 / 0 / 0
- usunięty plik (kwantyle 0,01-0,9 czasu): 1012 / 936 / 441 / 116; teraz 0
- przemianowany: 613 / 564 / 0 / 591; teraz 0
- prawdziwe czasy dwóch przebiegów main z #1577 (min czasu plików shardów):
  37,1/40,8/29,8/24,3 -> 32,8/39,7/30,2/29,4; 36,9/31,9/29,7/29,6 -> 32,3/31,4/30,3/34,0
- prawdziwy Vitest `--shard=i/2` na tools/test-time: log nowej postaci, wszystkie pliki raz (shard-real.log)

## Bramki (logi w scratchpad/test-time-lpt/)
typecheck 0 (typecheck.log), lint 0 (lint.log; jedna poprawka wyrażenia w teście przed commitem),
depcheck 0 (depcheck.log), testy tools/test-time 52/52, `pnpm test:related` 2 pliki 22/22 (related.log).
Build nie puszczany (brief go nie wymaga, zmiana tylko w tools/test-time i docs).

## Czego nie sprawdzono
Pełnego przebiegu CI. Ryzyko: przy wejściu zmiany podział zmienia się raz dla większości plików (main liczył
184 pliki bez czasu medianą), więc w CI tego PR-u przeniesione pliki mogą zapłacić zimny start i bramka wzrostu
(+30% i 1 s) może wskazać cudze testy; tak samo działa każde `test-time:refresh`. Kolejne przebiegi main
wracają do normy. Opis commita e9aa02ed podaje 116-874 dla usunięcia (liczone bez plików bez czasu);
poprawna liczba 116-1012 jest w b1e2defd i ADR.

## Znaleziska poboczne
- 184 z 1345 plików nie ma czasu (czasy z #1234): warto `pnpm test-time:refresh` po scaleniu (osobny commit).
- W `vitest related` usunięty plik z czasem też trzyma miejsce w podziale podzbioru (drobne nierówności
  w małych przebiegach PR, bez gubienia plików).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
