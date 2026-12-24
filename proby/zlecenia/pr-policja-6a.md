## Co
ADR-0116 etap 6a: strzał graczki do radiowozu Tessen albo w promieniu 30 m od niego uruchamia pościg Tessen (heat 1).

- core `crime/patrol.ts`: reguła `policeShot` (heat 0 → 1 z Tessen i kontakt; gdy Tessen już ściga, tylko kontakt; pościg innej frakcji bez zmian).
- sim `systems/police-shots.ts`: słyszą patrole w ruchu i jednostki na wezwaniu; pusty radiowóz przy W-3 i przejęty nie słyszą. Trafienie liczone geometrią linii kuli przez bryłę radiowozu. Wywołanie w `fireShot` przed świadkami kroku.
- Trafienie radiowozu z załogą zgłasza załoga jako `assault`, raz na radiowóz (przejściowe `street.shotCars`, poza zapisem).
- Promień: min(30 m, `alertRadius` broni), więc tłumik słychać z 10 m.
- Reszta etapu 6 opisana jako 6b w ADR.

## Sprawdzone
- Bez wywołania w `fireShot` padają 3 z 7 testów `sim/test/police-shots`; mutacje strażników dają padające testy.
- `pnpm gates` u autora OK (303 s). Zapis v60 bez zmian, złote hashe bez zmian.

## Niesprawdzone
- e2e (bez zmian renderera).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
