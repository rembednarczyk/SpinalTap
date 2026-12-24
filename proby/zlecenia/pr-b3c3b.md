## Co
ADR-0115 B3c3b: sim przy starcie nie buduje stacji metra na nabrzeżu ani scenerii scen całego miasta.

- Lista grup świateł scen i `ROOM_DETAIL_SCENERY` nie budują już stacji nabrzeża: miejsca wejść metra liczone z samego planu, bez terenu; każde wejście i peron powstaje leniwie przy pierwszym czytelniku. Dawne listy całego miasta składają się z tych samych obiektów.
- Pokoje, W-3 i Alchemia budują się dopiero, gdy pyta chunk, którego granice spotykają ich teren.
- `GameScene.site`: komentarz z testem (jedyna rzecz poza terenem sceny to woda basenu W-3, 1,5 m, w swoim chunku).
- Asercja jedynych kluczy budynków i wiat z bazą 0 w `map-reach-readers`; poprawka zdania ADR o POI w granicach chunka.
- Sekcja „Wykonanie (B3c3b, 9.12)” w ADR-0115.

## Wzorzec
Lazy Load i Spatial Partition („Game Programming Patterns”), pierścienie streamingu jak World Partition; różnice w ADR.

## Dowód
- Sonda startu w sim, odczyty nabrzeża: grupy świateł 25 → 0, światła w promieniu 300 m 25 → 0, katalog bez aut i barier 22 → 0; katalog z barierami 47 → 47 (sieć ruchu, B3c5).
- Sonda z rendererem: start 106 → 106 (sieć ruchu, zaparkowane auta i teren, B3c4 i B3c5).
- Skróty w trzech kolejnościach importu równe main, złoty hash bez zmian, `hashes:check` zgodny, `scan:diff` 4809 → 4809, mutacje 18/18 czerwone.
- Lokalnie: typecheck, lint, depcheck, code-health, test:related 637, sim/core/persistence/app 4660, build.

## Nie sprawdzono
- e2e (CI), `bench:ab`, pełne testy engine.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
