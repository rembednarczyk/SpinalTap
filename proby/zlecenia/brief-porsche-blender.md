Pilot: Porsche 930 przez Blendera (polecenie użytkownika 17.12: „Zrób na Porsche, bo ma dużo artefaktów (poszatkowany)”).
Cel: usunąć poszatkowanie zbliżenia `veh-porsche-hi.glb` i wersji `veh-porsche.glb`, wypiec AO, porównać przed/po.
Kontekst: ADR-0058 sekcja „Wdrożenie 4.12 … Porsche 930” (zbliżenie 2956 trójkątów po decymacji, limit 12 tys.); źródło `tools/assets/sources.json` id sketchfab-porsche-911-930-turbo (CC-BY 4.0, pobranie z URL w pliku, sprawdź sha256); dotychczasowy konwerter: grep „porsche” w tools/. Blender 4.0 + numpy na ścieżce; wzorzec skryptów `tools/blender/README.md`.
Zadanie:
1. Diagnoza: skąd poszatkowanie (decymacja, rozcięte normalne, szwy UV, z-fighting); zrzut przed (zbliżenie i ruch uliczny).
2. Skrypt Blendera w tools/blender (deterministyczny): skala/oś jak dziś, czysta decymacja z zachowaniem krawędzi i normalnych (albo retopo planarne), LOD-y, wypieczone AO (kolor wierzchołków albo tekstura w obecnym budżecie skóry 2048), eksport tych samych plików.
3. Zrzuty po, w tych samych ujęciach; liczby: trójkąty, rozmiar plików, klatki (renderer-stats) przed/po.
Zasady: tylko nowe commity, bez amend/reset; commit po każdym kroku (restart kontenera co ~30 min); stopka Co-Authored-By/Claude-Session; pnpm exec; ciężkie przez /home/user/bin/seki-heavy; nie pushujesz; zmiana wyglądu NPR: migawka e2e/npr-perf.spec.ts obejrzana; changelog.d; nie kończ, dopóki pnpm gates nie da wyniku; jedno czekanie ≤270 s. Raport ≤2500 znaków + ścieżki zrzutów przed/po.
