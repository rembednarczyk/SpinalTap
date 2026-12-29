---
name: generator-postaci
description: Generator postaci i NPC Seki Senshi z sześciu widoków w Blenderze (ADR-0132). Etapy E1, E2, E2b, E3, E3b, E3c i E3e, kroki 1–5, karta postaci z cytatami i dziennikiem prób, sześć widoków referencji w SVG, postać z części ciała (szablon VRoid, presety cyberpunk i wampiry), porównanie sylwetek (IoU w procentach i kontur w milimetrach na widok) z przypisaniem błędu do części i pętla dopasowania, podgląd w rendererze gry z raportem liczbowym i ślepa ocena. Używaj przy projektowaniu widoków postaci, budowie postaci z części i sprawdzaniu, jak model pokrywa referencję.
---

# Generator postaci (etapy E1, E2, E2b, E3, E3b, E3c i E3e)

Cel, styl, pętla pracy, dalsze etapy i reguła stopu są w ADR-0132; tu jest tylko to, co działa w main: krok 1 (etap E3), kroki 2 i 4 (etap E1) oraz 3 i 5 (etap E2), a na końcu podgląd i raport (E2b). `parts.glb` ma kości w zerze i nie nadaje się do gry. Narzędzie i konwencje: `tools/blender/characters/README.md`. Styl: `cyberpunk` albo `wampiry`, przełącznik działa tylko w generatorze (odpowiedź 8 ADR-u).

## Krok 1: karta postaci (E3)
1. `tools/blender/characters/chars/<id>/karta.json` (wzór: `mori`): rola, zawód, wiek, cytaty z `ink` z plikiem i linią, jedna modyfikacja z powodem i poziomem, przeciwwskazania, ubranie, paleta, liczby głowy. Przy każdej liczbie `zrodlo`: próba, pomiar albo propozycja. Liczba próby inna niż cel stoi osobno pod `proba`. Barwa bazowa sama spełnia regułę tonu, bez liczenia na cień, a wymiary osprzętu (profile, gniazda, dławik) są w karcie, nie w kodzie rysunku.
2. `chars/<id>/dziennik.md`: każdy obieg to wiersz ze zmianą, wynikiem i przyczyną cofnięcia.
3. **Warunek wyjścia:** `python3 -I tools/blender/characters/card.py <karta>` kończy się kodem 0. Gdy zmiana dialogu przesunie cytat, narzędzie podaje nową linię; popraw `linia` w karcie. Gdy zmiana klipów gry obróci głowę dalej, niż sięga kabel, narzędzie podaje klip i klatkę: wydłuż przebieg i `dlugosc_cm`.

## Krok 2: sześć widoków referencji w SVG
0. Dla postaci z kartą: `python3 -I tools/blender/characters/sketch.py --card <karta>` rysuje cały plik z liczb karty i szablonu ciała (`--check` porównuje). Nie poprawiaj go ręcznie: zmień kartę. Punkty niżej to format pliku, także dla rysunku z innego źródła.
1. Plik `tools/blender/characters/chars/<id>/views.svg`: sześć grup `<g id="front|back|left|right|top|bottom">`, każda w kwadracie 2000 × 2000 jednostek (1 jednostka = 1 mm ściany sześcianu 2,0 m). Grupę wolno przesunąć tylko `translate`, żeby ułożyć arkusz.
2. Ramka: podłoga w wierszu 1950 (stopy), oś postaci w kolumnie 1000 w widokach przód i tył (piksel 1024 px to 1,953 mm). Góra obrazu: głowa w widokach bocznych, tył postaci w `top`, przód w `bottom`. Widok `left` patrzy z lewej strony postaci. Poza T: ramiona poziomo, łokcie i kolana proste.
3. Kształty wypełnione kolorem, z `id` zaczynającym się od roli (`skin`, `hair`, `top`, `bottom`, `shoes`, `accessory`, `eye`, `brow`); kontury (stroke) nie liczą się. Późniejszy kształt leży nad wcześniejszym.
4. **Warunek wyjścia:** `views.py --ref views.svg --model <dowolny model> --out <katalog> --no-blend` kończy się kodem 0 albo 1 (nie 2), a `ref/<widok>.png` w katalogu wyjścia pokazują sześć widoków w ramce: `ref_box_mm` w `report.json` ma dół sylwetki przy 1950 mm w widokach bocznych (1949,2 mm przy 1024 px: maska bierze piksele po środkach, a podłoga wypada w wierszu 998,4).

