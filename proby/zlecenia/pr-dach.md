Dokończenie G-1093 po #1319 (pula kierowców, decyzja użytkownika „w sportowych niscy”) i #1315 (wyciąganie bez wygięcia w tył).

## Zmiana
- `car-seat-model.test.ts`: test sprawdza każdy plik z `pools.driver` manifestu. Kontroluje wszystkie wierzchołki po skinningu wobec dachu nad nimi: w jeździe co 0,1 s, przy wyciąganiu co 0,05 s. Zastępuje dotychczasowy test samego wyglądu 0 przy wyciąganiu.
- G-1093 przechodzi do archiwum.

## Sprawdzone
- Gdy pula kierowców jest tymczasowo równa puli przechodniów, test pada: 3,2 cm ponad dach. Z `civilian.vrm` przechodzi: 4,7 cm pod dachem.
- Plik testów: 7 z 7 testów, nowy trwa 7,6 s lokalnie.
- eslint i typecheck pakietu engine: zielone.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
