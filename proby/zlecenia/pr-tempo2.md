## Co
Bramka „Unit test time” liczy limity testów w tempie maina: czas testu dzielony przez skalę shardu (`limitScale`) i porównywany z tymi samymi progami 50% (nowy test) i 75% (każdy test). Do tej pory wolny runner (tempo 1,37–1,44) wywracał bramkę testem, który w zwykłym tempie mieści się w limicie (i18n-scan #1270, god-objects #1271). Pozycja 4 „Następne” („Testy i CI”).

## Jak (`tools/test-time/src/gate.ts`)
Wzorzec: normalizacja pomiaru do tempa maszyny (relatywny benchmarking, „noise-aware” bramki wydajności w CI). Main biegł na innych runnerach, więc tempo shardu to mediana stosunków czasów PR/main.
- Skalowanie limitu tylko przy co najmniej 30 testach porównywalnych (`LIMIT_PACE_MIN_TESTS`). Przy mniejszej liczbie, np. w PR z `vitest related`, tempo jest niepewne.
- Górna granica skali 1,5 (`LIMIT_PACE_MAX`), żeby zmiana spowalniająca cały shard nie ukryła więcej niż połowy czasu testu.
- Bez danych maina skala wynosi 1, czyli bramka działa jak dotąd.
- `::error` i podsumowanie pokazują czas w tempie maina.
- ADR-0083, sekcja „Limity w tempie maina (2.12)”. Wynik dopisany w backlogu, razem z przeglądem nieaktualnych wyjątków `KNOWN_SLOW`.

## Dowód
- 7 nowych przypadków w `tools/test-time/test/gate.test.ts` padło na starej wersji (6 testów); z nową 46/46.
- Na artefaktach przebiegów z 1.12 bramka przechodzi:
  - run 46664618258: i18n-scan 15,1 s / 1,37 = 11,0 s;
  - run 46669744246: god-objects 15,8 s / 1,44 = 11,0 s.
- Nowy test ponad 50% w zwykłym tempie i test naprawdę za wolny nadal padają.
- Typecheck, lint i depcheck zielone.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