## Krok 3: budowa części
1. Karta postaci `tools/blender/characters/chars/<id>/character.json`: `template` (`vroid-m` albo `vroid-f`), `scale` (wzrost względem szablonu; Mori 1,06 jak w manifeście), `style` (domyślny preset), `seed` (warianty części stylu), `parts` (poprawki z kroku 5), `enable` (części opcjonalne, np. `skirt`).
2. `python3 -I tools/blender/characters/build.py --card <karta> --style cyberpunk|wampiry|none --out <scratchpad>/<zadanie>-parts` (ok. 2 s): `parts.glb` (jeden węzeł na część, nazwa kości, `extras` z `part`, `bone`, `role`, `style`, materiały ról w jednym szarym) i `build.json` (lista części z liczbą trójkątów i objętością, paleta stylu).
3. Lista części jest w `parts.json`; nowa część to wiersz z kością, rolą, rodzajem i grupą proporcji, bez kodu, jeśli rodzaj już istnieje (`loft`, `eye`, `ear`, `nose`, `fang`, `shell`, `flare`, `box`). Nowa część rodzaju `loft` potrzebuje nowego pomiaru szablonów: `python3 -I tools/blender/characters/template.py`.
4. Preset (`styles/<styl>.json`) zmienia proporcje grup (`length`, `girth`) najwyżej o ±15 % (narzędzie odrzuca więcej), dokłada swoje części i warianty, niesie paletę ról. Styl jest tylko w generatorze (odpowiedź 8 ADR-u).
5. Geometria tylko z jawnych list wierzchołków i ścian (`geometry.py`); prymitywów Blendera (`primitive_uv_sphere_add`, `bmesh.ops.create_uvsphere`) nie używaj: kolejność ścian zmienia się między procesami.
6. **Warunek wyjścia:** dwa przebiegi `build.py` dają te same bajty `parts.glb` i `build.json`; każda część ma kość i rolę (test `tools/blender/test/characters.test.ts`).

## Krok 4: porównanie widoków
1. `python3 -I tools/blender/characters/views.py --ref <views.svg | katalog PNG | model> --model <model .vrm/.glb/.py> --out <scratchpad>/<zadanie>-views [--scale S]`. Jeden przebieg 1024 px trwa ok. 6 s i jeden proces Blendera na 2 wątkach.
2. Czytaj `report.json`: na widok `iou_pct`, `contour_mm`, `missing_px` (referencja bez modelu) i `extra_px` (model poza referencją), ramki `ref_box_mm` i `model_box_mm`. Oglądaj `views.png`: szara referencja, ciemny kontur modelu, czerwony brak, niebieski nadmiar.
3. Przód i tył, lewy i prawy, góra i dół to te same sylwetki w lustrze (rzut ortograficzny): różnią się kolorem, nie maską. Poprawki prowadź według trzech par.
4. `pass` w raporcie (kod wyjścia 0) znaczy IoU ≥ 90 % i kontur ≤ 10 mm w każdym widoku. Od 22.12 jest informacją i nie decyduje o przyjęciu: sprawdza proporcje i obrys względem rysunku. Twarzy, wklęsłości, normalnych i tekstury nie widzi (w próbie 22.12 każda z 10 wsadzonych wad miała IoU co najmniej 98,79 %, więc przeszłaby próg 90 %; konturu nie mierzono). **Warunek wyjścia:** raport przeczytany, każdy widok poniżej progu wyjaśniony, a `views.png` i render modelu z bliska obejrzane; wada widoczna okiem wraca do kroku 5 także przy 100 %.
5. Skala wrażliwości (Mori, kalibracja E1): 1 cm przesunięcia w głąb zbija widoki boczne do 89,4 %, inna postać obsady daje najwyżej 87,6 % w jednym widoku. Skrót: ADR-0132, „Z budowy E1 i E2”; cała tabela: `python3 -I tools/blender/characters/calibrate.py <katalog>`.

