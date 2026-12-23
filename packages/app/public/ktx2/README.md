# Dekoder tekstur KTX2

Pliki do lżejszych tekstur postaci (ustawienie „Tekstury postaci” albo `?tekstury=ktx2`, ADR-0076). Przy zwykłych teksturach gra ich nie pobiera. Babylon domyślnie bierze je z cdn.babylonjs.com, gra podaje mu ten katalog.

- `decoder.js`: `@babylonjs/ktx2decoder` 9.32.0 złożony w jeden skrypt z globalną `KTX2DECODER`.
- `uastc_astc.wasm`, `uastc_bc7.wasm`: transkodery Khronos Universal Texture Transcoders z tej samej paczki.
- `zstddec.wasm`: dekoder Zstandard z tej samej paczki.

Źródło: npm `@babylonjs/ktx2decoder` (https://github.com/BabylonJS/Babylon.js). Licencje: Babylon.js i transkodery Apache-2.0 (tekst z paczki w `license.md`), Zstandard BSD-3-Clause.

Odtworzenie po zmianie wersji Babylona: `pnpm wypiek:ktx2 --dekoder`. Test `tools/mesh-tools/test/ktx2.test.ts` pilnuje zgodności z przypiętą paczką.
