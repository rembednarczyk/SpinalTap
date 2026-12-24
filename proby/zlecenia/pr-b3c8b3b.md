ADR-0115 B3c8b3b: warstwy ruchu wychodzą z kaflem, trasy wracają do ducha, pamięci trasy w systemach puszczają trasy, które wyszły. Gra dalej nie włącza zwalniania (B3c8d).

- `TrafficTiles.leave`: kawałki, węzły i krawędzie kafla wychodzą, końcowe dziury list przycinane; trasa domykana przez kafel staje się duchem (ten sam obiekt opróżniony albo nowy duch w slocie). `left` i `keptSince` po trasie.
- `TrafficLayers.leave` i `toLeave` (histereza tras całych, ćwierć kafla); `MapTileStream.release` zwalnia też warstwy `traffic`, poza dzierżawami.
- `routesLeftCheck` w `content/traffic.ts`: puszczają `bendsOf`, `samplesOf`, `stretchesOf` (obie kolejności pary), `pointsBoxes`, plany trolejbusów. `pointsBox` przeniesiony z `traffic-system.ts` (722 → 712 linii). Plany patroli zostają (tylko trasy `cars`, bez geometrii).
- Warunki v1677: kafel wracający bez budynków albo ze stromym terenem zabija M1, M2, M4; asercja mostu przed `heightAt` (M7).
- `bench:memo`: przypadki `mayMeet` i `vehiclePlan`.

Sprawdzone (autor, HEAD kodu 3a9bd847 wobec 0ed33ab8): `reach:equal` równe co do bitu, `ring:edge` 0 braków, 0 odczytów duchów; skan 4809 → 4809; sterta 235,9 → 235,4 MB bez release, 219,4 → 218,8 z release (szum); `bench:memo` 0/13 ponad szumem; złoty hash i `hashes:check` bez zmian; mutacje 20/20 padają (`docs/mutacje/b3c8b3b.json`); `pnpm dowod` pada bez zmiany, przechodzi z nią; bramki sim i app 8/8.
Nie sprawdzone: e2e i gra w przeglądarce (CI). Zostaje: `keptSince` dla chunków bez kafla (W-3, Trasa Podziemna) i sha przy powrocie kafla (B3c8c/d). Weryfikacja: change-verifier.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
