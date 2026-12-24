## Co
ADR-0116 etap 8d2: niszczenie mienia i włamanie do auta przy policji Tessen.

- Nowe rodzaje czynów `vandalism` i `carBreakIn` w `core`.
- Niszczenie zaparkowanego auta i włamanie bez odjazdu to czyny, które widzi patrol. Bagażnik obcego auta liczy się jako włamanie.
- Kradzież po zgłoszonym włamaniu nie dokłada drugiego heat. Znacznik `#seen` w fladze auta przechodzi przez zapis i przenumerowanie id aut.
- Odjazd liczy się sumą odcinków jazdy, także przy wysiadaniu między nimi. Ruch auta bez graczki (próg 0,3 m) przesuwa punkt odniesienia.
- Strzał w postać obok auta nie jest niszczeniem auta.
- Kamer miejskich i witryn nie ma jako obiektów, więc są poza etapem (opis w ADR).

## Dowód
- Weryfikator: r1 NIE PRZYJĘTE (4 wady), r2 PRZYJĘTE z 2 uwagami, obie poprawione w 4cc41a89. Każda poprawka ma test, który pada na ff28cca3 i przechodzi na HEAD.
- `police-*`, `body-stowage`, `determinism`: 22 pliki, 171 testów zielonych; złoty hash bez zmian.
- `pnpm gates` 7/7.
