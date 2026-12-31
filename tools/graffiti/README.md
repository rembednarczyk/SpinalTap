# Wzornik graffiti Lublina 2077 (ADR-0143 P3i)

`python3 tools/graffiti/graffiti.py` rysuje 36 własnych wzorów z ziarna i zapisuje `packages/app/public/textures/graffiti.webp` (telefon: `graffiti-low.webp`, połowa boku) oraz tabele `GRAFFITI_TABLE` w `packages/core/src/world/decals.ts` i `packages/engine/src/renderer/mapcity/graffiti-atlas.generated.ts`. Opcje: `--help`.

- `farba.py`: płótno, maski, szum, mgiełka, zacieki, pory tynku. `bryla.py`: kolejność dużego napisu. `kosci.py`, `litery.py`: litery i kana rysowane ręcznie, bez krojów pisma. `wzorki.py`: wypełnienia.
- `duze.py`, `wrzuty.py`, `tagi.py`, `szablony.py`, `murale.py`: wzory. `ksztalty.py`: rysunki.
- Numer wzoru w kaflach mapy to jego kolejność w `SPIS`: nowy wzór tylko na koniec.

Wszystko jest narysowane w tym katalogu od zera (praca własna projektu), bez cudzych prac, zdjęć i fontów.

Napisy stoją też przy miejscach pamięci i kultu (Podzamcze, teren getta), więc żaden nie mówi, że czegoś albo kogoś nie ma, nie było albo ma zniknąć, także w żarcie (wzór z „TU NIC NIE BYŁO” kurator zatrzymał w PR #2246).
