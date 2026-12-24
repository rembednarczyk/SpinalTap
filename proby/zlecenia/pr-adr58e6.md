## Co
ADR-0058 etap 6, krok 2: decale między szybami. Graffiti i tabliczki adresowe stają na filarach między oknami (także przemysłowe ściany Nabrzeża), nigdy na szybach i drzwiach.
- Generator `tools/osm-import` (`props-decals.ts`): strefa `pier` między szybami, odstęp co najmniej 0,6 m, drzwi wyłączone, reguła przejść (`ctx.passages`) dla wszystkich stref.
- `streetsInFront` przyjmuje `u`: tabliczka na filarze ma przed sobą ulicę z adresu (poprawka po skanie `decal-plate-street` w czechowka-1-0).
- Tablice `props` przeliczone `pnpm osm:props` (graffiti 330 → 911, tabliczki 10 → 146).
- ADR, `changelog.d/2026-12-17-decale-miedzy-szybami.md`.

## Sprawdzone
- `pnpm gates` 7/7; złote hashe bez zmian (decale bez brył); sim, persistence i engine bez zmian.
- Test `props-decals-piers.test.ts` (dowód: pada bez zmian generatora i bez poprawki `streetsInFront`).
- Skan `-t decal` 14/14; ponowne `pnpm osm:props` bez różnic.
- e2e npr-perf 10/10; różnica migawki tylko w pozie ręki bohaterki (broń), żadnej zmiany decali w kadrze, migawka bez zmian.
- Weryfikator: PRZYJĘTE.

## Niesprawdzone
- Zrzut tabliczki w grze (narzędzie zrzutów przekracza limit przy starcie na Starym Mieście, G-1381).
