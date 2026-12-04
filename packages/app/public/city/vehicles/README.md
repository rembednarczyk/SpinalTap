# Wyglądy aut we własnych plikach (ADR-0058, decyzja użytkownika z 4.12, „opcja 3”)

Każdy nowy wygląd auta ulicy ma tu dwa pliki (`tools/city_vehicle_looks.py`):

- `<klucz>.glb`: wersja bliska (styl `veh-<bryła>`), na telefon (`-lite`) i daleka (`-far`) na palecie kitu
  miasta, jak `vehicle-props.glb`; gra wczytuje go razem z plikami rekwizytów i łączy z nimi
  (`mergeCityProps`). Model bliski nazywa w `extras.closeUp` plik swojego zbliżenia.
- `<klucz>-hi.glb`: zbliżenie (do ok. 12 tys. trójkątów, decyzja użytkownika z 4.12; wcześniej ok. 2,5–3 tys.) na własnej skórze 2048 × 2048 (poświata 1024) (atlas: komórka na materiał źródła,
  `tools/city_vehicle_atlas.py`), z kołami i drzwiami kierowcy jako osobnymi częściami. Gra wczytuje go dopiero,
  gdy auto tego wyglądu podjedzie w zasięg zbliżenia (w jakości High i Medium, bez względu na urządzenie; w Low nigdy),
  i zwalnia, gdy żadne nie jest blisko.

Wygląd wybiera renderer z ziarna pojazdu (`vehicle-variants.ts`), więc auto przejęte, z którego się wysiada,
zachowuje model i skórę. Symulacja, kolizje i złote hashe się nie zmieniają.

| Klucz w pliku | Tytuł | Autor | Źródło | Licencja | Zmiany |
|---|---|---|---|---|---|
| `veh-porsche` (bryły `sedan` i `hatchback`), `veh-porsche-hi` | FREE 1975 Porsche 911 (930) Turbo | [Lionsharp Studios](https://sketchfab.com/lionsharp) | [Sketchfab](https://sketchfab.com/3d-models/free-1975-porsche-911-930-turbo-8568d9d14a994b9cae59499f0dbed21e) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | wpasowany w bryłę hatchbacka 1,75 × 4,1 m i podniesiony do wysokości prawdziwego auta 1,31 m (w proporcji do długości byłby 1,21 m; prawdziwy 930 ma 4,29 × 1,31 m), koła po rozciągnięciu znów okrągłe; bez naklejek, liter tablicy, zapachu do auta, anteny i płaszczyzny podłoża ze sceny, bez czarnej skrzyni udającej wnętrze (przecinała kierowcę na wysokości piersi) i bez resztek kabiny źródła; kabina zbudowana w narzędziu według wymiarów 930 (podłoga z tunelem, deska z pięcioma okrągłymi zegarami, kierownica, fotele kubełkowe z zagłówkiem, tylne siedzenia 2+2, boczki drzwi, podsufitka), drzwi kierowcy wyłożone od środka, rama drzwi od środka jednym czarnym arkuszem, słupek A od środka czarną listwą, górna krawędź drzwi czarną nakładką parapetu; koła odbudowane jako bryły obrotowe na osiach źródła, na wprost (w źródle przednie są skręcone), felgi Fuchsa rysowane w narzędziu; uproszczony per materiał i per część z 241 tys. do 11,7 tys. trójkątów (zbliżenie, meshoptimizer z UV i normalnymi; wersje bliska, telefon i daleka z osobnego uproszczenia do 1,7 tys., jak przed zbliżeniem 12 tys.), kratki pokrywy silnika przez grupowanie wierzchołków; skóra 2048 × 2048 z tekstur źródła (2048–4096, zmniejszane filtrem Lanczosa, żadna nie powiększana) i komórek rysowanych w tej rozdzielczości (felga, zegary, skóra foteli, wykładzina), lakier z mapy powłoki barwiony per auto, szkło reflektorów i pas tylnych świateł świecące, małe klosze (kierunkowskazy, przeciwmgielne) jako ciemne szkło, w zbliżeniu razem z odbłyśnikami przeciwmgielnych; drzwi kierowcy wycięte po linii z widoku z boku; wersje bliska 2,1 tys., telefon 0,35 tys., daleka 0,1 tys. trójkątów na palecie |
| `veh-datsun` (bryła `sedan`), `veh-datsun-hi` | (FREE) 1972 Datsun 240k GT | [Karol Miklas](https://sketchfab.com/karolmiklas) | [Sketchfab](https://sketchfab.com/3d-models/free-1972-datsun-240k-gt-b2303a552b444e5b8637fdf5169b41cb) | [CC-BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) (pliki zmienione na tej samej licencji, nota obok każdego: `<plik>.license`) | wpasowany w bryłę sedana 1,82 × 4,5 m (prawdziwy 240K GT, Skyline C110 hardtop, ma 1,63 × 4,46 × 1,375 m), wysoki na 1,37 m, osie wyśrodkowane i każda para kół na jednej osi (w źródle auto stoi 9 m od początku układu, przednie koła skręcone); bez naklejek, liter tablicy, płaszczyzny podłoża ze sceny i pustej skorupy kabiny źródła (podłoga, boczki drzwi, podwozie), podsufitka źródła zostawiona; kabina zbudowana w narzędziu (podłoga z tunelem, deska z czterema okrągłymi zegarami, kierownica, fotele kubełkowe, tylna kanapa, półka pod tylną szybą, boczki drzwi), drzwi kierowcy wycięte po linii i wyłożone od środka, rama drzwi od środka jednym czarnym arkuszem, słupek A od środka czarną listwą, górna krawędź drzwi czarną nakładką parapetu; koła odbudowane jako bryły obrotowe na osiach źródła, ich czoło narysowane z felgi źródła (rzut prostokątny w komórkę skóry); cztery okrągłe reflektory i cztery okrągłe tylne lampy (w źródle trzy warstwy szkła każda) odbudowane jako klosze z chromowanym ringiem; uproszczony per materiał i per część z 1,95 mln do 11,8 tys. trójkątów (zbliżenie; wersje bliska, telefon i daleka z osobnego uproszczenia do 1,9 tys.), warstwy podwójnych powierzchni scalone; skóra 2048 × 2048 z komórek płaskich kolorów (źródło nie ma tekstur) i rysowanych w tej rozdzielczości (felga, zegary), lakier barwiony per auto, reflektory i tylne lampy świecące; wersje bliska 2,1 tys., telefon 0,35 tys. (upraszczany z wysokością wierzchołków jako atrybutem, więc zachowuje wypukłość dachu: 1,36 m), daleka 0,1 tys. trójkątów na palecie |

Źródła i sumy kontrolne plików: `tools/assets/sources.json` (`sketchfab-porsche-911-930-turbo` i
`sketchfab-datsun-240k-gt`, pliki z paczki użytkownika na Dysku, licencja w `asset.extras.license` pliku: CC-BY-4.0
i CC-BY-SA-4.0). Pliki na CC BY-SA mają obok notę `<plik>.license` (autor, tytuł, zmiany, ta sama licencja;
pilnuje jej test `asset-licenses`).

Odtworzenie plików (katalog `DIR/<id źródła>/<plik>.glb`):

```
NODE_USE_ENV_PROXY=1 node tools/assets/fetch.mjs /tmp/city-assets --only sketchfab-porsche-911-930-turbo
NODE_USE_ENV_PROXY=1 node tools/assets/fetch.mjs /tmp/city-assets --only sketchfab-datsun-240k-gt
python3 -I -B tools/city_kit.py --looks /tmp/city-assets --out packages/app/public/city/vehicles
```
