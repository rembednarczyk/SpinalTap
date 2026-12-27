Naprawia: G-622

Obrys (pudełko) siatek postaci liczy się raz na plik. Dotąd loader glTF liczył go dla każdej siatki, skórując wszystkie wierzchołki na procesorze, a każda nowa postać powtarzała to dla swoich klonów. Pudełka są co do bitu takie same, więc obraz się nie zmienia.

## Zmiana
- `model-bounds.ts` (nowy): `loadUnboxed` wczytuje plik bez obrysu siatek ze szkieletem, `boxSkinnedMeshes` liczy go raz na wspólne wierzchołki (2 lub 3 razy na plik), `cloneBoxed` daje figurom pudełka z siatek pliku.
- `ModelLibrary` i pliki ubrań (`garment-assets.ts`) korzystają z nowego wczytywania. Z pliku ubrania czytana jest tylko tkanina, więc obrysu nie liczy się wcale.
- Babylon liczy obrys w konstruktorze klona i nie ma na to przełącznika. `cloneBoxed` podmienia `Mesh.prototype.refreshBoundingInfo` na czas jednego synchronicznego wywołania i oddaje je w `finally`.
- Obejście testowe `skipSkinnedBounds` znika, bo nie ma już czego pomijać.

Wypiekanie pudełek do danych odpadło: liczenie kosztuje 3 do 7 ms na plik (NullEngine).

## Pomiar (Chromium bez GPU, przed i po w tym samym przebiegu, dwa przebiegi)
| | przed | po |
|---|---|---|
| obrys przy starcie w Neon Koi | 1687 i 1881 ms (590 siatek) | 55 i 49 ms (19) |
| z tego klony | 280 i 304 ms (170) | 0 |
| obrys nowych postaci tuż po starcie | 77 i 94 ms (45 siatek) | 0 |
| zadanie z największym obrysem | 698 i 767 ms, w tym 587 i 643 obrysu | 186 i 89 ms, w tym 22 i 9 |
| cały start | 15,1 i 15,4 s | 13,4 i 13,4 s |

- Maszyna była szybsza niż przy zgłoszeniu (tam 22,6 s startu i 2,37 s obrysu). Na telefonie niezmierzone.
- Najdłuższe zadanie startu (2,5 do 2,7 s) zostaje: nie ma w nim obrysu.
- Wywołania rysowania w czterech kadrach wokół Seki: 539, 337, 313, 312 przed i 539, 338, 313, 313 po. Siatek postaci tyle samo.

## Dowód
- `pnpm dowod`: `model-bounds.test.ts` pada bez zmiany (np. `ganger.vrm`: 19 przeliczeń zamiast 2), przechodzi z nią. Dla każdego pliku z manifestu porównuje pudełka z tymi, które liczy Babylon.
- `model-bounds-poses.test.ts`: siedem plików, osiem póz, osiem stron, cztery brzegi kadru. Te same siatki w kadrze i ta sama odległość do sortowania co z pudełkami Babylona.
- Mutacje na GitHubie: 24 z 24 padają (`docs/mutacje/obrys-postaci.json`). Dwudziesta piąta, słabo włączony kształt twarzy, doszła po kontroli i sprawdzona jest lokalnie.
- Niezależna kontrola: 35 postaci, 7 póz, 8 stron i brzegi kadru bez różnicy w pudełkach, w tym, co widać, i w kolejności; własny pomiar obrysu przy starcie 2553 → 42 ms. Różnica całego startu zależy od obciążenia maszyny, pewny jest sam obrys.

## Czego ta zmiana nie rusza
Dzisiejsze pudełko nie obejmuje całej postaci w pozie: siatki ciała wystają poza nie w osi przód-tył do 0,58 m (Kaito, cios), w leżeniu do 0,20 m. Taka siatka może zniknąć przy samym brzegu kadru, tak samo przed zmianą i po niej.

Schemat zapisu, złote hashe, migawki i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