6. Model z karty postaci (`--model <karta>.json`, `--style` jak w kroku 3): raport ma też `groups` (`ciało`, `włosy`, `dłonie`, `ubranie`, `buty`), `parts` (każda część, np. `upper_arm_L`) i `hints` (największe błędy zdaniem). Wynik grupy to IoU w jej obszarze (piksele modelu z kolorem części grupy i piksele referencji najbliższe tym częściom).

## Krok 5: poprawki według raportu
1. Ręcznie: z `hints` i `parts` raportu popraw kartę (`parts.<część>.grow_mm` dodaje milimetry do promieni części, `shift_mm` przesuwa część, `[x, y, z]` w osiach sześcianu) i wróć do kroku 4. „Za szeroka” to nadmiar (zmniejsz `grow_mm`), „za wąska” to brak.
2. Samoczynnie: `python3 -I tools/blender/characters/fit.py --card <karta> --ref <referencja> [--ref-scale S] [--style S] --out <scratchpad>/<zadanie>-fit` (spadek po `grow_mm` części `loft`, stały krok 0,5 mm i kolejność `parts.json`, wynik: suma IoU widoków przód, lewy i góra; 512 px, ok. 4 s na próbę). Poprawiona karta w `DIR/character.json`, każda próba w `DIR/fit.json`.
3. **Warunek wyjścia:** jak w kroku 4, z tabelą IoU i konturu na widok i część. Kiedy przerwać poprawki i czym zastąpić element: ADR-0132, „Reguła stopu”.

## Głowa z karty (E3b)
1. `python3 -I tools/blender/characters/head.py --out <scratchpad>/<zadanie>/mori.vrm [--hair A|B|C]` (ok. 20 s, bez Blendera): głowa z `karta.json` na ciele `postac.cialo`, obok raport `.json` z trójkątami, materiałami, MiB pliku i pamięcią tekstur. Kształt i barwy zmieniaj w karcie, a nie w pliku wynikowym.
2. Oglądaj w ubraniu z obsady: `pnpm podglad:postac` z arkuszami `glowa,miny,szybki,rozmowa`, a raport porównaj z dzisiejszą postacią (`--dzis <klucz>`).
3. **Warunek wyjścia:** `test_head.py` (ok. 3,5 min) i `test_collar.py` (ok. 35 s) z `tools/blender/characters/test/`, uruchomione przez `python3 -I`, kończą się kodem 0 (CI ich nie uruchamia), raport nie ma wady przenikania, której nie ma dzisiejszy plik, a linia włosów, szew szyi, okulary i kabel są obejrzane z ośmiu stron.
4. Włączenie w grze to osobna decyzja użytkownika. Pola `skin`, `hair` i `tie` w `dress` muszą mieć wtedy wartość `null`, bo puste biorą kolor z wariantu.

## Ciało z karty (E3c)
1. Dopisz do `chars/<id>/karta.json` sekcję `cialo` (szablon, preset jako start, tylko te wymiary, które mają być inne, `zrodlo`). `python3 -I tools/blender/characters/karta.py` sprawdza zakresy, wiek (poniżej 18 lat bez sekcji `cialo`) i podobne ciała.
2. `python3 -I tools/blender/characters/bodybuild.py --card <karta> --out <scratchpad>/<zadanie>/<id>.vrm`, potem arkusz `bodysheet.py` obok innych ciał. Kształt zmieniaj w karcie, a nie w pliku.
3. **Warunek wyjścia:** `test_body_file.py`, `test_body_ends.py`, `test_body_poses.py` i `test_body_head.py` kończą się kodem 0 (CI ich nie uruchamia), a arkusz jest obejrzany. Opis pola, źródła i testów: README katalogu, „Ciało z karty”.

## Ubrania z elementów i materiałów (E3e, E3f)
Grubość, ciężar, zgięcie, tarcie, luz i brzegi tkaniny stoją tylko w `tools/blender/garments/materials/<klucz>.json`; ubranie wskazuje materiał polem `tkanina`. Jak płachta wisiałaby naprawdę, mierzy `wzor.py` w Blenderze (sama miara, nic z niej nie trafia do pliku).

