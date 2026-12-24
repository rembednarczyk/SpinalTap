# refactor(sim): podział wezwań policji bez zmiany zachowania (H4, ADR-0116)

`packages/sim/src/systems/police-call-system.ts` miał 446 linii i sześć zadań naraz. Teraz ma 79 linii i trzyma tylko kolejność kroków. Zachowanie gry, zapis i złote hashe są bez zmian.

## Moduły
- `police-unit-body.ts` (83 linie): auto jednostki na planszy, wejście i zejście, krok LOD, oddanie ciała po utknięciu.
- `police-dispatch.ts` (177): kto jedzie, którędy i jak wraca na trasę (`dispatch`, `takeCall`, `huntCar`, `pullUp`, `joinHunt`, `stopHer`, `release`, `recall`, `wayBack`, `beatOn`).
- `police-stages.ts` (240): tabela `Record<PoliceStage, Stage>` z krokiem i następnym etapem. Brak etapu jest błędem typów. Strażnik `left = -1` ma nazwę `TILL_UNSEEN` i pytanie `goesUnseen`.

Jazda jednostki (`drive`, `lineUp`, `obstacles`) jest w `police-stages.ts`: w systemie dałaby cykl importów z tabelą.
`recall` oddaje nowe wezwanie i drogę zamiast wpisywać je w jednostkę. Ponowny eksport `answerCall` i `NEAR_SLACK` z systemu zniknął.

## Dowód
- Siatka `police-unit-golden.test.ts`, 14 scen: co krok wszystkie pola jednostek, auta, załoga, flagi i zdarzenia. Skróty zgodne 42 z 42 (ziarna 1, 2 i 3) na kodzie main c4d59e4e w osobnym worktree. Na stałe zostaje ziarno 1 i obława na ziarnie 2 (jedyna scena, która łapie jedną z 16 mutacji): trzy ziarna zajmowały w CI 176 s i grupa testów przekraczała limit 20 minut.
- 16 mutacji z `docs/mutacje/h4-policja.json` zapala siatkę: kolejność kroków, pominięty `release`, pominięty `disembody`, `left` bez strażnika, warunki tabeli, `SHORT_OF_HER`.
- Przeniesione progi (`--auto-progi`) mają test z obu stron.
- Asercje istniejących testów bez zmian, w czterech plikach zmieniły się importy.

## Pola jednostki z więcej niż jednym piszącym
Tworzy je `takeCall`, a potem:
- `call`, `stage`, `path`, `along`, `left`, `stuck`: `police-stages`, `police-pursuit`, `police-block`
- `aside`, `blocked`: `police-driver` (`goRound`), `police-unit-body`, `police-stages`, `police-pursuit`, `police-block`
- `unseen`: `police-stages`, `police-unit-body`
- `input`: `police-stages`, `police-pit`, `police-pit-approach`, `police-block`
- `seats`: `police-crew`, `police-seats`, `tessen-hunt-system`; `crew`: `police-crew`, `police-seats`

`ghost` pisze już tylko `police-unit-body`. Reszta wymaga wspólnego przejścia na nową drogę w `police-pursuit` i `police-block`, poza listą plików tego kroku.

## Uwaga na przyszłość
Sceny siatki leżą na mapie Lublina. Zmiana reguł policji, jazdy, załogi albo tych pasów zmieni skróty: `vitest -u` ręcznie, z regułą w commicie.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
