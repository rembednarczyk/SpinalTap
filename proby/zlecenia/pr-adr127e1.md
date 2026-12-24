ADR-0127 etap 1: wyjście górą z drabiny z klipu Mixamo „Climbing To Top”, ok. 1,2 s (odpowiedź użytkownika 17.12).

- Kontrakt `Transform.ladderOut?: { kind: "top" | "off"; t }` (ADR p.1).
- sim: `world/ladder-top.ts`, `LADDER_TOP_TIME` 1,2 s, krzywa bioder z okna klipu [1,9; 3,4] s (0,55 m w górę, 1,11 m w przód); `render-sync` wysyła `ladderOut: top`.
- engine: `clips/ladder-clips.ts`, klip bez wysokości bioder (podnosi sim), obniżenie bioder 0,07 nogi, wejście i zejście 0,12 s. Odstępstwo od ADR p.4 opisane w commicie.
- Zapis bez zmian (v64): `mantle` nie jest zapisywany; snapshot w trakcie wyjścia wraca na szczeble.
- Testy: `sim/test/ladder-top.test.ts`, `engine/test/ladder-clips.test.ts` (`pnpm dowod`: padają bez zmiany); 43 pliki z drabiną 430/430; bramki 7/7; złote hashe bez zmian.
- e2e z drabiną Pawilonu w etapie 2 (zeskok).
