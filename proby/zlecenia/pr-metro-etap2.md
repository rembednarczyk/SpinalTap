## Co
Etap 2 generatora scen w metrze (ADR-0117 §6, §7).

- **Obsada (kontrakt `RenderPort.setMetroRide`).** `MetroRideView.cast?: readonly MetroRider[]` (archetyp, czynność, miejsce, wygląd). App składa obsadę (`presenters/metro-cast.ts`): każdy mówiący scenki i statyści zależni od pory (noc 0–1, ranek 2, dzień 1–2), deterministycznie z ziarna przejazdu. Engine (`renderer/metro-cast.ts`) tylko stawia; bez `cast` zostaje `ridersFor`.
- **G-1119 osobnym commitem (55aa8191).** Pasażerowie bez pozy z dobytą bronią: pusty ekwipunek obsady i schowanie broni przy spawnie. Test `metro-riders-unarmed` pada bez poprawki (`drawn 1.00`).
- **Siedzący na ławce.** Wysokość z bioder modelu (`rig.hips`), stopy 12 cm przed krawędzią siedziska.
- **Treść.** 38 scenek w en i pl (22 nowe: pora, pogoda, flagi gracza, trasy, reklamy frakcji), okno pamięci 6, co najmniej 8 kandydatów na każdą parę stacji, godzinę i pogodę bez flag. en: „Man/Woman on the train” zamiast dwóch „Passenger”, scenka 7 z nazwą wieży.
- ADR-0117 „Wykonanie (etap 2)”, `changelog.d/2026-12-05-metro-obsada-scenki.md`.
- Rejestr: G-1119 „w PR”, nowe G-1125 (wysoki model siedzi nad stołkiem poza metrem, pomiar NullEngine).

## Wzorce
Reguły do faktów (Ruskin), storylety z obsadą ról (Emily Short, „Storylets: You Want Them”); różnice w ADR-0117.

## Sprawdzone
typecheck, lint, depcheck, build; testy core, narrative, app, ui, engine; code-health, skan i18n, hashes:check; złoty hash i schemat zapisu bez zmian. Zrzuty wagonu przed i po (noc, ranek) obejrzane.

## Czego nie sprawdzono
Rzadkie ogólne scenki: 6 z nich nie padło w 320 przejazdach testowych. Zapasowi pasażerowie `ridersFor` (bez obsady) stoją w drzwiach jak dotąd.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
