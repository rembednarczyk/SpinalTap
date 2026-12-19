# Miasto: budynki, auta i rekwizyty ulicy (ADR-0022)

`city-kit.glb` to jeden plik z modelami z darmowych paczek **CC0**, przemalowanymi na nocne
Shinsekai (ciemny beton, teal, magenta, świecące okna i neony). Licencja CC0: wolno używać,
zmieniać i rozpowszechniać, także komercyjnie, bez atrybucji (autorom i tak dziękujemy).

| Klucze w pliku | Źródło | Autor | Licencja |
|---|---|---|---|
| `kc-a` … `kc-m`, `kc-sa` … `kc-se` (kamienice, sklepy, wieżowce) | [City Kit Commercial 2.1](https://kenney.nl/assets/city-kit-commercial), `building-a…m`, `building-skyscraper-a…e` | Kenney | CC0 |
| `car-van`, `car-delivery`, `car-sedan`, `car-taxi`, `car-hatchback`, `car-wreck` | [Car Kit 3.1](https://kenney.nl/assets/car-kit), `van`, `delivery`, `sedan`, `taxi`, `hatchback-sports` | Kenney | CC0 |
| `dumpster` | [City Kit Roads](https://kenney.nl/assets/city-kit-roads), `dumpster` | Kenney | CC0 |
| `nt-bar`, `nt-store`, `nt-pharmacy`, `nt-bank` (witryny z neonami) | [Neon Town](https://opengameart.org/content/neon-town), `bar`, `store`, `pharmacy`, `bank` | leonkin | CC0 |

Zmiany względem oryginałów (narzędzie `tools/city_kit.py`):
- kolory z palety Kenneya (`colormap.png`) i z materiałów Neon Town są przypisane do ról
  (ściana, gzyms, okno, markiza, neon…) i przemalowane na wspólną paletę próbek; okna świecą albo
  nie, losowo per szyba (stałe ziarno), ściany i lakier aut barwi renderer per budynek;
- modele obrócone frontem do +Z, wyśrodkowane, w metrach (Kenney ×8: piętro 3,2 m);
- jedna siatka na model, wierzchołki sklejone, normalne i UV skwantowane (`KHR_mesh_quantization`).

Napisy na szyldach (BAR, RAMEN, KARAOKE…) rysuje gra; to zmyślone lokale, bez prawdziwych marek.
Z Neon Town nie bierzemy billboardu (napis „OpenGameArt”).

Odtworzenie pliku (paczki rozpakowane, każda do osobnego katalogu):

```
python3 -I tools/city_kit.py \
  --commercial kenney_city-kit-commercial_2.1/Models/GLB\ format \
  --cars kenney_car-kit/Models/GLB\ format \
  --roads kenney_city-kit-roads/Models/GLB\ format \
  --neontown NeonTown/GLTF --out packages/app/public/city
```

Pobranie: `https://kenney.nl/media/pages/assets/city-kit-commercial/a742d900eb-1753115042/kenney_city-kit-commercial_2.1.zip`,
`https://kenney.nl/media/pages/assets/car-kit/1a312ec241-1775131960/kenney_car-kit.zip`,
`https://kenney.nl/media/pages/assets/city-kit-roads/74288c9459-1791628607/kenney_city-kit-roads.zip`,
`https://opengameart.org/sites/default/files/NeonTown.zip` (szczegóły: `docs/assets-research.md`).

## Rekwizyty fasad: `city-props.glb` (ADR-0058)

Klimatyzatory, anteny i czasza, rury i markizy z paczek **CC0**, na tej samej palecie co
`city-kit.glb`. Renderer piecze je do istniejących siatek komórek (kit 64 m i komórki mapy), bez
nowych wywołań rysowania. Paczki z URL-ami i sha256: `tools/assets/sources.json`.

| Klucze w pliku | Źródło (pobranie) | Autor | Licencja (cytat z paczki) |
|---|---|---|---|
| `pr-ac-box`, `pr-ac-side`, `pr-ac-stack`, `pr-antenna`, `pr-dish`, `pr-pipe`, `pr-pipe-corner` | [Cyberpunk Game Kit](https://drive.google.com/drive/folders/1GyKLypoBxrpLN6GERF9U610Wiub48v9y), `Platforms/AC`, `AC_Side`, `AC_Stacked`, `Antenna_1`, `Antenna_2`, `Pipe_1`, `Pipe_Corner` (`.gltf`, pliki z `drive.usercontent.google.com`, id w `sources.json`) | Quaternius | CC0: „License: CC0 1.0 Universal (CC0 1.0) Public Domain Dedication” |
| `pr-ac-lite-a`, `pr-ac-lite-b` (tania wersja na telefon), `pr-awning-flat-*`, `pr-awning-flat-c-*` | [Modular Buildings 2.1](https://opengameart.org/content/modular-buildings), `detail-ac-a`, `detail-ac-b`, `roof-flat-awning-a`, `roof-flat-awning-c`; `https://opengameart.org/sites/default/files/kenney_modular-buildings.zip` | Kenney | CC0: „License: (Creative Commons Zero, CC0) … You can use this content for personal, educational, and commercial purposes.” |
| `pr-awning-wide-*`, `pr-awning-small-*` | [Retro Urban Kit 2.0](https://opengameart.org/content/retro-urban-kit), `detail-awning-wide`, `detail-awning-small`; `https://opengameart.org/sites/default/files/kenney_retro-urban-kit.zip` | Kenney | CC0: „License: (Creative Commons Zero, CC0) http://creativecommons.org/publicdomain/zero/1.0/” |

Zmiany względem oryginałów (`tools/city_props.py`): kolor każdego trójkąta to uśredniony kolor
tekseli pod nim (Kenney) albo płaski materiał (Quaternius), przypisany do roli palety; emisja
przechodzi w neon. Markizy dostają płótno `fabric-teal`, `fabric-magenta` albo `fabric-amber`
(osobny model na kolor). Front na +Z, metry, wyśrodkowane, `extras.size` i `extras.styles`
(rodzaj miejsca: `ac-wall`, `dish`, `awning`…), do 1,5 tys. trójkątów na model.

Odtworzenie pliku:

```
NODE_USE_ENV_PROXY=1 node tools/assets/fetch.mjs /tmp/city-assets
python3 -I -B tools/city_kit.py --props /tmp/city-assets \
  --quaternius /tmp/city-assets/quaternius-cyberpunk-kit --ccby /tmp/city-assets \
  --out packages/app/public/city
```

## Rekwizyty ulic na licencji CC-BY 4.0 (ADR-0063)

Dwa modele w `city-props.glb` są na licencji **CC-BY 4.0**: wolno je używać, zmieniać i
rozpowszechniać, także komercyjnie, pod warunkiem podania autora, źródła i licencji oraz zaznaczenia
zmian. Ten sam podpis jest na ekranie „Autorzy” w menu gry (`packages/ui/src/credits/credits.ts`);
węzeł modelu w pliku ma `extras.credit` z identyfikatorem źródła z `tools/assets/sources.json`.

| Klucz w pliku | Tytuł | Autor | Źródło | Licencja | Zmiany |
|---|---|---|---|---|---|
| `pr-pole` (słupy z kablami nad bocznymi ulicami Podzamcza i Nabrzeża) | Electric pole | [Eh (Just_Eh)](https://sketchfab.com/Just_Eh) | [Sketchfab](https://sketchfab.com/3d-models/electric-pole-a41cc931ffd84947b8f7b566acc33384) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | jeden z czterech słupów z pliku, uproszczony z 3,7 do 1,4 tys. trójkątów, kolory sprowadzone do palety, skala 3,4 (8,6 m) |
| `pr-robodog` (robopies przy straganach i bramach) | Robotic Animal | [igor.tesV](https://sketchfab.com/igor.tesV) | [Sketchfab](https://sketchfab.com/3d-models/robotic-animal-d36aed18ec8f4638901e6e5c7ab4e7f6) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | uproszczony z 9,6 do 1,4 tys. trójkątów, kolory z tekstur sprowadzone do palety, bez tekstur, skala 0,025 (0,5 m) |

Zmiany względem oryginałów (`tools/city_ccby.py`): kolor trójkąta z płaskiego materiału (słup) albo
uśredniony z tekstury (robopies), przypisany do roli palety; emisja przechodzi w neon albo lampę.
Siatka uproszczona przez grupowanie wierzchołków w siatce sześcianów (najdrobniejsza siatka, która
mieści model w 1,4 tys. trójkątów), normalne płaskie. Front na +Z, metry, `extras.size`,
`extras.styles` (`pole`, `robodog`), `extras.lights` (lampa słupa, pod halo).

Renderer stawia słup zamiast latarni drogowej przy bocznej ulicy (OSM `residential`, `service`…)
Podzamcza i Nabrzeża, w miejscu jej bryły, i rozpina kable do najbliższego słupa; robopies leży bokiem
przy ladzie co trzeciego straganu Podzamcza i przy fasadzie obok bram (Krakowska, Grodzka, część
przejść bramnych). Bez nowych brył w symulacji i bez nowych wywołań rysowania.

## Megawieże panoramy na licencji CC-BY 4.0 (ADR-0063, etap 2)

Cztery megawieże w `city-props.glb` (`mc-tower-a` … `mc-tower-d`, `extras.styles` `megatower`) są
z modelu na licencji **CC-BY 4.0**, z tym samym podpisem na ekranie „Autorzy” i `extras.credit` w węźle.

| Klucz w pliku | Tytuł | Autor | Źródło | Licencja | Zmiany |
|---|---|---|---|---|---|
| `mc-tower-a` … `mc-tower-d` (megawieże panoramy za Czechowem, al. Kraśnicką, Zalewem i Tatarami) | Sci-Fi Megacity Cluster – Free  Asset Pac | [TRYFIELD](https://sketchfab.com/tryfield) | [Sketchfab](https://sketchfab.com/3d-models/sci-fi-megacity-cluster-free-asset-pac-458380c745dc4e05ae5e0f6e7b4c69b2) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | cztery wycinki kwartału (z 503 tys. trójkątów: 12,4, 10,9, 5,5 i 19,9 tys.) przerobione na pole wysokości i uproszczone do 0,9–1,2 tys. trójkątów, kolory sprowadzone do palety, światła okien jako pasy neonu, bez tekstur |

Zmiany względem oryginału (`tools/city_megacity.py`): model to jeden kwartał miasta ok. 200 × 200
jednostek, do 108 wysokości. Każda wieża to kwadratowy wycinek wokół jednego z najwyższych budynków
(z niższymi budynkami u stóp jako podium), bez płaszczyzn gruntu i piwnic. Wycinek staje się polem
wysokości na siatce (najdrobniejsza siatka 1–1,3 jednostki, która mieści wieżę w 1,2 tys.
trójkątów, wysokości co 2 jednostki): dachy scalone w prostokąty, ściany w pasy. Kolor ścian i dachów
z koloru bazowego pod nimi (cegła, `trim`, `trim-light`), a gdzie tekstura emisji świeci w co
najmniej 20% trójkątów komórki, góra jej ścian dostaje pas światła (`win-warm` albo najbliższy neon).
Stoi na y = 0, wyśrodkowana, `extras.size`.

Renderer (`packages/engine/src/renderer/mapcity/skyline-bodies.ts`) daje każdej z dwunastu wież
panoramy (ADR-0051) po kolei jedną z czterech brył, w skali jej wysokości (w poprzek 0,8 tej skali),
frontem do centrum, w tej samej siatce wież co dotąd: bez nowych wywołań rysowania. Na telefonie
(`low`) zostają proceduralne wieże.

Pozostałe trzy modele z paczki CC-BY (`cyberpunk_building`, `futuristic_compact_room`,
`hw_4_cyberpunk_sci-fi_building`) są w `sources.json`, ale jeszcze nie w grze (etapy 3–4 ADR-0063);
dostaną wiersz tutaj, gdy trafią do pliku.

## Meble ulicy na licencji CC-BY 4.0: `street-props.glb` (ADR-0063, druga paczka)

Osiem modeli z drugiej paczki ze Sketchfaba (inwentaryzacja: `docs/plany/assety-paczka-2.md`) na
licencji **CC-BY 4.0**, w osobnym pliku na tej samej palecie, bo `city-props.glb` jest blisko limitu
512 KiB. Gra wczytuje oba pliki po kicie i łączy je w jeden zestaw rekwizytów. Węzeł modelu ma
`extras.credit`, podpis jest na ekranie „Autorzy”.

| Klucz w pliku | Tytuł | Autor | Źródło | Licencja | Zmiany |
|---|---|---|---|---|---|
| `st-vending` (automat z napojami) | Vending Machine | [A9908244](https://sketchfab.com/A9908244) | [Sketchfab](https://sketchfab.com/3d-models/vending-machine-85faa612692e4ec48d6bd9d21484c239) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 434 trójkąty bez upraszczania, kolory sprowadzone do palety, towar za szybą świeci (`win-white`), wpasowany w bryłę automatu (0,98 × 1,9 × 0,74 m) |
| `st-vending-ramen` (automat z ramenem) | Ramen Vending Machine | [JustFaith](https://sketchfab.com/charljustine) | [Sketchfab](https://sketchfab.com/3d-models/ramen-vending-machine-3d3c8affeaa44620b7a04fa4a987ff99) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | bez neonowego szyldu z literami na górze (po uproszczeniu robił się z niego bezkształtny kleks), uproszczony z 53,2 do 1,4 tys. trójkątów, kolory i neony sprowadzone do palety (duże szyby przyciemnione do `shop-teal`), wpasowany w bryłę automatu (0,96 × 1,89 × 0,54 m) |
| `st-ticket-terminal` (biletomat) | Reston B2 Terminal | [Iteration Unlimited](https://sketchfab.com/iterationunlimited) | [Sketchfab](https://sketchfab.com/3d-models/reston-b2-terminal-91b08809f18244628385193e396dd3da) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | żółty z dwóch terminali w pliku (3,3 tys. trójkątów) uproszczony do 0,9 tys., kolory sprowadzone do palety, postawiony na dodanym ciemnym słupku 0,8 m, razem 0,5 × 1,64 × 0,3 m |
| `st-ticket-kiosk` (biletomat) | Scifi Kiosk | [Martin Ibbett](https://sketchfab.com/unyxium) | [Sketchfab](https://sketchfab.com/3d-models/scifi-kiosk-835aac31a9114203b5cb04952f9a273b) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | uproszczony z 2,1 do 0,9 tys. trójkątów, kolory sprowadzone do palety, ekran świeci (`win-teal`), 0,5 × 1,67 × 0,38 m |
| `st-cctv` (kamera na maszcie) | CCTV Camera | [Smoggybeard](https://sketchfab.com/Smoggybeard) | [Sketchfab](https://sketchfab.com/3d-models/cctv-camera-e69d5eb37ffb4f188e4d3c84a5d79cdc) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | uproszczony z 3,2 do 0,7 tys. trójkątów, kolory sprowadzone do palety, długość 0,6 m, zawieszony na dodanym maszcie 4,2 m |
| `st-food-cart` (wózek z jedzeniem przy targach) | Avika Street Food Cart | [AVIKA](https://sketchfab.com/a-v-i-k-a) | [Sketchfab](https://sketchfab.com/3d-models/avika-street-food-cart-d54005c378fa45c3a06090d65a53fb23) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | uproszczony z 36,2 do 0,96 tys. trójkątów (koła osobno, cztery słupki od ziemi do daszku dorysowane), kolory z tekstur sprowadzone do palety, bez tekstur, wpasowany w bryłę wózka (3,82 × 2,6 × 1,47 m) |
| `st-container-rust`, `st-container-dumpster` (kontenery na Giełdzie na Kresowej) | Classic Shipping Container (Free/Gameready) | [Sebastian Webster](https://sketchfab.com/Sebastian.Hamish.Webster) | [Sketchfab](https://sketchfab.com/3d-models/classic-shipping-container-freegameready-772f4be391a245f699c54e6cf157c58d) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | uproszczony z 17,1 do 0,67 tys. trójkątów, blacha w dwóch kolorach palety (`rust`, `dumpster`), bez tekstur, wpasowany w bryłę kontenera (5,96 × 2,53 × 2,42 m) |
| `st-lantern` (lampiony chochin pod daszkiem straganu) | Chinese \ Japanese paper lantern chochin | [DeepDown](https://sketchfab.com/deepdown) | [Sketchfab](https://sketchfab.com/3d-models/chinese-japanese-paper-lantern-chochin-20bcc5d20f2847f88aef3a267275d16c) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | uproszczony z 2,8 tys. do 201 trójkątów, kolory sprowadzone do palety, czerwony papier świeci (`neon-red`), 0,44 m |

Meble deptaka ADR-0058 etap 2 (`tools/city_street_e2.py`) z paczek CC0 w tym samym pliku:

| Klucze w pliku | Źródło (pobranie) | Autor | Licencja (cytat) |
|---|---|---|---|
| `st-atm` (bankomat wolnostojący) | [Low poly ATMs](https://opengameart.org/content/low-poly-atms), `ATM_NORMAL.obj`; `https://opengameart.org/sites/default/files/ATMs.zip` | pixelmannen | CC0: „License(s): CC0” (strona; paczka bez pliku licencji) |
| `st-hydrant` (hydrant nadziemny) | [Zombie Apocalypse Kit](https://quaternius.com/packs/zombieapocalypsekit.html), `Environment/glTF/FireHydrant.gltf` (plik z `drive.usercontent.google.com`, id w `sources.json`) | Quaternius | CC0 (strona paczki i https://quaternius.com/license.html; `License.txt` w folderze paczki ma nagłówek innej paczki) |
| `st-planter` (donica z krzakiem i kwiatami) | [Nature Kit 2.1](https://opengameart.org/content/nature-kit), `pot_large`, `plant_bushDetailed`, `flower_redA`, `flower_purpleB`; `https://opengameart.org/sites/default/files/Nature%20Kit%20%282.1%29.zip` | Kenney | CC0: „License: (Creative Commons Zero, CC0) http://creativecommons.org/publicdomain/zero/1.0/” |
| `st-bike` (rower przy stojaku) | [Public Transport Pack](https://quaternius.com/packs/publictransport.html), `OBJ/Bicycle.obj` (plik z `drive.usercontent.google.com`) | Quaternius | CC0 (strona paczki i https://quaternius.com/license.html) |
| `st-scooter` (skuter przy stojaku) | [bike](https://opengameart.org/content/bike-0), `bike.obj`; `https://opengameart.org/sites/default/files/bike.zip` | lyricsz | CC0: „License(s): CC0” (strona; paczka bez pliku licencji) |

Każdy jest uproszczony do 0,3–0,35 tys. trójkątów (rower 0,76 tys.: rama 0,5 tys. z całą kierownicą, obręcze dorysowane jako dwa pierścienie), bez luźnych drobin, kolory z MTL, materiałów albo tekstur sprowadzone
do palety (ekran bankomatu `win-teal`, fioletowe kwiaty donicy `neon-violet`) i wpasowany w bryłę swojego
rodzaju mebla; rower (0,48 × 0,97 × 1,66 m) i skuter (0,56 × 1,0 × 1,57 m) stoją w poprzek obręczy stojaka,
w jego bryle (1,7 × 1,66 m). Hydrant ma kolor `fabric-magenta`, najbliższy czerwieni w palecie, ale w grze wygląda magentowo; prawdziwa czerwień wymaga nowej próbki palety i przepieczenia plików (zgłoszenie do rejestru glitchy). Na telefonie (`low`) zostają proceduralne wersje (`prop-e2.ts`).

Zmiany względem oryginałów (`tools/city_street.py`, funkcje pomocnicze z `tools/city_ccby.py`): kolor
trójkąta uśredniony z tekstury i przypisany do roli palety, emisja jako neon, siatka uproszczona przez
grupowanie wierzchołków, normalne płaskie, bez tekstur. Każdy model jest wpasowany (osobno w każdej
osi) w pudło bryły swojego rodzaju mebla z symulacji (`packages/sim/src/content/lublin/furniture.ts`).
Front na +Z, `extras.size`, `extras.styles` (rodzaj mebla: `vending-machine`, `ticket-machine`, `cctv`,
`lantern`, `atm`, `hydrant`, `planter`, `food-cart`, `container`, `parked-bike`, `parked-scooter`).

Renderer (`packages/engine/src/renderer/mapcity/street-models.ts`) rysuje automaty z napojami,
biletomaty i kamery na masztach jako te modele (model wybrany z pozycji), w miejscu i obrocie
proceduralnego mebla, a pod daszkiem co trzeciego straganu wiesza dwa lampiony. Wszystko trafia do siatki
bloku mebli, więc nie ma nowych wywołań rysowania ani zmian w symulacji. Na telefonie (`low`) zostają
meble proceduralne. Od ADR-0058 etapu 2 tak samo bankomaty, hydranty, donice, wózki z jedzeniem, kontenery
(kolor z kształtu) oraz rowery i skuter przy stojakach (obręcze zostają proceduralne); bryły i miejsca tych
rodzajów weszły do symulacji w tym samym etapie (`furniture.ts`, `docs/world/lublin-props.todo.json`).

Odtworzenie pliku:

```
NODE_USE_ENV_PROXY=1 node tools/assets/fetch.mjs /tmp/city-assets --only sketchfab-vending-machine,sketchfab-ramen-vending-machine,sketchfab-reston-b2-terminal,sketchfab-scifi-kiosk,sketchfab-cctv-camera,sketchfab-paper-lantern-chochin,sketchfab-avika-street-food-cart,sketchfab-shipping-container,oga-pixelmannen-atms,quaternius-zombie-kit,kenney-nature-kit,quaternius-public-transport,oga-lyricsz-bike
python3 -I -B tools/city_kit.py --street /tmp/city-assets --out packages/app/public/city
```

Pozostałe modele drugiej paczki są w `sources.json` z `"used": []` (kolejne etapy, plan w
`docs/plany/assety-paczka-2.md`); dostaną wiersz tutaj, gdy trafią do pliku.

## Drzwi na fasadach na licencji CC-BY 4.0: `door-props.glb` (ADR-0058 etap 9)

Skrzydła drzwi z czterech modeli E7 drugiej paczki ze Sketchfaba (`docs/plany/assety-paczka-2.md`) na
licencji **CC-BY 4.0** (`tools/city_doors.py`), w czwartym pliku na tej samej palecie. Gra wczytuje go po
kicie razem z pozostałymi i łączy je w jeden zestaw rekwizytów. Węzeł modelu ma `extras.credit`, podpis
jest na ekranie „Autorzy”. Ościeżnicę, nadproże, próg i naświetle nad niższym skrzydłem rysuje renderer
(`prop-door.ts`); skrzydło z pliku rozciąga do otworu każdych drzwi. Bez pliku (telefon, `low`, przed
wczytaniem) skrzydła są proceduralne.

| Klucz w pliku | Tytuł | Autor | Źródło | Licencja | Zmiany |
|---|---|---|---|---|---|
| `dr-steel`, `dr-steel-double` (stalowe drzwi klatek i wejścia główne) | Cyberpunk City Assets Pack 3# Doors and Windows | [carlcapu9](https://sketchfab.com/carlcapu9) | [Sketchfab](https://sketchfab.com/3d-models/cyberpunk-city-assets-pack-3-doors-and-windows-c6cdc4f6715e4d8eae61eeb81fe636c8) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | dwa z 24 elementów zestawu (węzły `Asset_Buildings.002` i `.005`, 330 i 660 trójkątów bez upraszczania), obrócone frontem do +Z, wpasowane w skrzydło 1,04 × 2,2 × 0,08 m i 1,84 × 2,2 × 0,08 m, kolory z tekstury sprowadzone do palety, bez tekstur |
| `dr-shop`, `dr-tall`, `dr-shutter` (drzwi sklepów, drzwi kamienic z oknem, rolety wejść gospodarczych) | Low-Poly PSX Style Garage Doors Pack | [vanillao03](https://sketchfab.com/vanillao03) | [Sketchfab](https://sketchfab.com/3d-models/low-poly-psx-style-garage-doors-pack-6cd3bb88d27e44ac96f080e533d7015a) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | trzy z dziesięciu elementów zestawu (węzły `Garage Door_010` dwa razy i `_001`, 202 i 128 trójkątów), wpasowane w skrzydło 1,84 × 2,2 m, 1,04 × 2,2 m i 2,4 × 2,4 m; szyba drzwi sklepu jako przygaszona witryna (`shop-teal`), w drzwiach kamienicy skrzydło jako drewno (`rust`) i ciepłe okno (`win-warm`); bez tekstur |
| `dr-code` (drzwi pancerne na kod przy bankach) | Cyberpunk Sci-fi Door 3 - Free | [Jesus Fernandez Garcia](https://sketchfab.com/jamyzgenius) | [Sketchfab](https://sketchfab.com/3d-models/cyberpunk-sci-fi-door-3-free-df980eee6f0f42aaa52d70b668001b4d) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 766 trójkątów bez upraszczania, obrócony frontem do +Z, wpasowany w skrzydło 1,04 × 2,2 × 0,08 m (z 0,8 × 4,4 × 3,3 jednostki), kolory z tekstury sprowadzone do palety, pasek neonu `neon-cyan`, bez tekstur |

Fasadowy model okien z zestawu carlcapu9 (okna, balkon) i drzwi ewakuacyjne `fire_escape__exit_doors`
czekają w `sources.json` z `"used": []`.

Odtworzenie pliku:

```
NODE_USE_ENV_PROXY=1 node tools/assets/fetch.mjs /tmp/city-assets --only sketchfab-cyberpunk-doors-and-windows,sketchfab-psx-garage-doors,sketchfab-cyberpunk-scifi-door-3
python3 -I -B tools/city_kit.py --doors /tmp/city-assets --out packages/app/public/city
```

## Drony nad kanionami ulic na licencji CC-BY 4.0: `drone-props.glb` (ADR-0058 etap 7)

Jeden płatowiec z E4 drugiej paczki ze Sketchfaba (`docs/plany/assety-paczka-2.md`) na licencji
**CC-BY 4.0** (`tools/city_drones.py`) w trzech odmianach, w piątym pliku rekwizytów na tej samej palecie.
Gra wczytuje go po kicie razem z pozostałymi. Węzeł modelu ma `extras.credit`, podpis jest na ekranie
„Autorzy”. Daleką wersję (kilka prostopadłościanów) rysuje renderer (`drones/drone-models.ts`); bez pliku
drony są z prostopadłościanów także z bliska. Telefon (`low`) dronów nie rysuje.

| Klucz w pliku | Tytuł | Autor | Źródło | Licencja | Zmiany |
|---|---|---|---|---|---|
| `drone-patrol`, `drone-delivery`, `drone-ad` (dron patrolowy policji lub korporacji, kurier, dron reklamowy) | Cyberpunk Drone Concept Design | [Berk Gedik](https://sketchfab.com/berkgedik) | [Sketchfab](https://sketchfab.com/3d-models/cyberpunk-drone-concept-design-09e7406fc76248a2866209025588dad0) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | uproszczony z 21,2 tys. do ok. 900 trójkątów, przeskalowany do 3,4 m (patrol) i 3,0 m (kurier, reklama) rozpiętości, kolory z tekstury sprowadzone do palety; kadłub w barwach odmiany (srebrny, bursztynowy, czarny); dorysowane prostopadłościany: światła pozycyjne na wirnikach (czerwone i zielone), światło pod kadłubem w kolorze odmiany, belka świateł czerwono-niebieskich (patrol), paczka na wieszaku wpuszczonym w stępkę kadłuba (kurier), ekran z pasami neonu bez napisów na słupkach wpuszczonych w płatowiec (reklama); bez tekstur |

Odtworzenie pliku:

```
NODE_USE_ENV_PROXY=1 node tools/assets/fetch.mjs /tmp/city-assets --only sketchfab-cyberpunk-drone
python3 -I -B tools/city_kit.py --drones /tmp/city-assets --out packages/app/public/city
```

## Pokój kapsułowy na licencji CC-BY 4.0: `room-props.glb` (ADR-0063 etap 3)

Wnętrze kapsułowego mieszkania z paczki użytkownika (ADR-0063) na licencji **CC-BY 4.0**
(`tools/city_room.py`), w szóstym pliku rekwizytów na tej samej palecie. Gra wczytuje go po kicie razem z
pozostałymi. Pokój stoi w parterze kamienicy przy Jezuickiej 14 (`capsule-room.ts` w `sim`); ściany, których
model nie ma (front z drzwiami, ściana wschodnia, tył), sufit i podłogę dokłada renderer z brył symulacji
(`rooms/capsule-geometry.ts`), a bez pliku rysuje meble jako prostopadłościany. Węzeł modelu ma
`extras.credit`, podpis jest na ekranie „Autorzy”.

| Klucz w pliku | Tytuł | Autor | Źródło | Licencja | Zmiany |
|---|---|---|---|---|---|
| `room-capsule` (pokój kapsułowy na wynajem przy Jezuickiej) | Futuristic Compact Room | [igor.tesV](https://sketchfab.com/igor.tesV) | [Sketchfab](https://sketchfab.com/3d-models/futuristic-compact-room-f49b4d0fbd45427bb47484b0a9ccfe75) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | bez okna-kapsuły za ścianą boczną i płyt pod podłogą, uproszczony z 14,1 do 5,9 tys. trójkątów (świecące pasy i ekrany bez upraszczania), skala 0,2 (3,66 × 2,75 × 4,41 m), kolory z tekstur sprowadzone do palety, emisja jako `neon-cyan`, bez tekstur |

Odtworzenie pliku (bajt w bajt):

```
NODE_USE_ENV_PROXY=1 node tools/assets/fetch.mjs /tmp/city-assets --only sketchfab-futuristic-compact-room
python3 -I -B tools/city_kit.py --room /tmp/city-assets --out packages/app/public/city
```

## Alchemia 2077: bez modeli (ADR-0074 etap 1)

Hala igor.tesV i pięć sklepików HW 4 (Just_Eh), wcześniej w `alchemia-props.glb` (ADR-0063 etap 4), zniknęły
z gry razem z plikiem: food hall według planu inwestora (ADR-0074) to własna geometria z pudełek symulacji
(`sim/content/alchemia`, `engine/renderer/alchemia`) na palecie kitu. Fronty HW 4 mają 9 m wysokości i nie
mieszczą się w lokalach pod tarasem (3,8 m w świetle), więc nie wróciły jako ich fronty. Wpisy obu modeli zeszły
z `tools/assets/sources.json` i z ekranu „Autorzy”.

## Targ i budki z jedzeniem: `market-props.glb` (ADR-0058 etap 3)

Osiem modeli złożonych z części paczek **CC0** Kenneya (`tools/city_market.py`), w trzecim pliku na tej
samej palecie, bo `city-props.glb` i `street-props.glb` są blisko limitu 512 KiB. Gra wczytuje go po
kicie razem z dwoma pozostałymi i łączy je w jeden zestaw rekwizytów (ekran ładowania czeka na wszystkie).
Bez `extras.credit`: źródła są CC0.

| Klucze w pliku | Źródło (pobranie) | Autor | Licencja (cytat) |
|---|---|---|---|
| `mk-cartons` (kartony na palecie), `mk-barrels` (beczki), `mk-canvas` (towar pod płótnem na słupkach) i daszek `mk-yatai` | [Survival Kit 2.0](https://opengameart.org/content/survival-kit), `resource-planks`, `box-large`, `box`, `barrel`, `structure-canvas`; `https://opengameart.org/sites/default/files/kenney_survival-kit.zip` | Kenney | CC0: „License: (Creative Commons Zero, CC0) http://creativecommons.org/publicdomain/zero/1.0/ You can use this content for personal, educational, and commercial purposes.” |
| `mk-crates` (skrzynki z owocami) | [Mini Market 1.0](https://opengameart.org/content/mini-market), `display-fruit`; `https://opengameart.org/sites/default/files/kenney_mini-market.zip` | Kenney, Fleur Keijsers, Guus Vermeulen | CC0: jak wyżej (`License.txt` paczki) |
| `mk-counter-ramen`, `mk-counter-produce`, `mk-counter-drinks` (drobiazgi na ladach), jedzenie na ladzie `mk-yatai` | [Food Kit 2.0](https://opengameart.org/content/food-kit), `pot-stew`, `steamer`, `bowl-broth`, `skewer`, `cabbage`, `watermelon`, `pineapple`, `apple`, `tomato`, `carrot`, `soda-can`, `carton`, `soda`, `cup-coffee`; `https://opengameart.org/sites/default/files/kenney_food-kit.zip` | Kenney | CC0: jak wyżej (`License.txt` paczki) |
| lada i stołki `mk-yatai` (budka z jedzeniem) | [Furniture Kit](https://opengameart.org/content/furniture-kit) (Furniture Pack 1.0), `kitchenBar.obj`, `stoolBar.obj`; `https://opengameart.org/sites/default/files/kenney_furniturePack.zip` | Kenney | CC0: „License: (Creative Commons Zero, CC0) http://creativecommons.org/publicdomain/zero/1.0/ This content is free to use in personal, educational and commercial projects.” |

Zmiany względem oryginałów: części złożone w jeden model w metrach, kolor trójkąta uśredniony z mapy
kolorów (MTL dla mebli) i przypisany do roli palety (karton jako `fabric-amber`), siatka uproszczona przez
grupowanie wierzchołków (0,3–1,4 tys. trójkątów na model), bez luźnych drobin, normalne płaskie, bez
tekstur. Zapas targu (`extras.styles`: `market-goods`, w kolejności kształtów) jest wpasowany w bryłę
swojego kształtu z symulacji (`MARKET_GOODS` w `furniture.ts`); budka (`food-stall`) stoi w układzie
`FOOD_STALL`: lada w bryle lady, słupki daszku na słupkach bryły, stołki na stołkach. Noren (cztery pasy
płótna w kolorach `fabric-*`) to dorysowane prostopadłościany. Drobiazgi na ladach (`counter-goods`) renderer
stawia tylko w bliskiej siatce bloku i nigdy na telefonie (`low`); lampiony pod daszkiem budki to
`st-lantern` z `street-props.glb`.

Odtworzenie pliku:

```
NODE_USE_ENV_PROXY=1 node tools/assets/fetch.mjs /tmp/city-assets --only kenney-food-kit,kenney-mini-market,kenney-survival-kit,kenney-furniture-kit
python3 -I -B tools/city_kit.py --market /tmp/city-assets --out packages/app/public/city
```

## Pojazdy: `vehicle-props.glb` (ADR-0058 etap 4)

Wygląd pojazdów ulicy w piątym pliku na tej samej palecie (`tools/city_vehicles.py`). Symulacja daje pojazdowi
bryłę (`VehicleModel`, `VEHICLE_SIZE`: kolizja i wymiary) i ziarno; renderer wybiera z ziarna jeden z wyglądów
tej bryły (`vehicle-variants.ts`) i wpasowuje model w bryłę, więc miejsca, kolizje i złote hashe się nie zmieniają.
Każdy model ma wersję na telefon (`-lite`, ok. 0,25–0,35 tys. trójkątów) i daleką (`-far`, 60–150 trójkątów:
kilka prostopadłościanów po sylwetce modelu, plaster po plastrze wzdłuż długości); takie same wersje dostają auta
z kitu (`car-*-lite`, `car-*-far`, z ich modeli w `city-kit.glb`). Bez pliku zostają auta kitu, trolejbus
proceduralny i dalekie pudełka.
Zbliżenie Kozła GT (`veh-koziol-hi`) od 18.12 jest w osobnym pliku `vehicles/veh-koziol-hi.glb` (ADR-0131, limit
`vehicle-props.glb` bez zmian), wiersz w `vehicles/README.md`.

| Klucz w pliku | Tytuł | Autor | Źródło | Licencja | Zmiany |
|---|---|---|---|---|---|
| `veh-koziol` (Kozioł GT, sportowe auto, od 19.11 wygląd każdego pojazdu poza trolejbusem) | Cyberpunk car | [4d_Bob](https://sketchfab.com/3d_Bob) | [Sketchfab](https://sketchfab.com/3d-models/cyberpunk-car-b4301ff99d214d16a7a43708a5866bf0) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | obrócony frontem do +Z, wpasowany w bryłę 1,75 × 4,1 m (wysokość w proporcji do długości: 1 m, niski jak sportowe auto), z 11,4 tys. do 1 tys. trójkątów i zbliżenie `veh-koziol-hi` z ok. 4 tys. dla kilkunastu aut najbliżej kamery (decyzja użytkownika z 19.11; telefon 0,35 tys. bez zbliżenia, daleka wersja bez zmian), renderer wpasowuje go w bryłę każdego pojazdu (wysokość rośnie z długością, najwyżej do wysokości bryły), kolory z jasności tekstury sprowadzone do palety (lakier `paint` barwiony per auto), szyby nad linią okien z geometrii, świecące felgi i lampy jako neon, bez tekstur |
| `veh-trolleybus` (trolejbus Lublina, bryła `trolleybus`) | City Bus - rigged \| РоАЗ-5236 | [Yo.Ri](https://sketchfab.com/grox777) | [Sketchfab](https://sketchfab.com/3d-models/city-bus-rigged-5236-36646fcf41da498ca24a02f4b6fb1d95) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | szkielet w pozie spoczynkowej, obrócony frontem do +Z, bez wnętrza kabiny, cienia i lusterek (wystają 0,28 m poza bryłę 2,55 m), wpasowany w bryłę 2,55 × 12 m (nadwozie do 3,05 m; dach z urządzeniami i odbieraki rysuje renderer), malowanie MPK Lublin ze zdjęcia `docs/world/koncepty/pojazdy/mpk-lublin-trolejbus-barwy.jpg` zamiast tekstury: zielony dół (`wall-dark`), biały pas (`paint`), cienka czerwona linia, czarny pas szyb (`dark`, `glass-dark`), czerwony górny pas i dach (`wall`), biały łuk na dolnym panelu przednich drzwi; granice pasów wcięte w siatkę (`tools/city_vehicle_livery.py`), drzwi z ciemnych tekseli tekstury, bez napisów, numerów i herbu; bez wewnętrznych bliźniaczych kół tylnej osi (zasłonięte), z 1,1 tys. trójkątów nadwozia (po cięciu 15 tys.) do 2 tys. z kołami (telefon 0,35 tys., daleka wersja 0,1 tys.: pasy jako prostopadłościany); tablicę kierunkową renderer kładzie u góry przedniej szyby |
| `veh-dirty` (stary sedan, bryła `sedan`) | Dirty car | [3D Error 404](https://sketchfab.com/3DError404) | [Sketchfab](https://sketchfab.com/3d-models/dirty-car-da77a8c75ddd4d7a8391912ba35735b8) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | wpasowany w bryłę 1,82 × 4,5 m (wysokość w proporcji do długości: 1,3 m), z 16,7 tys. do 1 tys. trójkątów (telefon 0,35 tys.), rdza i brud z tekstury znikają (lakier z palety), szyby i koła z materiałów, bez tekstur |

| Klucze w pliku | Źródło (pobranie) | Autor | Licencja (cytat) |
|---|---|---|---|
| `veh-suv`, `veh-pickup` (bryła `van`), `veh-garbage` (śmieciarka, bryła `delivery`, bursztynowa) | [Car Kit 2.0](https://opengameart.org/content/car-kit), `suv`, `truck`, `garbage-truck`; `https://opengameart.org/sites/default/files/kenney_car-kit.zip` | Kenney | CC0: „License: (Creative Commons Zero, CC0) http://creativecommons.org/publicdomain/zero/1.0/ You can use this content for personal, educational, and commercial purposes.” |
| `car-*-lite`, `car-*-far` | modele aut z `city-kit.glb` (Car Kit 3.1, wyżej) | Kenney | CC0 |

Zmiany względem oryginałów: wpasowanie w bryłę symulacji (szerokość i długość dokładnie, wysokość najwyżej
bryły), uproszczenie przez grupowanie wierzchołków z lampami, neonem i oponami upraszczanymi osobno (żeby nie
znikały), normalne płaskie, bez tekstur. Do 4.12 trolejbusem był wydłużony autobus Quaterniusa (Public
Transport Pack, CC0); od 4.12 jest nim РоАЗ-5236 Yo.Ri (wyżej) w malowaniu MPK Lublin. Dach z urządzeniami,
odbieraki do sieci, pas neonu i tablicę kierunkową rysuje renderer jak dotąd.

Wrak na Placu Litewskim (`rd-lit-wreck` w `room-detail-krakowskie-props.glb`, ADR-0102) to `veh-dirty` z tego pliku
(Dirty car, 3D Error 404, CC-BY 4.0, kredyt w napisach): skrypt Blendera `tools/blender/rooms/plac_litewski.py`
czyta jego trójkąty, zgniata dach, otwiera drzwi kierowcy, zdejmuje szyby z jednej strony i obraca auto na dach.

Odtworzenie pliku:

```
NODE_USE_ENV_PROXY=1 node tools/assets/fetch.mjs /tmp/city-assets --only sketchfab-cyberpunk-car,sketchfab-dirty-car,kenney-car-kit-2,sketchfab-city-bus-5236
python3 -I -B tools/city_kit.py --vehicles /tmp/city-assets --out packages/app/public/city
```

## Tłum w pozach: `crowd-props.glb` (ADR-0058 etap 8)

Ludzie w nieruchomych pozach w siódmym pliku na tej samej palecie (`tools/city_crowd.py`): mężczyzna i kobieta,
każde siedząc, przysiadając (siedząc z łydkami cofniętymi pod siedzisko, na ławkę niską nad nawierzchnią),
stojąc i stojąc z ręką na biodrze, każda poza z dwiema fryzurami tej sylwetki (`cr-<poza>-<a|b><n>`,
`extras.styles`: `figure-<poza>-<a|b>`), i wersja na telefon pierwszej fryzury każdej pozy (`-lite`, styl `lite`).
Bez `extras.credit`: źródło jest CC0.

| Klucze w pliku | Źródło (pobranie) | Autor | Licencja (cytat) |
|---|---|---|---|
| `cr-sit-*`, `cr-perch-*`, `cr-stand-*`, `cr-hips-*` (siedzący, przysiadający, stojący, z ręką na biodrze) | [Background Posed Humans](https://quaternius.com/packs/backgroundposedhumans.html), `Male/Male Poses/OBJ/Male_Sitting`, `Male_Standing`, `Male_Standing_Hips`, `Female/Female Poses/OBJ/Female_Sitting`, `Female_Standing`, `Female_Standing_Hips`, fryzury `Male_Hairstyle_1`, `_3`, `Female_Hairstyle_1`, `_3` (`.obj`, pliki z `drive.usercontent.google.com`, id w `sources.json`) | Quaternius | CC0 (strona paczki i https://quaternius.com/license.html; `License.txt` w folderze paczki ma nagłówek innej paczki, Knight Pack, i tekst CC0 1.0 Universal) |

Zmiany względem oryginałów: fryzura posadzona na głowie każdej pozy (czubek i środek głowy jak w pozie stojącej),
skala do 1,76 m (mężczyzna) i 1,66 m (kobieta) na stojąco, w pozie przysiadającej łydki obrócone o 50° w kolanach
i stopy z powrotem płasko w kostkach (siedzisko 0,30–0,31 m zamiast 0,38–0,42 m nad stopami), kobieta uproszczona przez grupowanie wierzchołków do
1,1 tys. trójkątów (mężczyzna bez zmian, 1,06–1,1 tys.), wersje na telefon do 0,26 tys., normalne wygładzone,
bez tekstur. Materiały paczki służą tylko za role (skóra `brick`, góra `fabric-teal`, spodnie `trim`, buty `tyre`,
włosy `dark`): renderer maluje każdą postać z jej wyglądu (`figure-models.ts`), więc żaden kolor paczki nie
zostaje. Postać siedząca ma początek układu pod biodrami na siedzisku (`extras.seat`: wysokość siedziska nad
stopami), stojąca pod stopami; `extras.lights[0]` stojącej to prawa dłoń (żar papierosa palacza).

Odtworzenie pliku:

```
NODE_USE_ENV_PROXY=1 node tools/assets/fetch.mjs /tmp/city-assets --only quaternius-posed-humans
python3 -I -B tools/city_kit.py --crowd /tmp/city-assets --out packages/app/public/city
```

Wyłączenie w grze: `?city=off` (zostają gołe bryły, bez kitu i bez rekwizytów wszystkich plików).

## extra-props.glb (ADR-0096)

Dodatkowe rekwizyty CC-BY 4.0 rozstawiane generatorem reguł (`tools/osm-import`, ADR-0096), wypiekane
`python3 -I tools/city_kit.py --extras DIR --out DIR` (`tools/city_extras.py`). Ten sam podpis jest na
ekranie „Autorzy” (`packages/ui/src/credits/credits.ts`), węzeł modelu ma `extras.credit`.

| Klucze w pliku | Tytuł | Autor | Źródło | Licencja | Zmiany |
|---|---|---|---|---|---|
| `ex-barrier-*`, `ex-railing-*`, `ex-cone`, `ex-barrel`, `ex-bin-boarded`, `ex-bag-*`, `ex-box-*`, `ex-bottle`, `ex-cup`, `ex-hydrant` | Street Asset Pack | [vmatthew](https://sketchfab.com/vmatthew) | [Sketchfab](https://sketchfab.com/3d-models/street-asset-pack-f3eb47d02e2e4ab290e66752fa354b48) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | rozcięty na pojedyncze rzeczy po nazwach węzłów, bez znaków drogowych; kolory z tekstur sprowadzone do palety; hydrant i pogięta barierka uproszczone do 6 tys. trójkątów; wyskalowane do prawdziwej wysokości |
| `ex-atm-wall` | Simple Mini-ATM | [Blender3D](https://sketchfab.com/Blender3D) | [Sketchfab](https://sketchfab.com/3d-models/simple-mini-atm-297bb83c296b49cf93bfbf157f9ca431) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | obrócony ekranem do przodu, kolory do palety, 0,85 m |
| `ex-dish` | Satellite Comms | [Duane's Mind](https://sketchfab.com/duanesmind) | [Sketchfab](https://sketchfab.com/3d-models/satellite-comms-4be56951da39429a963ee12140bbff57) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | z 17 do 3,4 m (antena dachowa), uproszczony do 6 tys. trójkątów, kolory do palety |
| `ex-exit-door` | Fire Escape / Exit Doors | [blue man group](https://sketchfab.com/bloobloo) | [Sketchfab](https://sketchfab.com/3d-models/fire-escape-exit-doors-4ad9f395571a4dfaadce33dfeccc7a53) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 2,1 m z ramą, kolory do palety |
| `ex-blade-frame`, `ex-blade-narrow` | Taiwan style Signboard (lowpoly) | [Solarliu](https://sketchfab.com/jacky15621419) | [Sketchfab](https://sketchfab.com/3d-models/taiwan-style-signboard-lowpoly-7eeac0582f7746ffafcdf1091f882a5d) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | dwie ramy z tablicą (board02, board13) obrócone w płaszczyznę prostopadłą do ściany, tablica 2,4 m; kolory do palety, napisy z atlasu gry zamiast tekstur |
| `ex-blade-led` | Cyberpunk animated japanese LED neon sign | [YD Visual](https://sketchfab.com/ydvisual) | [Sketchfab](https://sketchfab.com/3d-models/cyberpunk-animated-japanese-led-neon-sign-fab087c62fc3459a8b7664757d980c28) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | sama obudowa z ramionami (bez animowanych płyt), tablica 1,7 m; kolory do palety, napisy z atlasu gry |
| `ex-front-wide`, `ex-front-door`, `ex-front-counter` | Asian Shop Pack Free Gameready | [abhayexe](https://sketchfab.com/abhayexe) | [Sketchfab](https://sketchfab.com/3d-models/asian-shop-pack-free-gameready-2f603ad8d5c640f7b9794f6916f9fbdd) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | trzy fronty (Object_4, Object_62, Object_46) wyjęte z paczki, kolory do palety (drzwi w kolorze metalu ulicy), napisy z tekstur pominięte; w grze rozciągane do szerokości szyldu lokalu |
