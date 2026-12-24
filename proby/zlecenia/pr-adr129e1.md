## Co
ADR-0129 etap 1: osłona w obrazie (bez zmian w symulacji).
- Kontrakt `Transform.cover?: { amount; lateral; low }` w `core/src/ports/types.ts` (pole opcjonalne, bez komendy, zdarzenia i zapisu); plan etapu w ADR.
- 4 klipy Mixamo w tablicy `body`: `coverEnter` (`stand to cover (2)`), `coverExit` (`cover to stand`, `hipsFrom: "last"`, bo kończy na stojąco), `coverSneakL/R`.
- Renderer `clips/cover-clips.ts`: wejście i wyjście we własnym tempie klipu (0,83 i 1,2 s), `amount` wybiera kierunek; osłona niska trzyma pełny kuc, wysoka kroki według znaku `lateral`.
- Podgląd deweloperski `?cover=low|high` (pętla 8,5 s).

## Sprawdzone
- `pnpm gates` 7/7; złoty hash i `SAVE_SCHEMA_VERSION` bez zmian, sim nietknięty.
- Test `engine/test/cover-clips.test.ts` (3 przypadki przez `CharacterViews`); `pnpm dowod`: bez zmiany padają 3/3.
- Weryfikator: PRZYJĘTE. Postać bez `cover` rysuje się bajt w bajt jak przed zmianą (sonda 175 klatek, wszystkie węzły rigu).

## Znane ograniczenia (rejestr, etap 2)
- G-1387 zawrót `amount` w niskiej osłonie skacze; G-1388 zniknięcie pola przy `amount` 1 skacze; G-1389 skok yaw w pętli podglądu. Dziś nic w grze nie ustawia `cover`.
- Brak klipu kroku przy niskiej osłonie; czasy sim 0,5/0,4 s krótsze od klipów; `tactic` NPC jest w zapisie od v46, więc etap 2 zmieni schemat.

## Niesprawdzone
- Podgląd w przeglądarce.
