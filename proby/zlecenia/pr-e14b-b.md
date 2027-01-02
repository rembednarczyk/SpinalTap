**Dla gracza:** nic się nie zmienia. Plik Seki dostaje bluzkę, spodnie z ochraniaczami, buty i kurtkę w całości, każdą osobną siatką, przygotowane pod zdejmowanie ubrań (E14c-E14e).

Podstawa: ciało i warstwa podstawowa z #2274 (E14a). Warstwa podstawowa jest z tyłu wycięta wyżej, jak na wzorze; gra jej jeszcze nie rysuje.

**Dowód**
- Rysowane siatki i obrazy `seki.vrm` są bajt w bajt dawne; pełny strój w podglądzie gry: 0 różnych pikseli.
- `packages/engine/test/base-layer.test.ts`: cztery siatki w kolejności zakładania, w strefach ciała, bez nowego materiału i bez węzła; gra wysyła do karty tyle samo bajtów co z pliku bez nich.
- `tools/blender/test/wardrobe.test.ts`: krój każdej części mierzony z obu stron; 76 z 76 mutacji wykrytych (`docs/mutacje/adr0132-e14b.json`).
- Plik 2,84 → 4,06 MB, KTX2 3,60 → 4,83 MB, tekstury w karcie bez zmian (`models/ktx2/raport.json`).
- Spis części i ile niższa warstwa wychodzi przez wyższą w ruchu, dla E14c: `docs/plany/warstwy-ubran.md`, „Spis części i pomiar E14b”.

**Nie sprawdzono:** testy kroju w Pythonie CI pomija (brak numpy), więc zielone CI ich nie obejmuje; one i ich mutacje liczone lokalnie na ostatnim commicie. Prawdziwy telefon. Przenikanie części w ruchu naprawia E14c.

**Przy okazji:** `model-donors.test.ts` ma jeden przypadek na losowanie zamiast pętli; losowania i oczekiwane wartości bez zmian. Warstwa podstawowa ma z tyłu wyższy krój (`LEG_BACK`), zgodnie z uwagą użytkownika 02.01.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
