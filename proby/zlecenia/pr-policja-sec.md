## Co

ADR-0116, kawałek `securityAt`: Tessen jest ochroną we wszystkich dzielnicach (decyzja użytkownika 13.12). Hebi zostaje tylko gangiem.

- `crime-system.ts`: `securityAt` zawsze zwraca `"tessen"`. Świadkiem-patrolem jest tylko Tessen, więc ganger Hebi na swoim terenie nie zgłasza przestępstwa. Terytoria Hebi bez zmian.
- Testy w 16 plikach przechodzą z Hebi na Tessen. Zmienia się tylko frakcja, asercje zostają.
- Nowy test w `takedown-witness`: ganger Hebi nie jest świadkiem-patrolem.
- Złoty hash `determinism`: b66202aa → 7685856c, z regułą w commicie. Zatwierdził go orkiestrator po PRZYJĘTE weryfikatora, zgodnie z regułą ADR-0116.
- ADR-0116 ma sekcję „Wykonanie (`securityAt`, 14.12)”. Wpis w `changelog.d/`.

## Sprawdzone

- Weryfikacja vsec PRZYJĘTE.
  - Przebieg floorRun krok po kroku: różni się tylko frakcja heat i stan szukania.
  - Podzamcze i Alchemia: wsparcie przyjeżdża radiowozami.
  - Stare zapisy z heat Hebi działają.
  - Dodatkowo przeszło 231 testów spoza test:related.
- Dowód: bez zmiany reguły pada 18 z 54 testów w 6 plikach.
- `pnpm gates`: zielone poza hashes:check przed wpisaniem hasha. Po wpisaniu `determinism` przechodzi 10/10.

## Czego nie sprawdzono

- Gry w przeglądarce. e2e zostaje dla CI.
- Do decyzji i rejestru:
  - kamera skrytki Hebi (`dev:targ-stash-cam`) zgłasza teraz do Tessen;
  - zbrodnia na terenie Hebi nie odbiera już tolerancji gangerom Hebi (ADR-0091 §3a).
