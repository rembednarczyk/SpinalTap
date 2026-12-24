## Co
ADR-0115 B3c1: rejestr kafli mapy z duchami i histerezą, bez zwalniania. Rozruch gry idzie przez rejestr z całym miastem, więc wynik dla gracza jest równy main. W ADR-0115 plan B3c (B3c1–B3c8).

## Wzorzec
Streaming świata kafelkami z histerezą promieni wczytania i zwolnienia (world partition / level streaming jak w Unreal i open-worldach), chunk niewczytany jako pełnomocnik (Proxy, GoF) podający tylko id, dzielnicę i granice.

## Zmiany
- Core: `MAP_TILE_DRAW_RADIUS` 1564 m, `MAP_TILE_DRAW_UNLOAD_RADIUS` 1628 m, `mapTilesHeld` (histereza).
- Sim: `MapTileRegistry`; chunk bez treści to duch (inny odczyt daje błąd z nazwą chunka); `toEnter` od najbliższego, `toLeave` tylko nazywa. `openMapTiles`, `enterMapTiles`: kafel, który się nie wczytał, zostaje poza pamięcią i można poprosić znowu. Przy wszystkich kaflach zwykłe tablice, bez Proxy.
- 7 testów sim, 2 core; 19 sond mutacyjnych czerwonych.

## Liczby
| pomiar | main | gałąź |
|---|---|---|
| tablice 16 kafli z JSON | 0,014 ms | 0,017 ms |
| fragment `index` | 4,40 kB (gzip 2,14) | 7,04 kB (gzip 3,15) |
| fragment `settings` | 3403,64 kB | 3403,64 kB |
| scan:diff | 4803 | 4803 |
| mapa | 0,95 km² | 0,95 km² |

## Bramki
typecheck, lint, depcheck, code-health, i18n-scan, hashes:check (złoty hash bez zmian), tables:check, skan glitchy, testy engine i app 3068, testy core/sim/persistence 3795, build.

## Czego nie sprawdzono
Pełne e2e (CI), telefon, pamięć w przeglądarce, `bench:ab` sesji. Lokalny smoke kliniki przekraczał 90 s pod load 6–16 (tak samo na buildzie main).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
