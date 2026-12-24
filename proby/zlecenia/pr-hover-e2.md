## Co
ADR-0116 etap 2: wygląd, zbliżenie i buczenie radiowozu Tessenu.
- Wypiek Merc Hovercar (Karol Miklas, CC-BY-SA 4.0) do `veh-tessen`, w wersjach blisko, `-lite`, `-far` i `-hi`.
- Barwy: granat Tessenu, pas LED w progach, napis TESSEN, belka czerwono-cyjanowa.
- Miganie belki bez dodatkowego wywołania rysowania, kołysanie w rendererze.
- Skan `vehicle-pieces` sprawdza też zbliżenia `-hi`.
- Buczenie repulsorów z nagrania CC0, wpisy w README i na ekranie „Autorzy”.

Radiowozu jeszcze nie ma na ulicach. Wejdzie w etapie 3, razem z przejęciem i zapisem v55.

## Budżety
Trójkąty radiowozu, w nawiasie Porsche:

| wersja | radiowóz |
|---|---|
| blisko | 2498 (2461) |
| `-lite` | 337 (349) |
| `-far` | 120 (122) |
| `-hi` | 11 096 (11,7 tys.) |

Wywołania rysowania i aktywne siatki bez zmian. `npr-perf` 5 z 5.

## Testy
- Stopy gondoli leżą 0,5–1,6 cm od repulsorów `TESSEN_HOVER`. Test pada, gdy przesunąć gondolę o 5 cm.
- engine, app, ui i code-health: 3338 testów zielonych.
- Skan glitchy bez nowych miejsc, `hashes:check` i `tables:check` zgodne.

## Na etap 3
Kurz i bryzgi, biodra kierowcy (1,01 m zamiast 0,33 m), encja pustego radiowozu 0,37 m pod zawisem, pola radiowozu w `EngineSound`, `VEHICLE_MODELS` i zapis v55.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
