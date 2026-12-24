Decyzja użytkownika z 3.12: „inni kierowcy tak jak pisałeś, w sportowych niscy”. Każde auto uliczne nosi niski model sportowy, a wysocy z tłumu (1,83 i 1,93 m) przebijają za kierownicą jego dach (G-1093, pomiar przy #1315).

## Zmiana
- `core/ports/types.ts`: opis widoku NPC dostaje flagę `driver` (kierowca auta ulicznego).
- `sim` (`ejected-driver.ts`): kierowca wyciągany z auta ma `driver: true`.
- `engine` (`model-cast.ts`, `model-library.ts`, `model-variant.ts`): nowa rola puli `driver`. Bez niej w manifeście kierowca losuje z puli przechodniów. Odmiana wyglądu jak u tła.
- `app/public/models/manifest.json`: `pools.driver` = tylko `civilian.vrm` (1,59 m). `mori.vrm` (1,67 m) przebija dach o 1,5–2,8 cm.
- ADR-0097 (nowa sekcja), `docs/decyzje.md`, dopisek G-1093, wpis w `changelog.d`.

Wzorzec: pule modeli według roli (ADR-0076). Ograniczenie wzrostu jest w danych manifestu: nowy niski model to jeden wpis.

## Sprawdzone
- Testy padają bez zmiany źródeł: `model-cast` (engine), `vehicle-carjack` (sim). Z nią przechodzą.
- `model-manifest` (app) czyta pulę i sprawdza, że jej pliki są w puli przechodniów.
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`: zielone.
- `pnpm test:related`: 703 z 703 testów.
- Złoty hash bez zmian.

## Niesprawdzone
- Test „każdy plik puli kierowców mieści się pod dachem” dojdzie po scaleniu #1315, bo tam jest pomiar wierzchołków wobec dachu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
