## Co
ADR-0066 etap 3: domknięcie. Pomoc celowania (dotyk i pad, nigdy mysz) istnieje już z ADR-0072 etapy 3–4 (`engine/src/input/aim-assist.ts`, `app/src/aim-assist-feed.ts`, ustawienie `aimAssist`). Ten PR dodaje to, czego ADR-0066 wymaga w konsekwencjach:
- `e2e/touch.spec.ts`: po przeciągu przy poziomie standardowym wyłączenie wspomagania i przeciąg z powrotem; obrót równy i przeciwny (tolerancja 0,005 rad), czyli dotyk bez wspomagania działa jak dziś.
- ADR-0066: notka „Zbudowane” pod etapem 3, poprawione zdanie w konsekwencjach.

## Sprawdzone
- `pnpm gates` 7/7 na 70aa787d; późniejsze commity tylko w spec e2e (eslint zielony).
- Hash i `SAVE_SCHEMA_VERSION` bez zmian.

## Niesprawdzone
- `touch.spec.ts` z limitem 180 s lokalnie (wolna maszyna, rozruch 107–156 s); przeszedł przy tymczasowym limicie 420 s bez commita. Wynik da CI.
