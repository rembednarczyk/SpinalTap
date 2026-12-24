## Co
ADR-0115, krok C2: czytelnicy `props` w engine (zastępniki dalekiego miasta, znaki ulic, wystrój, głośniki radia, budynki zamku na panoramie) biorą tylko chunki w pierścieniach. Do tego dług po C1.

- 83024f72, ff84a3d5 `test(engine)`: okablowanie tras dronów przez cały renderer (mutacje „brak zdejmowania chunka” i „renderer bez planera” są teraz czerwone).
- 702363dc `perf(engine)`: kroki `LanePlanner` podzielone; najdłuższy krok 18–39 ms → 4,7–7,9 ms, kroków ponad 8 ms 0 (było 3–15 na scenę); budżet bez zmian, plan tras bez zmian. Niepodzielona zostaje rama fasady jednego budynku (opis w ADR).
- d35e2afb: zastępniki dalekiego miasta tylko z pierścienia dalekiego.
- cac7ea1e: wystrój szuka chunka rekwizytu wśród chunków wokół punktu.
- 237dc57e: znaki ulic per chunk z pierścienia dalekiego (`heldTable`).
- 7490a93e: głośniki radia z pierścienia bliskiego wokół słuchacza.
- e8db0c0a: budynki zamku na panoramie z chunków pod ich punktami.
- 4f134ec3 `docs(adr)`: „Wykonanie (C2)”, poprawione zdanie C1 o 16 ms.

## Liczby
| | main | gałąź |
|---|---|---|
| konstrukcja `Signage` w przeglądarce | 59–81 ms | 21–27 ms |
| konstrukcja renderera w node | 121–142 ms, 25 chunków | 74–88 ms, 0 chunków |
| `pnpm bench:ab` (8 par) | 2122 ms | 1923 ms (−10,6%) |

Ekran ładowania i rozruch strony: w rozrzucie. Koszt leniwego liczenia brył przeszedł na pierwszą aktualizację słuchacza radia (36–86 ms w jednej klatce przy rozruchu) i na `city-map` (B2).

## Sprawdzone
typecheck, lint, depcheck, build; testy engine, sim, app, code-health (5734); `hashes:check`, złoty hash bez zmian, `skala-e2t-digest` równy main, `scan:diff` 4801 → 4801; 18 sond mutacyjnych czerwonych; `npr-perf` 14/14, migawka bez zmian; zrzuty panoramy (start, Nabrzeże) main i gałąź obejrzane.

Dług dla B2: `city-map` i `walk-grid` czytają wszystkie chunki.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
