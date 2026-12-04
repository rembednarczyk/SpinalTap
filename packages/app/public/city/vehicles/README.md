# Wyglądy aut we własnych plikach (ADR-0058, decyzja użytkownika z 4.12, „opcja 3”)

Każdy nowy wygląd auta ulicy ma tu dwa pliki (`tools/city_vehicle_looks.py`):

- `<klucz>.glb`: wersja bliska (styl `veh-<bryła>`), na telefon (`-lite`) i daleka (`-far`) na palecie kitu
  miasta, jak `vehicle-props.glb`; gra wczytuje go razem z plikami rekwizytów i łączy z nimi
  (`mergeCityProps`). Model bliski nazywa w `extras.closeUp` plik swojego zbliżenia.
- `<klucz>-hi.glb`: zbliżenie (ok. 2,5 tys. trójkątów) na własnej skórze (atlas: komórka na materiał źródła,
  `tools/city_vehicle_atlas.py`), z kołami i drzwiami kierowcy jako osobnymi częściami. Gra wczytuje go dopiero,
  gdy auto tego wyglądu podjedzie w zasięg zbliżenia (na telefonie nigdy), i zwalnia, gdy żadne nie jest blisko.

Wygląd wybiera renderer z ziarna pojazdu (`vehicle-variants.ts`), więc auto przejęte, z którego się wysiada,
zachowuje model i skórę. Symulacja, kolizje i złote hashe się nie zmieniają.

| Klucz w pliku | Tytuł | Autor | Źródło | Licencja | Zmiany |
|---|---|---|---|---|---|
| `veh-porsche` (bryły `sedan` i `hatchback`), `veh-porsche-hi` | FREE 1975 Porsche 911 (930) Turbo | [Lionsharp Studios](https://sketchfab.com/lionsharp) | [Sketchfab](https://sketchfab.com/3d-models/free-1975-porsche-911-930-turbo-8568d9d14a994b9cae59499f0dbed21e) | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | wpasowany w bryłę hatchbacka 1,75 × 4,1 m (wysokość w proporcji do długości: 1,21 m; prawdziwy 930 ma 4,29 × 1,31 m); bez naklejek, liter tablicy, zapachu do auta, anteny i płaszczyzny podłoża ze sceny, bez czarnej skrzyni udającej wnętrze nad linią okien (przecinała kierowcę na wysokości piersi; zostały oparcia foteli i kierownica); koła odbudowane jako bryły obrotowe na osiach źródła, na wprost (w źródle przednie są skręcone), twarz koła z tekstury felgi i opony źródła; uproszczony per materiał z 241 tys. do 2,7 tys. trójkątów (zbliżenie, meshoptimizer z UV i normalnymi), kratki pokrywy silnika przez grupowanie wierzchołków; skóra 1024 × 1024 z tekstur źródła (lakier z mapy powłoki, barwiony per auto), szkło reflektorów świecące; drzwi kierowcy wycięte po linii z widoku z boku; wersje bliska 2,5 tys., telefon 0,35 tys., daleka 0,1 tys. trójkątów na palecie |

Źródło i suma kontrolna pliku: `tools/assets/sources.json` (`sketchfab-porsche-911-930-turbo`, plik z paczki
użytkownika na Dysku, licencja w `asset.extras.license` pliku: CC-BY-4.0).

Odtworzenie plików (katalog `DIR/<id źródła>/<plik>.glb`):

```
NODE_USE_ENV_PROXY=1 node tools/assets/fetch.mjs /tmp/city-assets --only sketchfab-porsche-911-930-turbo
python3 -I -B tools/city_kit.py --looks /tmp/city-assets --out packages/app/public/city/vehicles
```
