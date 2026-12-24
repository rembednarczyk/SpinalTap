## Co się zmienia
- **`pnpm podglad:postac <plik> --out <katalog>`.** Stałe arkusze w prawdziwym `BabylonRenderer`, bez symulacji i miasta: szybki, obrót, pozy, miny, rozmowa, odległości, szereg, porównanie z dzisiejszym plikiem i do ośmiu ciał w jednej skali.
- **`raport.json`.** Wzrost i dziewięć obwodów na gotowej siatce (z ubraniem i sama skóra), przenikanie części w siedmiu pozach, odwrócone normalne, stopy nad podłogą.
- **`pnpm ocena:slepa zestaw|wynik`.** Pary w obu kolejnościach, strony kontrolne czyste i z wadą, klucz poza katalogiem zestawu.
- **Silnik** odrzuca szkielet, którego kości leżą w jednym punkcie (`parts.glb`), z czytelnym ostrzeżeniem i zostawia postać proceduralną. Wcześniej taki plik był zakładany.

## Do uwagi przy przeglądzie
- W grze zmienia się tylko odrzucanie wadliwego szkieletu. `FaceRig.hold`, `stats.wornBy` i `character-inspect.ts` woła wyłącznie podgląd; w paczce gry nie ma kodu narzędzia (sprawdzone grepem po buildzie).
- `character-models.ts` zmienia też E0, więc możliwy jest mały konflikt. `toon-shader.ts`, `spring-bones.ts` i `model-library.ts` nietknięte.
- Cieniowanie `sheet` (ADR-0142) ma tylko miejsce w `src/shading.ts`. Dziś polecenie odpowiada, że silnik go jeszcze nie ma.
- Obecne pliki gry mają po 16-34 wady przenikania, więc nowy plik porównuje się z dzisiejszym (`--dzis`), a nie z zerem.

## Sprawdzone
- `pnpm gates`: 7 z 7. Złoty hash i schemat zapisu bez zmian.
- Powtórka w świeżej przeglądarce: 0 różnych pikseli na 11 arkuszach.
- Sześć ujęć z raportem: 11,6 s przy load ok. 13.
- `pnpm dowod` dla odrzucenia szkieletu: pada bez zmiany, przechodzi z nią. Mutacje `docs/mutacje/adr0132-e2b.json`: 32 z 33 łapane w pełnym biegu; ostatnia („brzeg mankietu liczony”) pada po poprawce testu, pełnego biegu po poprawce nie powtarzano.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
