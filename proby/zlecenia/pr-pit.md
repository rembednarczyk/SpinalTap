## Co
ADR-0116 etap 6e: PIT radiowozu pościgu poziomu 3 i, jako krok 0, zderzenia dwóch aut z fizyką.

- **Krok 0** (`sim/world/vehicle/car-pair.ts`): port rozwiązywania par z PodRcr (`PodCollisionSolver`/`applyPairImpulse`). Radiowóz pościgu, jej auto i auta, które zostawiła, przestają się przenikać. Masy z `CRASH_SPEC`, odbicie 0,35, tarcie 0,3, `VehicleHit`/`takeHit` z `crashShares` (ADR-0130), bez czynów. Auta ruchu dalej przez `collideTraffic`.
- **Jeden dźwięk zderzenia z jej autem** (`pair-struck.ts`): drugie auto pary dostaje `VehicleHit` ze `struck` przed jej zdarzeniem, jak przy uderzeniu w auto ruchu; kolejność nie zależy od id; id jej auta brane raz na początku kroku.
- **PIT** (`sim/world/police-pit.ts`): progi z planu (8–18 m/s, 0,5–1,5 m w bok, ±0,5 m od tylnej osi, 30 m prostej bez pieszych, 0,6 s skrętu, 20 s odstępu przez flagę domeny, bez zmiany schematu zapisu). Odstępstwo: skręt bez asystenta z pełnym gazem (mediana obrotu 97° wobec 12° z asystentem); PIT nie daje zgłoszeń.

## Dowód
- `pnpm dowod`: `car-pair-world` i `car-pair-hit` padają bez zmiany, przechodzą z nią.
- Mutacje: 32/32 etapu plus 3/3 testów jednego dźwięku (wzajemność, energia z `crashShares`, id jej auta na żywo) padają.
- Bramki 7/7, złoty hash bez zmian, `vehicle-system.ts` 483 linie.
- Weryfikacja: dwa razy NIE PRZYJĘTE (podwójny dźwięk, potem luki testów), trzecia runda PRZYJĘTE; sondy 12 układów PIT i 24 zderzeń łańcuchowych bez wystrzeleń, przenikania, zgubionych i podwójnych zdarzeń.

## Znane ograniczenia
- Radiowozy jadą kolumną za nią, więc w grze PIT będzie rzadki do etapu z podjazdem na pozycję.
- G-1826 (złoty hash nie obejmuje zderzeń aut z fizyką), G-1827 (zderzenia radiowozów daleko od niej grają dźwięk), G-1828 (fazy PIT bez `worldTimeScale`), G-1829 (kolejność id przesuwa zderzenie łańcuchowe o krok).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
