ADR-0119 E3 cz. 4: torba na wynos. Zwłoki usunięte przed przeszukaniem (reguły E2, uśpienie chunka) zostawiają łup w torbie na wynos.

- sim/core: pojemnik `style: "takeaway"` (`releaseFromBody`), 300 s, ten sam ekran łupu, limit 12 toreb. Zwykła torba przy kryjówce bez zmian.
- Port: `RenderKind loot.style: "bag" | "takeaway"` (ADR-0119 §5).
- Zapis v64 → v65, migracja tylko numer; walidacja przyjmuje `takeaway`.
- Model z Blendera: `tools/blender/props/loot.py`, `city/loot-props.glb` (396 trójkątów, 15 KB); `tools/city_blender.py` odtwarza 26 plików bajt w bajt.
- Złote hashe v65 wpisane ręcznie (tylko numer wersji; kolumna v64): determinism 27337bec, sidestep 95df994b / 5acbc0c1. Zgoda użytkownika 17.12.
- Weryfikacja: PRZYJĘTE (dowód 8 testów pada na bazie, 32/32 ze zmianą; hashe sprawdzone z wersją 64 i 65).
- Znane: zastępcze pudełko nie wymienia się na model, gdy plik rekwizytów dojdzie po zbudowaniu torby (do rejestru).
