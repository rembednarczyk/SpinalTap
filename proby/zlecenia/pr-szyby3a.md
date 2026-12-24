## Co
ADR-0131 etap 3a (przezroczyste szyby, część narzędziowa). Obraz w grze bez zmian.

- `tools/city_vehicle_glass.py` przestawia tylko kolejność trójkątów w sześciu zbliżeniach `city/vehicles/*-hi.glb`: szyby razem, `extras.glass` zastępuje `panes`, odcień `t` jako rzadki atrybut `_TINT` (przód 0,25, tył 0,65, podział po słupku B osobno dla każdego wyglądu). Wpięte we wszystkie wypieki.
- Silnik: parser i `VehicleTemplate.glass`, test `vehicle-glass-range`.
- ADR: „Wykonanie (20.12)” i warunki etapu 3b z weryfikacji.

## Dowód
- `pnpm dowod` pada bez zmiany, przechodzi z nią; mutacje 4/4 (TS) i samotest narzędzia 17/17.
- Weryfikator (PRZYJĘTE): w 6 plikach pozycje, normalne, UV, zbiór trójkątów z nawinięciem, obrazy, materiały i pozostałe `extras` zgodne co do bajtu z main; doszły tylko `_TINT` i `glass`. Silnik nie czytał `panes` (tylko 2 testy, przepięte). Dwa wypieki dają bajty repo.
- Bramki 7/7, złoty hash bez zmian. Zbliżenia `closeUp` 1 113 072 B (90,6% z 1200 KiB), `vehicle-props.glb` bez zmian.

## Znane
G-1832 (samotesty narzędzi w Pythonie poza CI), G-1833 (4 trójkąty nosa radiowozu w zakresie szkła, do wyjęcia przed 3b).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
