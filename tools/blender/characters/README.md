# Generator postaci: sześcian widoków (ADR-0132)

Narzędzie offline do postaci i NPC z sześciu widoków; prowadzi je umiejętność `.claude/skills/generator-postaci/SKILL.md`. Gra niczego stąd nie importuje. Etap E1: sześcian widoków, referencje, maski i porównanie. Etap E2: części ciała, szablony proporcji, presety stylów, przypisanie błędu do części i pętla dopasowania. Rig, fizyka i kolor przychodzą w E4–E6, szczegóły włosów, dłoni, ubrania i butów w K1–K7.

## Pliki
- `views.py`: wejście (zwykły `python3 -I`), uruchamia `cube.py` w Blenderze bez okna (`blender -b --factory-startup`, przez `setarch -R` jak wypiek aut).
- `cube.py`: scena sześcianu, kamery, referencje, maski modelu, raport, arkusz i `scene.blend`.
- `metrics.py`: IoU, odległość konturów w mm, ramka sylwetki, arkusz nakładek (sam numpy, bez Blendera).
- `svgviews.py`: rozcina `views.svg` na sześć widoków. `pngio.py`: zapis PNG bez znaczników czasu.
- `calibrate.py`: tabela kalibracji na plikach obsady (ADR-0132, „Z budowy E1 i E2”).
- `parts.json` (E2): lista części: id, kość `J_Bip_*` / `J_Adj_*` / `J_Sec_*` (`{S}` to L albo P pary), rola palety, rodzaj (`loft` z profilu szablonu, `eye`, `ear`, `nose`, `fang` na głowie, `shell` warstwa na częściach, `flare` warstwa zwisająca, `box`), grupa proporcji, styl (`common` albo preset), parametry w mm i stopniach.
- `templates/vroid-m.json`, `templates/vroid-f.json`: stawy i profile części zmierzone z `ganger.vrm` i `base-female.vrm` (`template.py` uruchamia `measure.py` w Blenderze; `sections.py`: przekroje trójkątów kości w poprzek osi części, promień z najdalszego trafienia promienia ze środka przekroju, a promień bez trafienia kończy się na cięciwie między trafieniami sąsiadów). Para L/P uśredniona, więc szablon jest symetryczny.
- `styles/cyberpunk.json`, `styles/wampiry.json`: proporcje grup (`length`, `girth`, najwyżej ±15 %), części stylu, warianty wybierane przez `hashf(ziarno, część)` (FNV-1a), paleta ról.
- `chars/<id>/character.json`: karta postaci: szablon, skala (Mori 1,06 jak w manifeście), styl domyślny, ziarno, poprawki części z dopasowania (`grow_mm`, `shift_mm`, `role`), `enable` dla części opcjonalnych (`skirt`).
- `body.py`, `dress.py`, `geometry.py`: karta, styl i szablon w listy wierzchołków i ścian (sam numpy, bez Blendera; prymitywy Blendera mają zmienną kolejność ścian). `partsobj.py`: obiekty Blendera, jeden na część, nazwany kością (`kość.część` dla kolejnej części tej samej kości), właściwości `part`, `bone`, `role`, `style`, materiał roli w jednym szarym.
- `build.py` (Blender przez `build_parts.py`): `parts.glb` i `build.json` karty w stylu. `fit.py`: pętla dopasowania (spadek po `grow_mm` części, stały krok i kolejność `parts.json`). `attrib.py`: przypisanie błędu do części i grup.
- `test/`: bryła testowa `figure.py` (jawne listy wierzchołków i ścian), `rect.svg`, testy miar `test_metrics.py`. Testy z Blenderem woła `tools/blender/test/characters.test.ts` (CI nie ma Blendera ani numpy, więc tam są pomijane).

## Sześcian
Osie Blendera: z w górę, przód postaci w stronę −y, jej lewa strona (kości `_L_`) w stronę +x, stopy na z = 0. Plik VRM po imporcie glTF patrzy w +y; narzędzie obraca go o 180° (`turned` w raporcie). Bok sześcianu S = 2,0 m, środek na z = 0,95 m. Każda ściana jest ramką kamery ortograficznej, więc przy 1024 px piksel ma 1,953 mm, a podłoga leży w wierszu 1950 mm od góry widoku bocznego. Góra obrazu: głowa w widokach bocznych, tył postaci w widoku `top`, przód w widoku `bottom`. Widok `left` patrzy z lewej strony postaci.

