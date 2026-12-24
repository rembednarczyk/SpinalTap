## Co
ADR-0115, krok B1. Etap `city` w `prepare` czeka tylko na komórki miasta w promieniu 700 m (`SCENERY_NEAR_RADIUS`) od miejsca startu albo zapisu. Pozostałe komórki gra dociąga w budżecie klatki (`MapCity.flush(slice, from)`, commit 5).

## Dlaczego
Przed zmianą etap `city` budował całe miasto (66 komórek, 7,0 s z 13 s etapu). Pierwsza klatka gry pokazuje tylko to, co leży do ok. 500 m.

## Pomiar
Przeglądarka, 4 pary przeplatane, mediany:

| | main | B1 |
|---|---|---|
| etap `city` | 9006 ms | 7515 ms (−16,4%) |
| ekran ładowania razem | 12 179 ms | 10 306 ms (−16,7%) |
| od kliknięcia do pierwszej klatki gry | 52 600 ms | 50 731 ms (−3,9%) |
| wczytanie na Nabrzeżu | 4788 ms | 4742 ms (w rozrzucie) |

`pnpm bench:ab` w node: przebudowa komórek za ekranem ładowania 5591 → 4404 ms (−21,9%).

## Testy
- `packages/engine/test/start-city.test.ts`: prawdziwy `RendererLoading` nad NullEngine, nowa gra i zapis w Podzamczu, 1 km od startu. Sondy mutacyjne: 8 z 8 czerwonych.
- engine, sim i app: 5670 testów zielonych. Symulacja się nie zmienia: hashe zgodne, dwa przebiegi Lublina równe.
- Skan glitchy 4801 → 4801.
- e2e lokalnie: npr-perf 14 z 14, migawka i budżety bez zmian. Smoke pada lokalnie na limicie 90 s tak samo jak na bazie dc30d353, więc rozstrzyga CI.

## Ryzyko
Pierwsze klatki gry dobudowują 17 komórek poza zasięgiem wzroku, na telefonie ok. 17 klatek z przestojem 10–190 ms. Nie sprawdzone na telefonie ani na prawdziwym GPU.

Szczegóły w ADR-0115, w sekcji „Wykonanie (B1)”.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
