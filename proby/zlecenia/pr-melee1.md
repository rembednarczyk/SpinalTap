Walka wręcz, etap 1 (ADR-0125, decyzja użytkownika 16.12): pięści na slocie 3, dopóki Seki nie założy broni białej, z klipami Mixamo z paczki combat.

- `core`: `fists` w `WeaponId`, `WeaponClass` i `WeaponLook` (bez instancji przedmiotu); klawisz 3 i kółko myszy zawsze sięgają slotu 3; nazwa i opis w i18n en/pl, ikona `fist`.
- Cios: combo ×1, ×1, ×1,8 (trzeci mocny) bez nowego wejścia; garda pięściami bierze ×0,4 ciosu wręcz, kula przechodzi w całości.
- Klipy: Fight Idle (postawa, górna część ciała), Punching (ciosy 1–2), Cross Punch (cios 3), Body Block (garda), Taking Punch (trafienie bez gardy). Klipy obrócone tak, by głowa patrzyła przed siebie; cios ląduje na końcu zamachu symulacji.
- Import `tools/animations --only` z pięcioma klipami; istniejące klipy bez zmian, tablica +63,6 KB.
- ADR-0125 z tabelą klip → zdarzenie na etapy 2 i 3, wpis w `docs/decyzje.md`, `changelog.d`.

Testy: 11 nowych (`fists.test.ts`, `fist-clips.test.ts`, ok. 5,4 s); mutacje 7/7 padają. Złoty hash bez zmian, migawka NPR bez zmian. Bramki 7/7 u autora.

Nie sprawdzono: wyglądu ciosu i gardy (brak zrzutów), pięści w FPP (etap 2).
