# tools/mesh-tools

Narzędzia siatek do wypieków `tools/city_*.py` (decyzja użytkownika 20.11), przypięte w lockfile:

- `meshoptimizer` 1.3.0: upraszczanie kwadrykami błędu, `src/simplify.ts` (JSON na stdin i stdout), wołane z `tools/city_qem.py` (auta i tłum, ADR-0058, wpis z 20.11).
- `gltfpack` 1.3.0: `pnpm --filter @seki/mesh-tools exec gltfpack -i in.glb -o out.glb [-cc] [-tc]`; `-tc` koduje tekstury do KTX2 z BasisU. Gra wczytuje dziś pliki rekwizytów własnym parserem (`city-props.ts`) bez dekodera meshopt i KTX2, więc kompresja to osobny etap z pomiarem. Uwaga: wersja z npm nie koduje tekstur (`-tc` wymaga natywnego programu), a przepakowanie gubi rozszerzenia VRM; postacie koduje `src/ktx2`.
- `src/ktx2` (`pnpm wypiek:ktx2`, ADR-0076): tekstury bazowe postaci do KTX2 w UASTC, reszta pliku `.vrm` bez zmian. Koduje `ktx2-encoder` 0.6.0 (Basis Universal, MIT i Apache-2.0), dekoder gry składa z `@babylonjs/ktx2decoder` 9.32.0 (`--dekoder`). Wynik leży w repozytorium (`packages/app/public/models/ktx2`, 42 MiB) i po zmianie `.vrm`, opcji kodowania (`src/ktx2/options.ts`) albo wersji kodera trzeba go powtórzyć (ok. 6 min na 3 wątkach): `raport.json` ma skrót pliku źródłowego i kodowania (G-2067), a `packages/app/test/ktx2-models.test.ts` go sprawdza, bo CI nie wypieka.

Samotesty narzędzi wypieku (`python3 tools/city_vehicle_*.py` i unittest `tools/garments/`) biegną w teście `test/python-selftests.test.ts` (G-1832); CI daje im osobnego Pythona 3.13 z `numpy` i `Pillow` z `python-requirements.txt` (zmienna `SEKI_PYTHON`), a samotest zbliżeń (`city_vehicle_closeups.py`, ok. 5 s) uruchamia krokiem w jobie „Typecheck, lint…”.

Blender 4.0.2 bez okna (`blender -b -P skrypt.py`) jest z repozytorium Ubuntu (`apt-get install blender`), nie z npm.
