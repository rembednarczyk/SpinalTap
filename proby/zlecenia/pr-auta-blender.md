## Co

Zbliżenia aut wypiekane przez Blendera (ADR-0058, decyzja użytkownika 17.12: Porsche, potem Datsun i reszta aut):
- `tools/blender/decimate.py`, `bake_ao.py`, `tools/city_vehicle_blender.py`; pliki odtwarzane bajt w bajt (Blender 4.0 ze skryptu startowego środowiska).
- **Porsche 930** (`veh-porsche-hi.glb`): czysta decymacja zamiast poszatkowanej siatki, wypieczone AO; 11 849 trójkątów.
- **Datsun** (`veh-datsun-hi.glb`): `blender: 35` + `flat_cells`, bez AO (UV źródła nakładają się w 92%); złe trójkąty 2761 → ≤12.
- **Tessen** (`veh-tessen-hi.glb`): decymacja + AO z Cycles w UV źródła mnożone w skórę; gondole zostają przy meshoptimizer (kolaps Blendera przesuwał stopę o 3,4 cm); złe trójkąty 551 → 5.
- Test złych trójkątów z progiem 12 dla wszystkich trzech (pada na plikach z main), sonda `normalsOff` w `packages/engine/test/vehicle-probes.ts`.
- Wersje dalekie (`veh-*.glb`) bez zmian.

## Sprawdzone

- Weryfikator: Porsche PRZYJĘTE, Datsun i Tessen PRZYJĘTE; odtworzenie wszystkich 6 plików bajt w bajt, dowód 29 testów.
- `pnpm gates` zielone u autora.
- Zrzuty przed i po (12 par na auto) obejrzane przez weryfikatora i wysłane użytkownikowi.

## Nie sprawdzone

- Pomiar wydajności przed i po. Najgorszy przypadek pamięci zbliżeń nie rośnie (Porsche 13,2 MB GPU).
- Drobny biały „szewron” na lewym tylnym błotniku Datsuna (do rejestru).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
