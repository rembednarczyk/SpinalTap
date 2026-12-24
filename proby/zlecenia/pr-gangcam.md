## Co

ADR-0116, decyzje użytkownika 1A i 2A z 16.12.

- **1A, kamera gangu.** Nowa funkcja `gangCamera` w `sim/systems/gang-witness.ts`. Kamera frakcji innej niż Tessen nie zgłasza przestępstwa, więc nie ma `CrimeReported`, heat ani wezwania policji. Ludzie frakcji kamery w promieniu 20 m dostają trop (`tipOff`).
  - Działa w strefie (`runCameras`), przy przestępstwie w widoku (`witness`) i przy ciele (`body-watch-system`).
  - Kamery Tessen bez zmian. `sendSecurity` też korzysta z `tipOff`.
- **2A, tolerancja Hebi.** Przytomny członek terenu, którego gang toleruje graczkę, widzi strzał, napaść albo zabójstwo i prowokuje gang w swojej dzielnicy (`provoke` z `territory-system`, teraz eksportowane). Kradzież, wtargnięcie i włamanie nie prowokują.
- Testy: nowy `gang-camera.test.ts`, rozszerzony `takedown-witness.test.ts`. Helper `camera` w `takedown-scenes.ts` to teraz kamera Tessen, z frakcją jako parametrem.
- Wpisy w `docs/decyzje.md`, ADR-0116 „Wykonanie”, `changelog.d/`, mutacje `docs/mutacje/adr0116-kamera-gangu.json`.
- Złoty hash bez zmian (7685856c).

## Sprawdzone

- Weryfikacja PRZYJĘTE:
  - dowód `pnpm dowod`: 14 testów pada bez zmiany i przechodzi z nią;
  - kamera Tessen daje to samo zgłoszenie i heat co przed zmianą;
  - nie ma podwójnej prowokacji (uraza 15 i 25 w obu wariantach);
  - dodatkowe 22 pliki testów spoza `test:related` dają 215/215 zielonych.
- Mutacje 9/9 zgodne. `pnpm gates` 7/7 zielone.

## Czego nie sprawdzono

- Gry w przeglądarce (skrytka Hebi, prowokacja Rynku na żywo). E2e i pełne testy pakietów zostają dla CI.
- Do rejestru:
  - `gangWitnesses` nie sprawdza, czy miejsce czynu leży na terenie członka. Członek przy granicy prowokuje też za nią.
  - `test:related` przy zmianie `crime-system` nie wybrał `determinism`, `territory` ani `street-crime*`.
  - `crime-system.ts` ma 497 z 500 linii.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
