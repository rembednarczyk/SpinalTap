Pojazdy z Dysku, etap E1 (decyzje 4.12, ADR-0058 i ADR-0063): źródła i licencje dziewięciu modeli oraz trolejbus Lublina z modelu РоАЗ-5236 w barwach MPK Lublin.

## Zmiany
- **Źródła:** dziewięć modeli w `tools/assets/sources.json` z sha256.
  - Licencja CC BY-SA 4.0 dla modeli (decyzja 4.12) w `fetch.mjs` i `ui/credits/licenses.ts`, z testami.
  - Wpisy w README zestawu i w „Autorach”.
- **Trolejbus:** `tools/city_vehicle_livery.py` i `tools/city_vehicle_wheel.py`.
  - Model liczony w pozie spoczynkowej szkieletu.
  - Barwy według zdjęcia wozu 4035 (`docs/world/koncepty/pojazdy/mpk-lublin-trolejbus-barwy.jpg`): czerwony dach, czarny pas okien ze słupkami, biały pas, jasna zieleń dołu, biały łuk przy przodzie.
  - Drzwi z ramą i podziałem skrzydeł, szyba czołowa z ramą, tablica kierunkowa.
  - Koła 275/70 R22.5 (0,96 m) w nadkolach.
  - Neon warstwy 2077 jako cienka linia przy dachu.
  - LOD: near 1999, lite 349, far 100 trójkątów. Autobus Quaterniusa wypadł z gry.
- **Narzędzia:** spec zrzutów `e2e/vehicle-shots.spec.ts` (bez `SHOTS` jest pominięty), sekcja w ADR-0058, plik w `changelog.d/`.

## Liczby
- `vehicle-props.glb`: 1 542 752 → 1 577 996 B (limit testu 1600 KiB). Nadal 29 węzłów po 1 prymitywie i 1 materiał.
- Wywołania rysowania i aktywne siatki bez zmian:
  - scena referencyjna: 202/279 i 90/119;
  - telefon W-3: 69/92 i 44/60;
  - telefon na deptaku: 210/239 i 141/151.
- Migawka NPR bez zmian. `hashes:check` zgodne, złoty hash bez zmian.

## Testy
- `trolleybus-model.test.ts` sprawdza szyby, słupki, drzwi, ramę, koła i kolory na nadwoziu. Pada na glb z main.
- Test neonu w `vehicle-props.test.ts`.
- Test barw i credits.
- typecheck, lint, depcheck i build zielone.
- Testy engine i app zielone.

## Czego nie sprawdzono
- Sceny „city in TPP” w npr-perf: w kontenerze autora nie startuje w 90 s także na main. Wynik da CI.
- Trolejbus na telefonie i na liniach w mieście: oglądany tylko na placu podglądu.
- Zieleń wychodzi o ton ciemniejsza niż na zdjęciu (#258c3c wobec #25a63c), bo tyle pozwala próbka w palecie.
- Zdjęcie pokazuje wóz przegubowy 18 m, model ma 12 m.

## Dalej
Auta (opcja 3, własne zbliżenia `-hi`), autobus i przystanek, kabina GT: osobne PR-y.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