Biblioteka i budowa: `tools/blender/garments/README.md`. Kolejność: karta elementu albo ubrania, `gcard.py`, `garmentbuild.py` (z `--bez-wyciec` do porównania), `garmentcheck.py` w pozach silnika, `garmentsheet.py` i obejrzenie arkusza na wszystkich ciałach. Miary nie widzą rozerwanej tkaniny, więc każde ciało obejrzyj. Fartuch oglądaj w klęku (`kucanie`) i w biegu w klatkach 6 i 14: tam uniesione udo najłatwiej przebija płachtę. Zapas wycięcia większy niż trzeba (np. `CUFF` 0,20 zamiast 0,14) wypuszcza skórę ramienia przez rękaw w kucaniu, więc po jego zmianie obejrzyj też siad i kucanie w rendererze gry.

Płaszcz (`--ubrania koszula,spodnie,plaszcz`) jest próbny i zamknięty decyzją użytkownika z 27.12: nie wkładaj go do manifestu ani obsady przed gotową postacią (E8b). Oglądaj go na filmie (`tools/character-preview/src/film.ts`), także od tyłu i ze skosa, bo tam wychodzą rozcięcie i światło brzegowe. Co zostaje świadomie, wylicza ADR-0132, „Płaszcz próbny”.

## Cała postać (E4)
1. `head.py --card … --hair A --out glowa.vrm`, potem `garmentbuild.py --ubrania koszula,buty,spodnie,fartuch --baza glowa.vrm --cale --out postac.vrm` (razem ok. 30 s). Kroki i moduły: `tools/blender/garments/README.md`, „Cała postać”.
2. Obejrzyj w podglądzie szyję od przodu i od tyłu, dłoń z boku i z telefonem, buty od spodu i w siadzie. Porównuj z dzisiejszym plikiem (`--dzis`).
3. `python3 -I tools/blender/garments/test/test_whole.py` (ok. 3 min) i `test_built.py` obok. Gdy zmienił się kształt, `--zapisz` odnawia plik testu silnika (cały Mori z obrazkiem, 1,45 MiB), potem `pnpm exec vitest run packages/engine/test/whole-figure.test.ts packages/engine/test/whole-figure-look.test.ts`.

## Podgląd w stylu gry i raport liczbowy (E2b)
1. `pnpm podglad:postac <plik.vrm|klucz obsady> --out <scratchpad>/<zadanie>-podglad` (ok. 10–20 s): sześć ujęć w prawdziwym rendererze gry i `raport.json`. Pozostałe arkusze: `--arkusze obrot,pozy,miny,rozmowa,odleglosci,szereg`, dziś i nowy obok siebie `--dzis mori`, do ośmiu ciał w jednej skali `--ciala a.vrm,b.vrm`. Opis: `tools/character-preview/README.md`.
2. Raport: wzrost i obwody w cm (z ubraniem i sama skóra), przenikanie części w pozach, normalne, stopy. Pliki z gry mają dziś wady (dłoń w udzie w chodzie, rękaw w pasze), więc nowy plik porównuj z dzisiejszym (`--dzis`), a nie z zerem.
3. `parts.glb` z kroku 3 jest odrzucany z ostrzeżeniem (kod 3): ma kości w jednym punkcie.
4. Ślepa ocena: arkusze obu wersji z `--bez-podpisow`, potem `pnpm ocena:slepa zestaw` i `wynik`. Klucza nie dawaj sędziom.
5. **Warunek wyjścia:** arkusze obejrzane, każda wada z raportu, której dzisiejszy plik nie ma, wyjaśniona albo poprawiona.

## Elementy modelu
W E2 (`build.py`, `parts.glb`) włosy, dłonie, ubranie, buty i twarz są prostymi bryłami zastępczymi; dłonie, szyja i buty prawdziwej postaci są w rozdziale „Cała postać (E4)”. Element dostanie tu rozdział, gdy jego etap z ADR-0132 („Etapy”) wejdzie do main.

Wyniki (raporty, maski, `scene.blend`, `parts.glb`) trzymaj w scratchpadzie, nie w repo.
