**Dla gracza:** nic się nie zmienia. Plik Seki dostaje bluzkę, spodnie z ochraniaczami, buty i kurtkę w całości, każdą osobną siatką, przygotowane pod zdejmowanie ubrań (E14c-E14e).

Podstawa: ciało i warstwa podstawowa z #2274 (E14a).

**Dowód**
- Rysowane siatki i obrazy `seki.vrm` są bajt w bajt dawne; pełny strój w podglądzie gry: 0 różnych pikseli.
- `packages/engine/test/base-layer.test.ts`: cztery siatki w kolejności zakładania, w strefach ciała, bez nowego materiału i bez węzła; gra wysyła do karty tyle samo bajtów co z pliku bez nich.
- `tools/blender/test/wardrobe.test.ts`: krój każdej części mierzony z obu stron; 76 z 76 mutacji wykrytych (`docs/mutacje/adr0132-e14b.json`).
- Plik 2,84 → 4,07 MB, KTX2 3,60 → 4,83 MB, tekstury w karcie bez zmian (`models/ktx2/raport.json`).
- Spis części i ile niższa warstwa wychodzi przez wyższą w ruchu, dla E14c: `docs/plany/warstwy-ubran.md`, „Spis części i pomiar E14b”.

**Nie sprawdzono:** testy Pythona nie działają w CI (brak numpy), więc ich mutacje liczono lokalnie; prawdziwy telefon. Przenikanie części w ruchu naprawia E14c.


**Uwaga użytkownika do arkusza E14a:** bielizna z tyłu jest wycięta wyżej, jak na wzorze (`LEG_BACK` w `baselayer.py`); siatki rysowane w grze bez zmian.

**Przy okazji:** `model-donors.test.ts` ma jeden przypadek na losowanie; cztery wczytania całej obsady w jednym przypadku przekroczyły 20 s przy sprawdzeniu main po #2274.