## Wejście
- `--ref`: `views.svg` (sześć grup `<g id="front|back|left|right|top|bottom">`, każda w kwadracie 2000 × 2000 jednostek, 1 jednostka = 1 mm ramki; grupa może mieć tylko `translate` do ułożenia arkusza; kształty rysuje wypełnienie, późniejszy leży wyżej), katalog z `front.png` … `bottom.png` (RGBA, RES × RES) albo model (`.vrm`, `.glb`, `.py` z funkcją `build()`), którego sylwetki są referencją.
- `--model`: `.vrm`, `.glb`, `.py` z `build()` albo karta postaci `.json` (części w stylu `--style cyberpunk|wampiry`, bez niego goły szablon). `--scale` i `--ref-scale`: skala wokół stóp (pole `scale` manifestu). `--shift x,y,z`: przesunięcie w metrach w osiach wyżej.
- `--res` (domyślnie 1024), `--threads` (2), `--no-blend`.

## Wyjście (`--out`)
`report.json` (na widok: `iou_pct`, `contour_mm` symetryczna średnia, oba kierunki, `contour_max_mm`, piksele referencji, modelu, brakujące i nadmiarowe, ramki sylwetek w mm; `pass` przy IoU ≥ 90 % i konturze ≤ 10 mm w każdym widoku), `views.png` (przód, tył, lewy / prawy, góra, dół; referencja szara, kontur modelu ciemny, brak czerwony, nadmiar niebieski), `ref/<widok>.png`, `model/<widok>.png`, `scene.blend` (sześcian z obrazami na wewnętrznych ścianach, z odrzucaniem tylnych ścian, płaszczyzny niewidoczne dla kamer renderu) i `times.json`. Dla karty postaci raport ma też `groups` (na widok: `ciało`, `włosy`, `dłonie`, `ubranie`, `buty`: IoU, brakujące i nadmiarowe piksele i mm w obszarze grupy; wejście etapów K1–K7), `parts` (to samo na część, np. `upper_arm_L`), `hints` (największe błędy zdaniem: „lower_leg_L: za wąska w widoku left, ok. 2,2 mm”) i `unassigned_px`. Obszar części: piksele modelu z kolorem części (render z kolorem indeksu części), a piksele referencji bez modelu do najbliższej części (rozrost etykiet po 4 sąsiadach). Kod wyjścia 0, gdy wszystkie widoki przechodzą, 1 gdy nie, 2 przy błędzie.

Dwa przebiegi dają te same bajty wszystkiego poza `scene.blend` i `times.json` (sprawdzone też przy 2 i 4 wątkach oraz w innym katalogu wyjścia). Maski: Cycles na CPU, 1 próbka, filtr pudełkowy 0,01 piksela, jeden materiał na wszystkim (przezroczyste karty włosów i rzęsy liczą się jak pełne).

Przykład (kalibracja, ok. 6 s na przebieg 1024 px): `python3 -I tools/blender/characters/views.py --ref packages/app/public/models/ganger.vrm --ref-scale 1.06 --model packages/app/public/models/kaito.vrm --scale 1.03 --out /tmp/kaito`.

## Części (E2)
Budowa: `python3 -I tools/blender/characters/build.py --card tools/blender/characters/chars/mori/character.json --style cyberpunk --out /tmp/mori` (ok. 2 s; `--style none` to goły szablon). Porównanie Moriego z części z obecnym Morim: `python3 -I tools/blender/characters/views.py --ref packages/app/public/models/ganger.vrm --ref-scale 1.06 --model tools/blender/characters/chars/mori/character.json --out /tmp/mori-views` (ok. 9 s). Pętla: `python3 -I tools/blender/characters/fit.py --card … --ref … --ref-scale 1.06 --out DIR` zapisuje poprawioną kartę w `DIR/character.json`. Nowy szablon po zmianie `parts.json` (część `loft`) albo modelu: `python3 -I tools/blender/characters/template.py`.
