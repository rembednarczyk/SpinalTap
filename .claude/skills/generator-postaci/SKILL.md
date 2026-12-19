---
name: generator-postaci
description: Generator postaci i NPC Seki Senshi z sześciu widoków w Blenderze (ADR-0132). Szkic etapu E1, kroki 2 i 4, sześć widoków referencji w SVG i porównanie sylwetek modelu z nimi (IoU w procentach i kontur w milimetrach na widok). Używaj przy projektowaniu widoków postaci i przy sprawdzaniu, jak model pokrywa referencję.
---

# Generator postaci (szkic E1)

Pełny przebieg ma dziesięć kroków (ADR-0132, Decyzja pkt 1: inspiracje i karta, widoki, części, porównanie, poprawki, rig, fizyka, kolor, eksport, raport). Ta wersja opisuje tylko kroki 2 i 4, które daje etap E1. Narzędzie i konwencje: `tools/blender/characters/README.md`. Styl: `cyberpunk` albo `wampiry`, przełącznik działa tylko w generatorze (odpowiedź 8 ADR-u).

## Krok 2: sześć widoków referencji w SVG
1. Plik `tools/blender/characters/chars/<id>/<styl>/views.svg`: sześć grup `<g id="front|back|left|right|top|bottom">`, każda w kwadracie 2000 × 2000 jednostek (1 jednostka = 1 mm ściany sześcianu 2,0 m). Grupę wolno przesunąć tylko `translate`, żeby ułożyć arkusz.
2. Ramka: podłoga w wierszu 1950 (stopy), oś postaci w kolumnie 1000 w widokach przód i tył (piksel 1024 px to 1,953 mm). Góra obrazu: głowa w widokach bocznych, tył postaci w `top`, przód w `bottom`. Widok `left` patrzy z lewej strony postaci. Poza T: ramiona poziomo, łokcie i kolana proste.
3. Kształty wypełnione kolorem, z `id` roli (`skin`, `hair`, `top`, `bottom`, `shoes`, `accessory`, `eye`, `brow`); kontury (stroke) nie liczą się. Późniejszy kształt leży nad wcześniejszym.
4. **Warunek wyjścia:** `views.py --ref views.svg --model <dowolny model> --out <katalog> --no-blend` kończy się kodem 0 albo 1 (nie 2), a `ref/<widok>.png` w katalogu wyjścia pokazują sześć widoków w ramce: `ref_box_mm` w `report.json` ma dół sylwetki przy 1950 mm w widokach bocznych (1949,2 mm przy 1024 px: maska bierze piksele po środkach, a podłoga wypada w wierszu 998,4).

## Krok 4: porównanie widoków
1. `python3 -I tools/blender/characters/views.py --ref <views.svg | katalog PNG | model> --model <model .vrm/.glb/.py> --out <scratchpad>/<zadanie>-views [--scale S]`. Jeden przebieg 1024 px trwa ok. 6 s i jeden proces Blendera na 2 wątkach.
2. Czytaj `report.json`: na widok `iou_pct`, `contour_mm`, `missing_px` (referencja bez modelu) i `extra_px` (model poza referencją), ramki `ref_box_mm` i `model_box_mm`. Oglądaj `views.png`: szara referencja, ciemny kontur modelu, czerwony brak, niebieski nadmiar.
3. Przód i tył, lewy i prawy, góra i dół to te same sylwetki w lustrze (rzut ortograficzny): różnią się kolorem, nie maską. Poprawki prowadź według trzech par.
4. **Warunek wyjścia:** `pass` w raporcie, czyli IoU ≥ 90 % i kontur ≤ 10 mm w każdym z sześciu widoków (kod wyjścia 0). Bez tego wróć do poprawek (krok 5, etap E2).
5. Skala wrażliwości (Mori, kalibracja E1): 1 cm przesunięcia w głąb zbija widoki boczne do 89,4 %, inna postać obsady daje najwyżej 87,6 % w jednym widoku. Tabela: ADR-0132, „Z budowy E1”; przebudowa tabeli: `python3 -I tools/blender/characters/calibrate.py <katalog>`.

Wyniki (raporty, maski, `scene.blend`) trzymaj w scratchpadzie, nie w repo.
