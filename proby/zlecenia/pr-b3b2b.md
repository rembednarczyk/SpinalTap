## Co
ADR-0115, krok B3b2b (sim, reszta treści ulicy per chunk i leniwie):
- bariery tłumu w komórkach 16 m, z chunków w zasięgu 2,25 m od komórki;
- Fara: `FARA_FOUNDATIONS`, `FARA_OPENINGS`, `FARA_HOLO_OUTLINES` leniwie, kawałki ruin tylko z chunków przy placu;
- radia targu z warstwy `map` (zasięg 40 m), bez czytania treści chunków (odstępstwo od planu: `SCENE_RADIOS` czyta engine przy starcie);
- `LUBLIN_STREET_PROPS` jako `lazyRecord`, wiersz chunka dekodowany przy pierwszym pytaniu, kolejność kluczy jak przy dekodowaniu całej tabeli;
- bezpiecznik łańcuchów ulic (uwaga weryfikatora i kuratora #1406): jawny błąd z nazwą ulicy i chunka, gdy warstwa `map` nie wymienia ulicy w chunku z jej kawałkiem; jasny błąd dla wpisu warstwy spoza listy chunków;
- kontrola skanu `chain-piece-uncovered` (kawałek ulicy z ruchem poza łańcuchami): 0 miejsc.

Dług (auta per kafel, B3b3 `places` i sceny, B3c unieważnianie pamięci, kontrole K1, K3, K4): ADR-0115, sekcja „Wykonanie (B3b2b)”.

## Wynik wobec main
- Bitowo równy main; złoty hash, `hashes:check`, `tables:check` bez zmian; skan 4801 → 4801 bez nowych kluczy.
- `bench:ab` (mediany 6 par): import 1497 → 1437 ms, sterta po imporcie 99 → 100 MB, sesja 1157 → 1166 ms, nowa gra 579 → 607 ms, teleport 147 → 151 ms; całość +0,3%, w szumie. Istniejące testy sim w parach z main: −4,5%, +4,9%, −4,3%.

## Testy
`street-scenery-tiles.test.ts` (10 testów, ok. 1,4 s), test bezpiecznika w `road-tiles` (pada bez niego), sondy mutacyjne 18/19 czerwone (zielona: odwrotna kolejność chunków w komórce barier, wynik to maksimum).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
