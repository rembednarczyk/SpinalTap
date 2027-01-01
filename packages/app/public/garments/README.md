# Ubrania jako osobne assety (ADR-0086)

Skinned meshe ubrań na kościach `J_Bip_*` postaci VRoid, wycięte z modeli przez
`tools/garments/garment_extract.py` według przepisu w `tools/garments/garments.json` (źródło po sha256,
materiały, ewentualnie prostokąty UV). Silnik zakłada je na model postaci po nazwach kości, dopasowuje do
ciała pliku obsady i nie rysuje zakrytej części jej góry (`packages/engine/src/renderer/garment-assets.ts`).
Surowe pliki VRM nie trafiają do repo; strona, autor, warunki z datą i sha256 są w `tools/assets/sources.json`.

| Plik | Tytuł | Autor | Źródło | Licencja | Zmiany |
|---|---|---|---|---|---|
| `jacket-techwear.glb` | Kimi \|\| Desktop Mate Model | Toriss | [VRoid Hub](https://hub.vroid.com/en/characters/7972506988434619525/models/2687543789787584553) | [warunki autora na VRoid Hub](https://hub.vroid.com/license?allowed_to_use_user=everyone&characterization_allowed_user=everyone&corporate_commercial_use=allow&credit=unnecessary&modification=allow&personal_commercial_use=profit&redistribution=allow&sexual_expression=allow&version=1&violent_expression=allow) (stan z 15.11.2026: modyfikacja, redystrybucja, przemoc i komercja dozwolone, podpis niewymagany; w grze na liście NC, `docs/assety-nc.md`) | sama kurtka (materiały `N00_007_03_Tops_01_CLOTH_01..03`), ucięta na wysokości 0,86 m, 12 cm pod kością bioder (w oryginale sięga kolan; w grze nie ma płaszczy, decyzja użytkownika z 20.11), bez podszewki leżącej do 2 cm pod wierzchem, 3911 trójkątów (z nią 4833, przed ucięciem 5140), ciemna łata na rękawach zamalowana, wycięcie tekstury na rozcięcie płaszcza z tyłu zamalowane (po ucięciu zostawał z niego ząb w brzegu), wagi przeniesione z kości `J_Sec_*` na najbliższe `J_Bip_*`, trzy tekstury 2048 px w jednym atlasie 512 px, bez reszty modelu |

Odtworzenie: `python3 -I tools/garments/garment_extract.py 8653533936556512697.vrm packages/app/public/garments/jacket-techwear.glb --recipe tools/garments/garments.json --id jacket-techwear` (ten sam plik wejściowy daje ten sam GLB, bajt w bajt; ucięcie robi `hem` z przepisu). Plik w repo powstał 20.11 z poprzedniego, długiego: `python3 -I tools/garments/garment_extract.py --hem 0.86 długi.glb packages/app/public/garments/jacket-techwear.glb`, czyli tą samą funkcją, którą ekstraktor stosuje do swojego wyniku. Rozcięcie z tyłu zamknięte 1.01 tak samo: `python3 -I tools/garments/garment_extract.py --vents stary.glb packages/app/public/garments/jacket-techwear.glb --recipe tools/garments/garments.json --id jacket-techwear`.

## Plecak

`backpack.glb` (G-2149) powstaje w całości w repo, z kodu i obrazka malowanego przez kod: `python3 -I tools/blender/garments/plecak/buduj.py` (opis w `tools/blender/garments/README.md`). Bez cudzych plików, zdjęć i znaków towarowych. Cztery ciała po cztery wersje odległości i sześć kolorów w jednym pliku; zakłada go `packages/engine/src/renderer/backpack.ts` w miejsce dodatku `bag`. `ktx2/backpack.glb` to ten sam plik ze skompresowanym obrazkiem i jego mniejszymi kopiami (`pnpm wypiek:ktx2`), brany z `?tekstury=ktx2`.
