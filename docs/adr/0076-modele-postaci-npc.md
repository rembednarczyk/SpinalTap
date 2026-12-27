# ADR-0076: Modele postaci NPC: obsada nazwanych, pula tła i warianty

Status: Zaakceptowany (7.11, decyzje użytkownika w sekcji „Decyzje użytkownika”). Wynika z prośby użytkownika z 7.11 (backlog, sekcja „Następne”: „Podmiana wszystkich NPC na modele z assetów i różnorodność”). Dotyczy ADR-0058 (assety CC0, etap 8: tłum w pozach), ADR-0063 (licencje, ekran „Autorzy”), ADR-0057 (ekran ładowania i wczytywanie modeli) i ADR-0031 (podział renderera). Etapy 0–4 w main (kontrakt, warianty, Kurosawa, wiek, wczytywanie w tle, zwalnianie plików). Zostały lżejsze tekstury i modele w tłumie, plan w sekcji „Dane do budowy (22.12)”. Nowe postacie robi ADR-0132.

## Kontekst

**Jak jest dziś.**
- Obsada to pięć plików VRM w `packages/app/public/models` (próbki VRoid z OpenGameArt, „VRoid Studio CC0 models”), razem 31,3 MiB (rozmiary w MiB):

  | Plik | Źródło | Baza VRoid | Rola w `manifest.json` | Kto go nosi |
  |---|---|---|---|---|
  | `seki.vrm` (6,7) | AvatarSample_D | kobieca (F00) | `heroine` | Seki |
  | `kaito.vrm` (7,7) | Sakurada Fumiriya | męska (M00) | `fixer` | Kaito **i Kurosawa** (`preset: "fixer"`) |
  | `mori.vrm` (5,5) | AvatarSample_F (Vita) | **kobieca** (F00) | `ripperdoc` | Mori (mężczyzna w dialogach) |
  | `civilian.vrm` (6,0) | Sendagaya Shino | kobieca (F00), nastolatka | `civilian` | Ume, Oyaji, Hana, Genzō, Ren, Fumiko, Kenta, Goro, Sachiko, sprzedawcy, przechodnie z symulacji |
  | `ganger.vrm` (5,4) | Base_Male | męska (M00) | `ganger` | Hebi i ochrona Tessen (`corpo`) |

- Renderer wybiera model tylko z rodzaju widoku: `ViewDescriptor` NPC ma `preset: "fixer" | "civilian" | "ripperdoc"`, wróg `preset: "ganger" | "corpo"` (`packages/core/src/ports/types.ts`), a `modelKeyOf` w `character-views.ts` mapuje to na pięć kluczy `CharacterModelKey`. Widok nie wie, kim jest postać, więc babcia Ume, Oyaji i Ren to ta sama dziewczyna.
- Tłum chodników (`kind: "crowd"`, ADR-0041) i postacie w pozach (ADR-0058 etap 8) są proceduralne albo pieczone do siatki bloku; mają już deterministyczny wygląd z ziarna (`crowd-look.ts`: płeć, wzrost, fryzura, kolory skóry, włosów i ubrań). Tego ADR-u nie dotyczą, poza wspólną paletą.
- Modele VRM są wczytywane raz na plik (`ModelLibrary`), instancje mają własny szkielet i pulę po zwolnieniu (`CharacterModels`). Ekran ładowania wczytuje wszystkie pliki manifestu (`preload`, ADR-0057). Retarget (`model-rig.ts`) zna nazwy kości VRoid, Mixamo i Blendera; spring bones czyta z rozszerzenia VRM (`vrm-meta.ts`). Odcień ubrań z przebrania (ADR-0036) przemalowuje materiały `Tops` i `Bottoms` (`loadout.ts`).
- Budżet `e2e/models.spec.ts`: 495 wywołań rysowania przy 12 ubranych postaciach (pomiar 480 i 483).
- Pamięć: plik VRM to 5,4–7,7 MB, z czego PNG 3,9–5,0 MB. Po zdekodowaniu tekstury jednego modelu zajmują ok. 60–71 MiB pamięci GPU (RGBA8 z mipmapami, liczone z wymiarów tekstur w plikach, 7.11), z czego ok. jedną trzecią biorą mapy normalnych, których shader toon nie czyta. Pięć modeli to ok. 330 MiB.

**Kto jest kim w dialogach** (`packages/narrative/ink/en`, obsada głosów w ADR-0060):

| Postać | Płeć | Wiek i wygląd z tekstu | Gdzie stoi | Dziś |
|---|---|---|---|---|
| Kaito | M | dorosły, „weathered” (głos), fixer w barze Neon Koi | Neon Koi | `kaito.vrm` |
| Mori | M | dorosły, ripperdoc („he”, „Mori's chair”) | klinika | `mori.vrm` (kobieta) |
| Ume | K | stara („Grandma Ume”, „at my age the night's too long”) | ulica przy Koi | `civilian.vrm` |
| Hana | K | młoda, handlarka części z wózka, zleceniodawczyni | targ | `civilian.vrm` |
| Genzō | M | starszy, przewoźnik łodzi na Bystrzycy (głos „Gravel Midnight”) | doki | `civilian.vrm` |
| Ren Odagiri | M | młody („Hebi boy”, „skinny boy”), tatuaż węża Hebi na karku, nieogolony | dach Alchemii | `civilian.vrm` |
| Kurosawa | M | dorosły, człowiek Kagami, chłodny | za Alchemią | `kaito.vrm` |
| Fumiko | K | dorosła, prowadzi ramen 16–4 | Alchemia | `civilian.vrm` |
| Kenta | M | dorosły, smaży okonomiyaki | Alchemia | `civilian.vrm` |
| Goro | M | starszy (30 lat handlu obok Oyajiego), parasole | Alchemia | `civilian.vrm` |
| Oyaji | M | stary („the old man”, 30 lat na targu), naprawia | targ | `civilian.vrm` |
| Sachiko | K | dorosła albo starsza („sweetheart”), kiosk z gazetami | Alchemia | `civilian.vrm` |

W ink mówią też postacie drugiego planu z kilkoma kwestiami: Tetsu, Hideo, Sabu, Mei, Hina, Takumi, Shiro, Tomo, Nobu, Koji, Daigo, Yuki, Riko, Kiku i strażnicy Tessen.

## Inwentarz modeli postaci

Pliki z paczek leżą poza repo (scratchpad sesji, `tools/assets/fetch.mjs` pobiera je ponownie); sprawdzone skryptem bez wykonywania ich treści.

| Źródło | Licencja | Co zawiera | Szkielet i animacje | Rozmiar i trójkąty | Uwagi |
|---|---|---|---|---|---|
| VRoid Studio CC0 models (OpenGameArt, użyte 5) | VRoid Hub 1.0 w metadanych, strona OGA: CC0 | AvatarSample_D, F, Sakurada Fumiriya, Sendagaya Shino, Base_Male | VRM 0.x, kości `J_Bip_*`, spring bones, bez animacji (retarget z riga) | 5,4–7,7 MB po `shrink_glb`, 15–40 tys. tr. | styl anime jak Seki; dziś w grze |
| VRoid Studio CC0 models, **jeszcze nieużyte** | jak wyżej | AvatarSample_D_Darkness (17,2 MB zip), AvatarSample_E (15 MB), AvatarSample_G (12,2 MB), Base_Female (13,1 MB), HairSample_Female (14,3 MB), HairSample_Male (15,5 MB) | jak wyżej | po `shrink_glb` ok. 5–8 MB każdy | sześć dalszych twarzy w stylu obsady; większość to młode postacie anime, brak starszych |
| Quaternius Ultimate Modular Men (`quaternius-modular-men`) | CC0 (`License.txt`) | 11 postaci: Adventurer, Beach, Casual_2, Casual_Hoodie, Farmer, King, Punk, Spacesuit, Suit, Swat, Worker | glTF, 62 kości (`Hips`, `UpperArm.L`…), 24 animacje (Idle, Walk, Run, Death, Gun_Shoot, Punch, Interact, Wave…) | 2,9–3,7 MB glTF z base64 (ok. 2,2–2,8 MB jako GLB), 5,2–11,1 tys. tr. | bez tekstur: 5–11 materiałów o płaskich kolorach (Skin, Hair, Suit…), więc warianty to zmiana koloru materiału; COLOR_0 biały |
| Quaternius Ultimate Modular Women (`quaternius-modular-women`) | CC0 | 10 postaci: Adventurer, Casual, Formal, Medieval, Punk, SciFi, Soldier, Suit, Witch, Worker | jak wyżej | 3,0–3,3 MB glTF, 6,1–8,0 tys. tr. | jak wyżej |
| Quaternius Zombie Apocalypse (`quaternius-zombie-kit`, w `sources.json`) | CC0 | ocaleni Lis (K), Matt, Sam, Shaun (M), wersje z jedną bronią; zombie, pies, mops | glTF, 43 kości, 20 animacji | 1,7–2,9 MB, 8,9–28 tys. tr. | jedna tekstura atlasu na postać; styl low-poly |
| Quaternius Cyberpunk Game Kit (`sources.json`) | CC0 | jeden bohater, roboty-wrogowie | 25 kości, 22 animacje | 1,5 MB, 7,5 tys. tr. | bohater w stroju sci-fi, roboty jako tło |
| Quaternius Background Posed Humans (w grze, ADR-0058 etap 8) | CC0 | mężczyzna i kobieta w pozach, fryzury | bez szkieletu (OBJ) | 1,1 tys. tr. | tylko tło nieruchome, zostaje |
| Paczki użytkownika (`assets2`, Sketchfab, CC-BY 4.0, ADR-0063) | CC-BY 4.0 | rekwizyty, `cyberpunk_robot` | — | — | brak postaci ludzkich |
| Quaternius, do pobrania: Ultimate Animated Character Pack, Animated Men/Women Pack, Universal Animation Library | CC0 (strony paczek, 7.11) | 52 postacie / po 4 / 120+ animacji na wspólnym szkielecie | FBX, OBJ, Blend (glTF tylko w części paczek) | — | potrzebny konwerter FBX→glTF w `tools` (Blender) |
| Kenney Animated Characters (Protagonists, Retro…) | CC0 (strona paczki, 7.11) | postacie blokowe ze skórkami | wspólny szkielet | małe | styl blokowy, za daleko od obsady |

Inne źródła odpadają: modele z VRoid Hub z innymi warunkami niż próbki (każdy model ma własną licencję, często bez redystrybucji), Mixamo (licencja Adobe zakazuje redystrybucji samych modeli), CC-BY-SA i NC (ADR-0063).

**Wniosek.** W stylu obecnej obsady (anime, VRoid) zostało sześć nieużytych próbek, za mało na 12 nazwanych postaci, a starszych (Ume, Oyaji, Goro, Genzō) wśród nich nie ma. Quaternius daje 21 riggowanych postaci CC0 z animacjami, lekkich (5–11 tys. trójkątów, bez tekstur, więc ułamek pamięci GPU modelu VRoid), ale w innym stylu (stylizowane low-poly, płaskie kolory zamiast rysunku anime). Trzecia droga to postacie zrobione w VRoid Studio na bazach Base_Male i Base_Female: prawa do wyniku ma według warunków VRoid Studio jego autor, więc nie trzeba licencji z zewnątrz, ale wymaga pracy ręcznej w programie z interfejsem graficznym.

## Decyzje użytkownika (7.11)
Nadrzędny cel: **maksymalna różnorodność** postaci przy jednym, spójnym stylu.
1. **Postacie nazwane: spójny styl VRoid.** Bez mieszania z low-poly w jednej scenie. Teraz A (próbki VRoid: sześć nieużytych i obecne, z wariantami), a B (postacie z VRoid Studio) wchodzi plik po pliku, gdy takie pliki się pojawią; manifest obsady przyjmie je bez zmian w kodzie.
2. **Pula tła: warianty obecnych modeli albo inne modele.** Etap 2 robi warianty VRoid; inne źródła (w tym nowe próbki VRoid, a Quaternius tylko tam, gdzie nie psuje spójności, np. na telefonie po pomiarze) są dozwolone w etapie 4.
3. **Mori: poprawić** w etapie 2 na model męski (baza M00) z fartuchem i okularami.
4. **Kurosawa: osobny model** w etapie 3 (do tego czasu wariant zapasowy różny od Kaito).
5. **Rozmiar: zgoda** na obsadę do 80 MiB i wczytywanie postaci w tle.
6. **Drugi plan: wszyscy dostają własny wygląd.** Każda postać z ink (Tetsu, Mei, Shiro i inne) ma własny wpis w `cast`: osobny plik, gdy jest dostępny, inaczej unikalna, stała kombinacja bazy, fryzury, kolorów, tekstur ubrań i akcesoriów, której nie dzieli z nikim innym. Test pilnuje, że żadne dwie postacie nazwane nie mają tego samego wyglądu.
7. **Wiek i sylwetka (7.11, druga tura):** obecna obsada wciąż jest za mało różnorodna, np. babcia Ume to młoda dziewczyna. Postacie starsze (Ume, Oyaji, Goro, Genzō i inne starsze według dialogów) mają wyglądać na swój wiek: siwe albo przerzedzone włosy, przygarbiona postawa, inne proporcje (niższe, cięższe albo szczuplejsze sylwetki przez skalę kości), ubrania stosowne do wieku. Jeśli warianty nie wystarczą, wolno zaciągnąć więcej modeli (najpierw nieużyte próbki VRoid CC0 i inne pliki VRM z licencją pozwalającą na użycie w grze, w spójnym stylu), z wpisem licencji w README i „Autorach”.
8. **Wyższe limity wywołań dla postaci (7.11):** użytkownik zgadza się na wyższe budżety wywołań rysowania i siatek dla scen z postaciami (`models.spec`, sceny z obsadą), jeśli różnorodność tego wymaga. Każde podniesienie z pomiarem przed i po w commicie i wpisem w ADR-0046 (decyzja użytkownika jako uzasadnienie).
9. **Tłum z modelami w pobliżu kamery (7.11):** mieszkańcy tłumu (ADR-0041, figury z 11 brył w jednej siatce) bliżej kamery niż ok. 15–20 m zamieniają się na modele VRoid z wariantami (LOD), dalsi zostają figurami; limit modeli tłumu naraz (np. 8 na komputerze, 4 na telefonie) i budżety rysowania; osobny etap po etapie 4.
   - **Zmiana (użytkownik, 22.12):** wszyscy mieszkańcy z generatora ADR-0132, bez uproszczonych figur. Etap 6 czeka na projekt wydajności tłumu z ADR-0132 E9.

## Decyzja

### 1. Tożsamość postaci w widoku (zmiana kontraktu, Architekt)
- `ViewDescriptor` NPC i wroga dostaje dwa opcjonalne pola: `cast?: CastKey` (klucz postaci nazwanej, np. `"ume"`, `"kurosawa"`; typ w `core`, lista z treści) i `look?: number` (ziarno wyglądu postaci tła). `preset` zostaje jako rola zachowania i zapasowy wygląd.
- Symulacja wypełnia `cast` z klucza spawnu postaci nazwanej (`ActorDef.spawn.key`) przez tabelę w treści `sim`, a `look` z hasha klucza spawnu (postacie treści) albo z ziarna mieszkańca (przechodnie symulacji), więc jest stały między zapisami; bez `Math.random`. Zapis gry, symulacja i złote hashe bez zmian: to pole widoku, nie stan.
- Renderer: `modelKeyOf` wybiera model po `cast`, potem po puli dla roli i `look`, na końcu po `preset`.

### 2. Manifest obsady
- `manifest.json` dostaje sekcje `cast` (klucz postaci → plik, skala, wariant) i `pools` (rola tła → lista plików z wagami): `civilian`, `vendor`, `ganger`, `corpo`. Stare klucze (`heroine`, `fixer`, `civilian`, `ripperdoc`, `ganger`) zostają jako zapas, więc brak pliku zostawia dzisiejszy wygląd. `parseModelManifest` odrzuca nieznane klucze jak dziś.
- Postacie drugiego planu z ink (Tetsu, Mei, Shiro…) biorą model z puli swojej roli ze stałym `look` z klucza, więc wyglądają zawsze tak samo, choć nie mają własnego pliku.

### 3. Warianty z jednego modelu
- **VRoid:** modele na tej samej bazie (F00 albo M00) mają ten sam układ UV ubrań (`*_Tops_01`, `*_Bottoms_01`, `*_Shoes_01`, tekstury Seki i Kaito różnią się tylko kolorem), więc wariant to: odcień tekstury ubrań (ścieżka `tint` z `loadout.ts`, dziś dla przebrań), odcień włosów (materiały `HAIR` mają kolor bazowy mnożony przez szarą teksturę: wystarczy zmienić kolor), odcień skóry (mnożnik na materiałach `SKIN`) i podmiana tekstury góry albo spodni na teksturę innego modelu tej samej bazy.
- **Quaternius:** materiały są płaskimi kolorami z nazwami (`Skin`, `Hair`, `Eyebrows`, `Suit`, `Tie`, `Worker_Vest`, `Purple`, `LightBlue`…), więc wariant to tabela nazwa materiału → rola (skóra, włosy, góra, dół, buty) → paleta, spisana raz na plik. Kolory bazowe w plikach są liniowe i bardzo ciemne (np. `Suit` 0,02): loader musi je przeliczyć do przestrzeni, w której shader toon czyta kolor, inaczej wróci czarna sylwetka jak w G-474. Test z G-474 (`model-cast-colours.test.ts`) obejmie nowe pliki.
- **Akcesoria:** doczepki na kościach głowy i klatki jak w `garment-addons.ts` (dziś wizjer, hełm i płyta kamizelki z ADR-0036), z nowymi prostymi bryłami (okulary, czapka, torba, maska), wybierane z `look`.
- **Determinizm:** wariant liczy renderer z `look` (jak `crowdLook`, mulberry32, bez innych źródeł losowości). Palety skóry, włosów i ubrań wspólne z `crowd-look.ts`, żeby tło i tłum pasowały do siebie.
- **Koszt:** odcień to osobny materiał toon na wariant (klucz w pamięci podręcznej materiałów), więc wywołania rysowania się nie zmieniają, a liczba materiałów i shaderów rośnie z liczbą wariantów na ekranie. Limit: 4 warianty na plik naraz w kadrze, dalsze postacie dzielą najbliższy.

### 4. Pamięć i rozmiar (telefon)
- Ładowanie: ekran ładowania wczytuje tylko obsadę startu (Seki i postacie w promieniu dzielnicy startu); reszta w tle przy wejściu w promień 120 m od postaci (strumień jak miasto), a zwolniona pula po wyjściu z dzielnicy. Do czasu wczytania postać stoi w modelu zapasowym roli, bez przerwy w grze.
- Pamięć GPU (pomiar etapu 1, `model-textures.test.ts`: RGBA8 z mipmapami z wymiarów tekstur w plikach): plik VRoid zajmuje 42–47 MiB, pięć plików 221 MiB. Materiały VRoid są `KHR_materials_unlit`, więc Babylon dekoduje z nich tylko kolor bazowy: mapy normalnych, matcapy, emisja i miniatura nigdy nie trafiają do GPU, a szacunek „−1/3 po zwolnieniu normalnych” był błędny. Loader zwalnia tylko teksturę ukrytej warstwy oczu (`EyeExtra`): −7,4 MiB na pięć plików, −3%. Prawdziwy zysk daje dopiero zmniejszenie tekstur: tło 512 px zamiast 1024 px (`shrink_glb.py` z osobnym rozmiarem, etap 5, ok. 11–12 MiB na plik), postacie nazwane 1024 px.
- Warianty (etap 2) nie dodają tekstur: odcień to inny kolor bazowy tej samej tekstury, a podmiana góry albo spodni bierze teksturę z już wczytanego pliku tej samej bazy.
- Limity naraz, przeliczone z pomiaru (ok. 45 MiB na plik VRoid 1024 px): komputer do 11 różnych plików VRoid w pamięci (ok. 500 MiB tekstur postaci), telefon (`low`) do 5 (ok. 225 MiB); po etapie 5 telefon zmieści w tym samym budżecie 3 pliki nazwane 1024 px i 8 plików tła 512 px. Pliki Quaterniusa (bez tekstur, ok. 2 MiB na plik) dowolnie wiele. Ponad limit najdawniej użyty plik bez instancji na scenie jest zwalniany.
- Rozmiar paczki: każdy nowy VRoid ok. 5–8 MB, Quaternius szacunkowo 0,6–1 MB jako GLB po wycięciu zbędnych animacji (do sprawdzenia w etapie 4). Cel: obsada razem do 80 MiB (dziś 31,3 MiB). `shrink_glb.py` dostaje usuwanie COLOR_0 z VRM (G-474: zbędne 0,5 MB w `kaito.vrm`) i nieużywanych obrazów (miniatura `Thumbnail` 0,8 MB na plik).

### 5. Wywołania rysowania i siatki
- Bramka `npr-perf` i `models.spec` bez podnoszenia budżetów: model VRoid to 10–15 wywołań (materiał na wywołanie po scaleniu prymitywów), Quaternius 4–11. Pula tła z Quaterniusa obniża koszt sceny z wieloma sprzedawcami; postacie nazwane z VRoid kosztują jak dziś.
- Retarget: aliasy kości Quaterniusa (`Wrist.L` jako dłoń, `UpperLeg.L`, `LowerLeg.L`) dopisane w `model-rig.ts` z testem na pliku; animacje z pliku nie są odtwarzane (rig gry jest źródłem ruchu, jak dla VRM).
- Spring bones tylko dla VRM; Quaternius bez wtórnego ruchu.

### 6. Licencje
- Każdy nowy plik: wiersz w `models/README.md` (plik, źródło z linkiem, autor, licencja, zmiany), źródło z sha256 w `tools/assets/sources.json` i wpis na ekranie „Autorzy” (`packages/ui/src/credits/credits.ts`, sekcja `characters`); test `credits.test.ts` pilnuje, że każdy plik w `public/models` ma wpis.
- Próbki VRoid zostają pod licencją `VRoid-Hub-1.0` (metadane plików), z odnośnikiem do strony OGA (CC0) i warunków VRoid; postacie z VRoid Studio zrobione przez użytkownika: licencja użytkownika zapisana w metadanych VRM i README.
- Nowe pliki obsady (etapy 3a i 3), wszystkie z paczki „VRoid Studio CC0 models” (https://opengameart.org/content/vroid-studio-cc0-models, autor VRoidプロジェクト, strona: CC0), metadane VRM: `licenseName` CC0, `allowedUserName` Everyone, `commercialUssageName` Allow, `otherLicenseUrl` VRoid Hub license v1 z `modification=allow`, `redistribution=allow`, `credit=unnecessary`:

  | Plik | Próbka | Zip (sha256 w `tools/assets/sources.json`) | Kto nosi |
  |---|---|---|---|
  | `base-female.vrm` | Base_Female | `base_female.zip` (`bf2717cf…`) | Ume, Kiku, Sachiko |
  | `kurosawa.vrm` | HairSample_Male | `hairsample_male.zip` (`ba874402…`) | Kurosawa |

## Dane do budowy (22.12)

### Stan na main
- 34 postacie nazwane i 6 pul tła w `app/public/models/manifest.json`, 7 plików VRM, razem 44,6 MB.
- Gotowe: tożsamość w widoku, warianty, wiek i sylwetka, plik Kurosawy, wczytywanie w tle, zwalnianie pliku po 30 s (`MODEL_LINGER_S` w `model-memory.ts`).
- Limit jest w plikach, choć chodzi o pamięć: `QualityTier.modelFiles` (`engine/src/npr/quality.ts:53-55`) to 5 w profilu `low` i 11 w `medium` oraz `high`. Sześć plików (dawcy ubrań) nigdy nie wypada, więc `low` przekracza limit zawsze (G-585), a plik Kurosawy pobiera się przy każdym powrocie (G-590).

Pamięć tekstur w GPU (RGBA8 z mipmapami, z wymiarów w plikach, pomiar 22.12; suma 1024 px zgodna z pomiarem z etapu 4b):

| Zestaw | dziś (do 1024 px) | po zmniejszeniu do 512 px |
|---|---|---|
| 6 plików dawców | 260,3 MiB | 78,3 MiB |
| `kurosawa.vrm` | 38,7 MiB | 11,7 MiB |
| cała obsada, 7 plików | 299,0 MiB | 90,0 MiB |
| pobieranie, 7 plików | 44,6 MB | 25,4 MB |

Wynik jest większy niż ćwiartka, bo tekstury 512 px i mniejsze się nie zmieniają.

### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| 5a | limit w MiB zamiast w plikach: `modelMiB` w profilu, waga pliku w manifeście | S | nic | `npr/quality.ts`, `model-memory.ts`, `character-models.ts`, `model-cast.ts`, `manifest.json` |
| 5b | drugi komplet plików 512 px, używany w profilu `low` | M | 5a | `tools/shrink_glb.py` (trzeci argument), `app/public/models/512/`, `renderer-loading.ts`, `README.md`, `credits.ts` |
| 6 | modele zamiast figur dla przechodniów blisko kamery | L | rozdzielenie `CharacterRig` (H11 w `docs/plany/god-object-hunt-22-12.md`) i pomiar | `crowd-views.ts`, `character-views.ts`, `tools/perf-budgets.json` |

**Przed 5b: próba kompresji (użytkownik, 23.12: „dobry plan”).** Te same pliki z teksturami KTX2 (BC7 na komputerze, ASTC albo ETC2 na telefonie), bez zmniejszania. Przyjęcie: pamięć obsady najwyżej 100 MiB, twarze i kontury bez widocznych bloków na zbliżeniu rozmowy, czas wczytania nie dłuższy niż dziś, brak wsparcia w przeglądarce daje dzisiejsze pliki. Zdany wynik odkłada 5b.

Wynik próby (23.12, `?tekstury=ktx2`, `pnpm wypiek:ktx2`):
- **Pamięć:** obsada 224,25 → 56,06 MiB (ASTC 4 × 4 i BC7 po 1 B na teksel). Dzisiejsze 299,0 MiB z `model-textures.test.ts` liczy mipmapy, których gra nie tworzy: próbniki VRoid mają filtr LINEAR. Menu trzyma drugą kopię tekstur Seki (33,3 → 8,3 MiB). Panel próby tłumu (`?quality=high&tlum=panel&tekstury=ktx2`) pokazuje obsadę wczytaną w grze (sześć plików): 195,3 → 48,8 MiB, wszystkie tekstury 329,9 → 158,5 MiB.
- **Pliki:** 44,6 → 44,1 MB, UASTC z Zstandardem waży tyle co PNG.
- **Czas:** wczytanie siedmiu plików jeden po drugim 4,3 → 4,0 s (ASTC) i 3,5 → 2,9 s (BC7) pod SwiftShaderem, z tego transkodowanie 0,3–0,4 s w wątku roboczym. Na telefonie nie zmierzone.
- **Obraz:** osiem twarzy w zbliżeniu, 99% pikseli różni się najwyżej o 5/255, bez bloków, pasów i poszarpanych rzęs. Zmieniają się pojedyncze piksele na krawędziach włosów.
- **Osiem postaci naraz** (podgląd, po 5 przebiegów na przemian, load ok. 4), mediana: PNG 4,79 s, BC7 3,96 s, ASTC 4,30 s; najdłuższy BC7 4,60 s. Jeden wcześniejszy przebieg BC7 po 140,7 s się nie powtórzył.
- **Telefon użytkownika (23.12):** KTX2 wczytuje się i działa; obsada 195,3 → 48,8 MiB, wszystkie tekstury na Rynku 371,5 → 199,9 MiB, średnia klatka bez zmian (31,1 ms). Do włączenia dla wszystkich brakuje oceny twarzy i włosów na telefonie.
- **Utrata kontekstu WebGL** (podgląd, trzy postacie, `WEBGL_lose_context`): obraz wraca taki jak przed utratą. Tekstury postaci są w karcie po 0,5 s z PNG i po 0,2–0,3 s z KTX2, czyli nie gorzej niż dziś.
- **Pliki w repozytorium:** 42,0 MiB w `public/models/ktx2`, pobierane tylko z parametrem. `raport.json` ma skrót pliku źródłowego, a `packages/app/test/ktx2-models.test.ts` pada, gdy `.vrm` zmieni się bez `pnpm wypiek:ktx2`.
- **ETC1S dla ubrań odrzucone:** pliki 6–9 razy mniejsze, ale w karcie tyle samo, 39 dB zamiast 54 dB i dodatkowy transkoder 0,5 MB.
- **Karta bez ASTC i BC7** (sam ETC2 albo S3TC) dostaje dzisiejsze pliki.

**Wybór w ustawieniach (życzenie użytkownika, 23.12).** „Tekstury postaci” obok jakości grafiki: zwykłe (domyślne) albo lżejsze, czyli pliki KTX2.
- Zmiana działa po przeładowaniu, tak jak jakość. Stary zapis ustawień bez pola i nieznana wartość dają zwykłe.
- Adres ma pierwszeństwo: `?tekstury=ktx2` włącza lżejsze, `?tekstury=zwykle` je wyłącza. Próba tłumu (`?tlum=`) bez `tekstury` bierze zwykłe, żeby pomiary dało się porównać. Tekstury z adresu nie nadpisują zapisanego wyboru, dopóki gracz sam ich nie zmieni.
- Podgląd postaci w menu bierze te same pliki co gra (wspólne pobieranie na silnik). Druga kopia w karcie zostaje (G-2041): podgląd ma własną scenę i wczytuje model drugi raz, a współdzielenie tekstur między scenami to osobna zmiana w engine.
- Brak wsparcia albo pliku daje zwykłe tekstury i wpis w konsoli, bez komunikatu dla gracza.

**Dlaczego cały komplet.** Pliki tła noszą też postacie nazwane (`ganger.vrm` 12 z nich, `kaito.vrm` 8). Osobne pliki tła 512 px obok oryginałów dałyby 299,0 + 78,3 = 377,3 MiB, czyli więcej niż dziś. Profil `low` bierze więc w całości komplet 512 px, a `medium` i `high` zostają przy oryginałach.

### Wartości
| Wartość | Liczba | Źródło |
|---|---|---|
| limit `low` | 100 MiB | przyjęte 22.12; cały komplet 512 px zajmuje 90,0 MiB (pomiar) |
| limit `medium` i `high` | 300 MiB | przyjęte 22.12; cały komplet zajmuje 299,0 MiB (pomiar), Mori z ADR-0132 dołoży 5,3 MiB, więc przekroczenie zwalnia plik nieużywany |
| tekstury w komplecie `low` | 512 px dłuższy bok | przyjęte 22.12 |
| paczka gry | +25,4 MB, obsada razem 70,0 MB (66,7 MiB) | pomiar; limit 80 MiB z decyzji 7.11 |
| odległość modeli w tłumie | wejście 15 m, powrót do figury 20 m | decyzja 7.11 (15–20 m), rozdzielenie na dwa progi to propozycja |
| modeli w tłumie naraz | 8 komputer, 4 telefon | decyzja 7.11, do pomiaru |

### Test przyjęcia
- **5a:** `model-memory.test.ts`: przy limicie 100 MiB i plikach 90 MiB nic nie wypada przed upływem 30 s; po dołożeniu 20 MiB wypada najdłużej nieużywany; plik noszony nie wypada nigdy. `model-release.test.ts`: suma wag z manifestu zgadza się z wymiarami tekstur z dokładnością do 0,1 MiB.
- **5b:** profil `low`, 3 odejścia od Kurosawy i powroty co 2 s: jedno pobranie pliku (dziś 4, G-590), pamięć ≤ 100 MiB. Każdy plik z `512/` ma ten sam układ siatek i materiałów co oryginał. `medium` i `high` nie pobierają niczego z `512/`.
- **6:** przejście deptakiem w ziarnach 3 i 7: nigdy więcej niż 8 albo 4 modele tłumu, żadna postać nie zmienia się tam i z powrotem częściej niż raz na 2 s. Budżet scen z pomiarem przed i po (zgoda na wzrost z 7.11, pkt 8).

### Przypadki brzegowe
- Zmiana jakości w opcjach w trakcie gry: nowy komplet wczytuje się w tle, postacie zmieniają pliki dopiero po wczytaniu, stary komplet wypada. Do tego czasu limit jest przekroczony.
- Brak pliku w `512/`: oryginał, z wpisem w konsoli.
- Wczytanie zapisu w innej dzielnicy: zasada „nieużywane wypadają za ekranem wczytywania” bez zmian.
- Domyślny profil telefonu to `high` (decyzja 1.11), więc 5b pomaga tylko temu, kto wybierze „niską” jakość.

### Zapis i złoty hash
Bez zmian w obu. Wygląd zależy od `look` i manifestu, a złoty hash go nie czyta.

### Czego nie wiadomo
- Jak twarz 512 px wygląda na zbliżeniu rozmowy w telefonie. Rozstrzyga użytkownik na zrzucie z 5b; zapas: twarze (`Face`) zostają w 1024 px.
- Czy telefony na profilu `high` wytrzymują 299 MiB tekstur postaci. Potrzebny pomiar na prawdziwym telefonie użytkownika; jeśli nie, telefon powinien domyślnie brać komplet 512 px.
- Pochylenie starszych (Sabu, Goro, Genzō) dalej słabo widać (G-515). To poprawka liczb w manifeście, osobno od tych etapów.

## Konsekwencje
- Zmiana kontraktu `ViewDescriptor` (dwa pola opcjonalne) wymaga zgody Architekta; symulacja, zapis i złote hashe bez zmian.
- Więcej materiałów toon (warianty) i plików do wczytania; budżety pilnują wywołań i siatek, pamięć mierzy nowy pomiar w `npr-perf` (liczba i rozmiar tekstur).
- Migawka NPR zmienia się w etapach 2–4; każda zmiana obejrzana i opisana w commicie.
- Każdy nowy model przechodzi test z G-474 (kolor bazowy nie czarny, tekstura, bez koloru wierzchołków na VRM).

## Z budowy etapu 2 (7.11)
- **Wariant to numer.** `variantOf(n, dress?)` (`model-variant.ts`, mulberry32 z palet `crowd-look.ts`): 0 to plik bez zmian, 1–16 tło (z `look` przez osobny mieszacz niż wybór pliku z puli), postacie nazwane od 100 w manifeście, z ręcznymi zmianami `dress` (skóra, włosy, góra, dół, pożyczona góra albo dół, akcesoria). Numer i `dress` są częścią wpisu obsady, więc wygląd postaci nazwanej jest stały i niezależny od tego, kto stoi obok.
- **Materiały, nie tekstury.** Skóra: mnożnik koloru bazowego (paleta podzielona przez jasną skórę VRoid), włosy i ubrania: ścieżka TINT z przebrań (jasność tekstury, odcień z palety), brwi za włosami. Materiały są w pamięci podręcznej toon po kolorze i teksturze, więc dwie postacie w jednym wariancie dzielą je, a wywołania rysowania się nie zmieniają. Przy powrocie instancji do puli wariant schodzi.
- **Podmiana góry albo dołu** tylko między osobnymi `Tops`/`Bottoms` tej samej bazy (`F00_001`, `M00_001`: wspólny układ UV). Sukienka jednoczęściowa (`mori.vrm`, `Onepiece`) nie bierze cudzej tekstury i jej nie pożycza, a kurtki Seki nikt nie nosi. Dziś realnie: Base_Male i Kaito wymieniają się górą i spodniami, Shino może nosić spodnie Seki.
- **Akcesoria** (okulary jako oprawki, czapka, maska, plecak): proste bryły na kotwicach kości głowy i klatki jak `garment-addons.ts`, wszystkie jednej kości scalone w jedną siatkę z kolorami wierzchołków (`charVertexColor`), bez cienia. Wariant tła losuje akcesoria jednej kości, więc postać tła kosztuje najwyżej jedną siatkę więcej; postacie nazwane mogą mieć dwie (Mori: okulary i fartuch).
- **Fartuch** (runda 2 przeglądu): pierwsza wersja, płyta przed kością klatki, wyglądała jak trzymana tablica i wchodziła siedzącym w uda. Teraz to powłoka ubrania (`model-apron.ts`): przednie trójkąty góry i spodni od klatki do krocza, węższe niż barki, odsunięte o 1,2 cm wzdłuż normalnych, na szkielecie ubrania. Leży na ciele i gnie się z nim. Krawędzie boczne są schodkowe (całe trójkąty), a między nogami fartuch nie wisi, bo kopiuje ubranie.
- **Limit 4 wariantów tła na plik** (`VariantBudget`): liczony na postaciach ubranych w scenie (bez rozróżnienia kadru), piąta postać bierze najbliższy numerem. Postacie nazwane go nie liczą: każda ma swój wariant.
- **Obsada:** 32 wpisy, każdy z unikalną parą plik + wariant (test w `model-manifest.test.ts`, lista wyjątków pusta) i unikalnym wyglądem w swoim pliku. Mori na `ganger.vrm` (Base_Male) w okularach i białym fartuchu (decyzja 3), Kurosawa na `kaito.vrm` z czarnymi włosami, ciemnym garniturem i okularami (decyzja 4, test: włosy, góra i dół inne niż u Kaito). Zwolniony `mori.vrm` (AvatarSample_F) noszą Hana, Sachiko, Hina, Kiku i część tła. Nowe postacie: barman, dwaj bywalcy Koi, salaryman, strażnik z mewą, Mika (każda eskorta, po przyrostku klucza kontraktu `-escort`).
- **Pule:** przechodnie i sprzedawcy tła z czterech plików (`civilian.vrm` i `ganger.vrm` z wagą 2, `mori.vrm` i `kaito.vrm` 1), gangerzy z `ganger.vrm` i `kaito.vrm`, ochrona Tessen z `ganger.vrm`. Plików do wczytania nadal pięć.
- **Shader:** w ścieżce TINT wycięty teksel (ALPHATEST) bierze odcień zamiast klucza magenty; inaczej podłoga jasności TINT dawała magentową obwódkę na włosach w odcieniu.
- **Laska i spódnica w aktywnościach** (przegląd PR #395): `CharacterActivities` zapisuje w rigu aktywności pozy (`rig.doing`). Laska jest tylko przy chodzie i staniu (bez aktywności albo `idle`); przy miotle, rozmowie, jedzeniu i reszcie jest schowana, bo dłoń podnosiła ją nad ziemię. Spódnica jest schowana przy `sit` i `sleep` (sztywny dzwon schodził pod podłogę, kolana z niego wychodziły). Obie znikają po śmierci, w ogłuszeniu i na ramieniu niosącego. Test na chód i każdą aktywność (`model-figure-ume.test.ts`).
- **Pomiar** (`e2e/models.spec.ts`, nowa gra w klinice, 12 ubranych postaci): main b72305c → gałąź, wywołania rysowania / aktywne siatki: 451 / 151 → 445 / 151 (gałąź dwa razy to samo). Akcesoria dokładają siatki (Mori dwie, barman jedna, część przechodniów jedna), ale Mori i część tła stoją teraz na Base_Male, który ma mniej materiałów niż modele kobiece. Budżet 495 bez zmian. Na main dwa z trzech przebiegów zmierzyły klatkę bez aktywnych siatek (324 / 0): pomiar `models.spec` bywa niestabilny niezależnie od tej zmiany. Migawka NPR i sceny `npr-perf` są bez modeli (`models=off`, rig proceduralny w kadrze odniesienia), więc wariantów nie widzą: bez zmian.
- **Zostaje:** twarze i fryzury to wciąż pięć plików (postacie nazwane z jednego pliku różnią się kolorami, ubraniem i akcesoriami, nie twarzą), starsi wyglądają młodo mimo siwych włosów: to etap 3. Budżet wariantów nie patrzy na kadr, tylko na scenę. Akcesoria są sztywne (fartuch nie gnie się z nogami). Wygląd ciał po wczytaniu gry to G-487 (osobno).

## Z budowy etapu 3a (8.11): wiek i sylwetka
**Wiek i płeć z dialogów** (`packages/narrative/ink/en`, komentarze scen i narracja; „starszy” to około 55–65 lat, „stary” powyżej):

| Postać | Płeć | Wiek z tekstu | Skąd | Wygląd w etapie 3a |
|---|---|---|---|---|
| Ume | K | stara | „Grandma Ume”, „at my age the night's too long” | `base-female.vrm` (nowy), skala 0,86, siwe włosy zaczesane do tyłu, chusta na ramionach, długa spódnica, laska, kokarda w kolorze swetra, pochylenie 0,55, szczuplejsza (0,94), krótki krok (0,55) |
| Oyaji | M | stary | „the old man” w hakach, 30 lat na targu (Goro) | `kaito.vrm` 0,95, siwe włosy, okulary, kamizelka na jasnej koszuli, pochylenie 0,4, szczupły (0,92), krok 0,65 |
| Goro | M | starszy | „Thirty years we've traded side by side” | `ganger.vrm` 1,0, szpakowaty, okulary, pochylenie 0,25, cięższy (1,15), krok 0,75 |
| Genzō | M | starszy | przewoźnik nocą, głos „Gravel Midnight” (ADR-0060) | `ganger.vrm` 1,03, siwy, czapka, kamizelka, pochylenie 0,2, krępy (1,12), krok 0,8 |
| Sabu | M | stary | „Old Sabu”, „an old man sits on a crate” | `ganger.vrm` 0,96, białe włosy, czapka, pochylenie 0,5, chudy (0,9), krok 0,6 |
| Kiku | K | starsza | „Sit down, child”, wróżka w chuście z LED | `base-female.vrm` 0,9, szpakowata, chusta na głowie, długa spódnica, pochylenie 0,3, cięższa (1,08), krok 0,75 |
| Sachiko | K | starsza | „sweetheart”, kiosk z gazetami, „Nothing ever changes here” | `base-female.vrm` 0,93, szpakowata, okulary, kamizelka, długa spódnica, pochylenie 0,2, cięższa (1,1), krok 0,8 |
| Nobu | M | starszy | „an older guy with an empty sleeve” | `ganger.vrm` 1,02, szpakowaty, pochylenie 0,15, krok 0,85 |
| Tomo | M | w średnim wieku | „Twenty-two years on the riverside”, żona | `kaito.vrm`, ciemnoszare włosy, cięższy (1,12) |
| Shiro | M | dorosły | „a thin man”, wdowiec po sprzedanych wspomnieniach | bez zmian |
| Daigo | M | dorosły | kurnik na kredyt, „My girl!” | bez zmian |
| Akane | K | dorosła | wdowa od roku, fartuch | bez zmian |
| Tetsu, Hideo, Kenta, Fumiko, Kaito, Kurosawa, Mori | M/K | dorośli | sklep DENKI, urzędnik, kucharze, fixer, Kagami, ripperdoc | bez zmian |
| Hana, Mei, Riko, Ren, Takumi | K/M | młodzi | „boy”, „girl”, „skinny boy” | bez zmian |
| Koji | M | nastolatek | „a boy in a too-big Hebi jacket. His voice cracks”, „send me back to my mom” | skala 1,0 → 0,93 |
| Hina | K | dziecko | „A little girl in a yellow cape” | skala 0,97 → 0,74 |

**Co zrobione.**
- **Sylwetka** (`model-figure.ts`): pole `figure` w `dress` obsady (`stoop`, `build`, `pace`, przycinane do 0–0,7 rad, 0,8–1,25 i 0,4–1). Pochylenie obraca kości kręgosłupa, klatki, górnej klatki i szyi (VRoid `J_Bip_C_*`, Mixamo `Spine*`, `Neck`) wokół prawej osi ciała, w udziałach 0,3 / 0,25 / 0,15 / 0,3. Retarget nie steruje tymi kośćmi, a głowę i ręce ustawia w przestrzeni modelu, więc głowa zostaje wysunięta do przodu i patrzy przed siebie, a ręce wiszą pionowo. `build` skaluje korzeń modelu w szerokości i głębokości (po akcesoriach, żeby ich kotwice miały skalę modelu). `pace` skraca zamach nóg i rąk w chodzie riga (`character-animation.ts`, jeden mnożnik). Wszystko schodzi przy powrocie do puli.
- **Chód:** prędkość postaci liczy symulacja, więc „wolniejszy chód” w widoku to krótszy krok i mniejszy zamach rąk przy tej samej kadencji. Wolniejsze tempo marszu starszych wymagałoby zmiany w `sim` (złote hashe), poza tym etapem.
- **Akcesoria:** chusta na ramiona (stożek otwarty z przodu z dwoma końcami, kotwica klatki), chusta na głowę (czasza z tyłu głowy i ogon na karku), kamizelka (powłoka tułowia z góry ubrania jak fartuch, ale dookoła i bez rękawów, `buildVest` w `model-apron.ts`) laska i długa spódnica. Laska (połowa wysokości kości głowy) wisi z prawej dłoni, ale zostaje pionowa, cokolwiek robi przedramię (gest, zamach kroku): to dziecko korzenia postaci, ustawiane przy dłoni przed każdą klatką; pierwsza wersja trzymana jak broń (`holdInRightHand`) leżała poziomo przy gestach sprzedawcy. Spódnica to dzwon od talii do łydek na ciele riga, nie na kości: nogi stawiają kroki w środku, stopy wystają spod rąbka, a szkolna plisowana spódnica i podkolanówki Base_Female znikają pod nią. Nowe pole `tie` w `dress` barwi krawat albo kokardę (materiały `*_Accessory*`, część `tie`), bo czerwona szkolna kokarda Base_Female mówiła „uczennica”. Każda z tych rzeczy to osobna siatka: Ume ma trzy więcej niż plik bez wariantu (chusta, laska, spódnica), Oyaji i Genzō po dwie (okulary albo czapka i kamizelka).
- **Tło:** co piąty wariant tła 1–16 jest starszy (siwe włosy z własnej palety, pochylenie 0,2–0,45, budowa 0,92–1,06, krok 0,7), z osobnego strumienia losowego, więc kolory i akcesoria pozostałych wariantów się nie zmieniły. Numery postaci nazwanych (od 100) nigdy nie starzeją się z ziarna. Starsze warianty dostają tylko przechodnie i sprzedawcy (pule `civilian` i `vendor`) bez broni; gangerzy i ochrona tych samych numerów są młodzi, a postać z bronią zostaje wyprostowana także z `figure` w manifeście, bo chwyt oburęczny (G-282) liczy się z barków i długości rąk zmierzonych w spoczynku (przegląd PR #395: prawa dłoń 0,055–0,088 m od chwytu u pochylonego gangera).
- **Nowy plik: `base-female.vrm`** (Base_Female z „VRoid Studio CC0 models”, CC0 w metadanych VRM i na stronie OGA): włosy gładko zaczesane do tyłu z wysokim czołem. Po przefarbowaniu na siwo czytają się jako upięte włosy starszej kobiety, czego nie dają długie fryzury pozostałych próbek. Pozostałe sprawdzone próbki: HairSample_Male (młoda, kolczasta fryzura) i HairSample_Female (kocie uszy) się nie nadają, AvatarSample_D_Darkness, E i G to młode dziewczyny z długimi włosami. Plik po `shrink_glb.py` (1024 px, morph tylko mruganie i samogłoski; COLOR_0 nie ma już w oryginale) waży 5,2 MiB. Obsada razem 36,5 MiB (było 31,3), w limicie 80 MiB z decyzji 5. Brwi Base_Female mają ciemnogranatowy kolor bazowy (#07092c, jasność 0,044): test z G-474 przyjmuje dla brwi próg 0,03 zamiast 0,05, bo każda postać na tym pliku dostaje brwi w kolorze włosów.
- **Pomiar** (`e2e/models.spec.ts`, nowa gra w klinice, 12 ubranych postaci): main d6ff3ac → gałąź, wywołania rysowania / aktywne siatki: 448 / 152 → 446 / 152. Budżet 495 bez zmian; decyzja 8 (wyższe limity) nie była potrzebna, więc bez wpisu w ADR-0046. Sceny `npr-perf` są bez modeli (`models=off`): bez zmian.
- **Zostaje:** twarze VRoid są młode i to się nie zmieni bez innych plików (VRoid Studio, decyzja 1 B). Sylwetka, włosy, ubrania i laska przesuwają odbiór wieku, ale z bliska twarz Ume to wciąż twarz anime. Postacie cywilne z modelem dalej trzymają lewą rękę w pozie parasola, choć parasol riga jest ukryty (znalezisko poboczne).

## Z budowy etapu 3 (Kurosawa, 8.11)
- **Plik: `kurosawa.vrm`** z próbki HairSample_Male (licencja w sekcji 6). Z sześciu nieużytych próbek to jedyna męska poza Base_Male (`ganger.vrm`, już Mori, Goro, Genzō i tło): czarnogranatowe, gładkie włosy z grzywką na oczy i wąska, chłodna twarz, inna niż Kaito (Sakurada Fumiriya) i Base_Male. Pozostałe (AvatarSample_D_Darkness, E, G, HairSample_Female z kocimi uszami, Base_Female już w grze) to kobiety. `shrink_glb.py` 1024 px, morph tylko mruganie i samogłoski: 18,9 MB → 6,0 MiB; COLOR_0 nie ma w oryginale. Obsada razem 36,5 → 42,5 MiB (siedem plików, limit 80 MiB z decyzji 5; test w `model-manifest.test.ts` pilnuje limitu). Pamięć GPU tekstur bazowych: 38,7 MiB (13 tekstur), najmniej z obsady.
- **Retarget bez zmian:** szkielet VRoid `J_Bip_*` jak pozostałe próbki, spring bones z rozszerzenia VRM; okulary wiszą na kotwicy głowy. Model rysuje 13 siatek (Kaito 16), z okularami 14 (`model-kurosawa.test.ts`).
- **Wygląd (`dress`, wariant 0):** włosy prawie czarne, ciemnogranatowa góra, czarne spodnie, ciemne oprawki okularów. Wpis obsady nie dzieli pliku z nikim (test: tylko Kurosawa w `cast`, plik poza pulami tła). Kolory nadal inne niż Kaito (test z decyzji 4 zostaje).
- **Krój ubrania (`cut`):** HairSample_Male nosi bluzę z kapturem `M00_006_01_Tops_01_CLOTH`, a Kaito i Base_Male koszule `M00_001`. Podmiana góry (etap 2) sprawdzała tylko bazę (`M00`), więc tło na Base_Male i Kaito dostałoby teksturę bluzy na cudzym UV. `clothOf` zwraca teraz krój góry i dołu (`cuts`, z nazwy materiału `M00_001`), a `lends` pożycza część tylko przy tej samej bazie i tym samym kroju. Spodnie Kurosawy (`M00_001`) wchodzą do puli spodni Base_Male i Kaito, bluza do żadnej. (Od etapu 4a nie: plik noszony tylko przez postać nazwaną nie pożycza, zob. „Stały zbiór dawców”). Dowód: `model-kurosawa.test.ts` z `model-library.ts`, `model-dress.ts` i `character-models.ts` z main: Base_Male w bluzie Kurosawy, test pada; z poprawką przechodzi. Tło Base_Male i Kaito z wylosowaną podmianą spodni może teraz trafić na spodnie Kurosawy (lista dawców spodni M00 ma trzy pliki zamiast dwóch): to zmiana wyglądu części tła, ale też postaci nazwanych: `dress` bez pól `topFrom`/`bottomFrom` bierze je z ziarna wariantu (`variantOf`), więc barman, gull-guard, Shiro, Daigo i Koji dostali w tym etapie spodnie Kurosawy (od etapu 4a już nie, zob. „Stały zbiór dawców”).
- **Pomiar** (ulica za Alchemią, kamera stała 9 m z boku Kurosawy, 13 ubranych postaci, `jump` do kroku 3 „Lustra”): wywołania rysowania / aktywne siatki: main 387 / 111 → gałąź 390 / 108. `e2e/models.spec.ts` (klinika, bez Kurosawy) zielony w budżecie 495; decyzja 8 niepotrzebna, bez wpisu w ADR-0046. Sceny `npr-perf` są bez modeli (`models=off`): migawka bez zmian.
- **Zostaje:** bluza z kapturem czyta się młodziej niż garnitur, którego Kurosawa (człowiek Kagami) by się spodziewał; ciemny odcień i okulary to przesuwają, ale garnitur da dopiero plik z VRoid Studio (decyzja 1 B) albo próbka M00 z marynarką. Ekran ładowania wczytuje też `kurosawa.vrm` (+6 MiB na starcie), choć Kurosawa stoi dopiero w drugim akcie: wczytywanie w tle według dzielnic to etap 4.

## Z budowy etapu 4a (wczytywanie w tle, 8.11)
- **Co czeka ekran ładowania** (G-547): pliki sceny wokół startu, nie cały manifest. `startFiles` (`model-cast.ts`) bierze plik Seki i pliki postaci, które symulacja już postawiła w scenie przed `prepare` (`replaceSimulation` rysuje scenę przed ekranem ładowania), po jednym na plik, a gdy któraś z nich może pożyczyć ubranie (wygląd tła albo `dress` z `topFrom`/`bottomFrom`), także pliki zbioru dawców (niżej). Nowa gra w Neon Koi: Seki, Kaito, Ume, Mori, dwaj gangerzy, barman i dwaj bywalcy, czyli `seki`, `kaito`, `base-female`, `ganger` i `civilian`, a za gangerów z wyglądem tła `mori.vrm` jako dawca: 6 plików i 36,5 MiB zamiast 7 i 42,5 MiB (−6,0 MiB: bez `kurosawa.vrm`). Wczytanie zapisu przy Kurosawie (zadanie Kagami otwarte, plac za Alchemią) czeka już na `kurosawa.vrm`.
- **Reszta w tle:** po końcu ekranu ładowania `prefetch` wczytuje po jednym pliku modele ról i pul tła (`backgroundFiles`), bo przechodnie, sprzedawcy i gangerzy wchodzą strumieniem w każdej dzielnicy; po nowej grze w Neon Koi nic już nie zostaje (dawcy przyszli ze startem), po starcie bez pożyczki (np. Seki z Kaito) to reszta zbioru dawców: `ganger`, `civilian`, `mori` i `base-female`. Plik, który nosi wyłącznie postać nazwana (`kurosawa.vrm` w II akcie), wczytuje się dopiero, gdy ta postać stanie w scenie, czyli według dzielnicy i aktu, w którym ją stawia symulacja. Nowszy start albo powrót do tytułu nie uruchamia `prefetch` starszego, a trwający zatrzymuje się przed następnym plikiem (plik w drodze kończy się i zostaje w bibliotece). Manifest nie dostał sekcji dzielnic ani aktów: obecność postaci w scenie już je wyraża, więc nowy plik obsady działa bez wpisu.
- **Zastępstwo:** postać, której plik jeszcze idzie, stoi jako figura riga proceduralnego (jak dotąd przy wczytywaniu), a model podmienia ją po wczytaniu. Podmiana nie przeskakuje pozy: model wisi na ciele riga, a `HumanoidRetarget.create` od razu ustawia kości z bieżącej pozy riga, przed pierwszą klatką po podmianie (test: ramiona opuszczone zamiast T-pozy pliku, udo w kierunku uda riga w chodzie). Zastępstwo modelem z puli odpadło: dla Kurosawy byłby to `kaito.vrm`, czyli druga twarz Kaito w kadrze (decyzja 4), a podmiana model→model wymaga przeniesienia broni i dodatków z kości jednego modelu na drugi.
- **Stały zbiór dawców (G-560):** pierwsza wersja liczyła dawców z plików już wczytanych i liczyła ich od nowa po każdym nowym pliku, więc ten sam `look` z `topFrom`/`bottomFrom` dawał inne ubranie po `prefetch` albo po pliku Kurosawy (`donorOf` wybiera teksturę ułamkiem długości listy). To łamało „Determinizm” z §3. Teraz dawcy to stały zbiór z samego manifestu (`donorFiles`: plik Seki, pliki `backgroundFiles`, czyli ról i pul tła, i pliki obsady oznaczone `lends: true`), niezależny od historii wczytań. `prefetch` wczytuje cały ten zbiór. Ubieranie z pożyczką czeka na pliki tego zbioru (wczytuje je, jeśli trzeba), nie na ustanie wczytywań. Plik noszony tylko przez postać nazwaną nie pożycza bez `lends`: `kurosawa.vrm` nie, bo każda scena z pożyczką czekałaby na plik II aktu. `base-female.vrm` (Ume, Sachiko, Kiku) ma `lends: true` we wpisie Ume (G-575): bez niego postacie F00 i tło `civilian` traciły ubrania z main, a `civilian.vrm` jedyne źródło góry; Neon Koi i tak go wczytuje. Żeby pożyczająca postać sceny startu nie stała po ekranie ładowania jako figura riga, `startFiles` dokłada zbiór dawców, gdy w scenie jest postać, która może pożyczyć (wygląd tła liczy się zawsze, bo budżet wariantów może dać inny numer). Z tego samego zbioru pożyczają postacie nazwane: te z jawnym `topFrom`/`bottomFrom` (Ren, `topFrom: 0`) i te, których `dress` tych pól nie ma, bo wtedy biorą je z ziarna wariantu (`variantOf`). `ModelLibrary.settled` i `onLoaded` odpadły.
- **Nieudane pobranie (G-1940, G-1946, 27.12):** każdy plik modelu ma jeden zegar ponowień (`FileRetries`, jeden na silnik, `file-retry.ts`: 5, 10, 20, 40, potem co 60 s), wspólny dla postaci, dawców ubrań i broni. Nowa postać i nowy uchwyt broni pytają o własny plik od razu (z pożyczanym ubraniem w trakcie przerwy dawcy: po tej przerwie); o brakującego dawcę postać pyta tylko zegarem. Bez oglądania się na zegar pytają też: ekran ładowania i wczytywanie reszty w tle o każdy brakujący model (`preload`, `prefetch`). Gdy brakuje choć jednego dawcy, postać z pożyczanym ubraniem stoi jako figura riga, bo krótsza lista dałaby jej inne ubranie (G-560). Gdy dawca nie wróci nigdy, zostaje nią do końca sesji; postacie bez pożyczek ubierają się normalnie. Model z nieudanej próby wraca do puli; gdy jego plik jest jeszcze w drodze, ponowienie czeka na niego, żeby nie powstał drugi egzemplarz.
- **Spis modeli i pozostałe pliki (G-2129, G-2130, 27.12):** ten sam zegar służy wszystkim plikom gry. Zerwane połączenie i błąd serwera (5xx, 408, 429) są pytane ponownie; brak pliku (404) i plik nie do odczytania (zepsuty JSON, nieznany kodek) to odpowiedź na stałe, pytana raz (wyjątek: modele, ubrania i tekstury detalu, gdzie powodu nie rozróżniamy: ich zegar pyta dalej, najwyżej raz na minutę). Plik, na który czeka kilku czytelników (kurtka w grze i w podglądzie menu, zbliżenie Kozioła jako rekwizyt miasta i jako zbliżenie auta), jest pobierany raz dla wszystkich: zegar budzi ich w jednej klatce, a `ModelBytes` (jedno na silnik) łączy prośby w drodze. Gra startuje bez spisu, a spóźniony ubiera obie sceny tą samą drogą co na czas i od razu wczytuje w tle resztę plików (`rest`). Nagranie i zbliżenie auta wracają przy następnej prośbie, tekstura detalu przez `onSwap`. Pliki miasta (`city-kit.glb` i rekwizyty) są pobierane w tle, ale wchodzą tylko za ekranem ładowania: przebudowa w grze to jedna klatka 0,7–0,9 s na komputerze. Do tego czasu nie ma rysowanych aut, gdy brakło `city-kit.glb`.
- **Zawieszone pobranie, otwarte menu, kurtka w drodze (G-2138, G-2140, G-2141, 27.12):** limit czasu modeli (`fetchBytes` w `model-fetch.ts`: 180 s na nagłówki, 30 s bez kawałka, 120 s bez czytelnego body) mają teraz wszystkie pliki pobierane przez `fetch`: spis modeli, dźwięki, zbliżenia aut i pliki miasta. Po limicie pobranie jest przerwane, a plik idzie na zegar jak zgubiony; start gry dalej czeka najwyżej 1800 klatek na etap. Bez limitu zostają tekstury detalu: ładuje je Babylon przez `new Image()`, którego nie oddaje, więc nie ma czego przerwać. Otwarte menu postaci pyta o plik Seki w klatce, w której pozwala zegar, a samo otwieranie nie dokłada próśb. Kurtka idzie na model, który postać ma, gdy plik już jest, a nie na ten z chwili prośby.
- **Obrys siatek raz na plik (G-622, 27.12):** pudełko, po którym Babylon pomija siatki poza kadrem i sortuje przezroczyste, liczy `boxSkinnedMeshes` (`model-bounds.ts`) raz na wspólne wierzchołki pliku, a figury biorą je z siatek pliku; loader i klon nie skórują wierzchołków na procesorze. Pudełka są co do bitu takie, jak liczył Babylon, więc kadr i kolejność się nie zmieniają. Nie wypiekamy ich do danych, bo liczenie kosztuje 3 do 7 ms na plik. Start w Neon Koi (Chromium bez GPU): 1,7 do 1,9 s obrysu przed, 0,05 s po.
- **Wygląd postaci nazwanych względem main (G-575):** dawców ubrania (plik albo „własna”) dla każdego wpisu `cast` liczy sonda ze sceną z właścicielami wszystkich plików; test `model-donors.test.ts` pilnuje barmana i bywalców Neon Koi po nazwach plików. Main to dawcy ze wszystkich plików manifestu, z `kurosawa.vrm` (#404). Zmieniają się tylko spodnie pięciu postaci, które spodnie Kurosawy miały dopiero od #404, więc nowy wygląd przyjmujemy:

  | Postać | Część | main | etap 4a |
  |---|---|---|---|
  | barman (Neon Koi) | spodnie | `kurosawa.vrm` | `kaito.vrm` |
  | gull-guard | spodnie | `kurosawa.vrm` | `kaito.vrm` |
  | Shiro | spodnie | `kurosawa.vrm` | `kaito.vrm` |
  | Daigo | spodnie | `kurosawa.vrm` | `kaito.vrm` |
  | Koji | spodnie | `kurosawa.vrm` | `ganger.vrm` |

  Pozostałe 27 wpisów, w tym Mei, Mika, Akane i koi-regular-2 (góra i spodnie z `base-female.vrm`), nosi to samo co na main. Bez `lends` przy `base-female.vrm` (runda 2 tej gałęzi) zmieniały się też: koi-regular-2 (góra własna, spodnie Seki), Akane (spodnie Seki), Mei i Mika (góra własna).
- **Koszt stałego zbioru:** start nowej gry wczytuje dodatkowo `mori.vrm` (5,5 MiB; `base-female.vrm` i tak należy do sceny): 31,0 → 36,5 MiB, czyli cały manifest bez `kurosawa.vrm`, przy 50 Mbit/s 5,2 → 6,1 s do pierwszej klatki (przed etapem 4a 42,5 MiB i 7,1 s). Scena bez pożyczki (wczytanie zapisu przy Kurosawie: Seki, Kurosawa, Hana) czeka jak dotąd tylko na swoje pliki.
- **Kontrakty bez zmian:** `RenderPort.prepare` jak w ADR-0057; renderer zna scenę z `spawn` sprzed `prepare`. Zapis, symulacja i złote hashe bez zmian.
- **Pomiar:** rozmiar na starcie nowej gry 42,5 → 31,0 MiB (7 → 5 plików), po stałym zbiorze dawców 36,5 MiB (6 plików); test sesji z fałszywym `RenderPort` (`packages/app/test/model-start.test.ts`) liczy czas do pierwszej klatki z bajtów przy łączu 50 Mbit/s: 7,1 → 5,2 s, po stałym zbiorze 6,1 s. Parsowanie bez GPU (`NullEngine`, trzy przebiegi przy load 9–11): wszystkie pliki 1,9–2,8 s, pliki startu 1,4–1,7 s. Budżety `models.spec` bez zmian.
- **Zostaje (etap 4b):** zwalnianie plików po wyjściu z dzielnicy i limity plików naraz na telefonie (§4), pula tła z nowych plików. Postać nazwana spoza startu przez czas wczytania pliku (na komputerze ułamek sekundy, na telefonie dłużej) stoi jako figura riga.

## Z budowy etapu 4b (zwalnianie i limit plików, 8.11)
- **Co jest zwalniane i kiedy:** plik obsady spoza zbioru dawców (dziś tylko `kurosawa.vrm`), gdy w scenie nie ma postaci, która go nosi albo na niego czeka (ubrana, w trakcie wczytywania albo w animacji śmierci). Renderer nie zna dzielnic ani aktów: obecność w scenie je wyraża, jak w etapie 4a, bo symulacja wyprowadza postacie strumieniem przy zmianie dzielnicy i nie stawia ich poza aktem. `ModelMemory` (`model-memory.ts`, część za `CharacterModels`) przegląda pliki raz na sekundę klatek i zwalnia plik: po 30 s bez użytkownika (`MODEL_LINGER_S`: krok z powrotem przez krawędź strumienia nie pobiera pliku od nowa), od razu przy nowej scenie za ekranem ładowania (`modelLoading.start()`: nowa gra, wczytanie zapisu) i od razu ponad limit plików (niżej), najdłużej nieużywany pierwszy, przy równym czasie po nazwie. Plik w drodze nie jest zwalniany; gdy dojdzie, a nikt go nie nosi, wraca do puli i idzie przy następnym przeglądzie.
- **Co znika z pamięci:** modele tego pliku z puli instancji, kontener (`ModelLibrary.release`: siatki, szkielety, grupy animacji i tekstury), materiały toon malowane jego teksturami (`ToonMaterials.release(importedWith(...))`, po identyfikatorze tekstury w kluczu `forImported`; materiały bez tekstury są wspólne dla plików i zostają) oraz pamięć dawców liczona dla tego pliku. Następne pytanie o plik wczytuje go od nowa; postać przez ten czas stoi jako figura riga jak w etapie 4a.
- **Co nie znika nigdy:** plik Seki i pliki `donorFiles` (role i pule tła, wpisy `lends`), bo zwolniony dawca zmieniłby ubranie wyglądów tła (G-560, „Determinizm”), a także modele broni (spoza manifestu postaci). Ten sam `look` nosi więc to samo ubranie po zwolnieniu i ponownym wczytaniu pliku (test: Kurosawa i postać na jego pliku ze spodniami dawcy).
- **Limit na telefonie:** `QualityTier.modelFiles`: `low` 5 plików, `medium` i `high` 11 (§4: ok. 45 MiB tekstur na plik VRoid 1024 px, czyli ok. 225 i 500 MiB). Limit liczy pliki, nie MiB: `NullEngine` nie zna rozmiarów tekstur, a pliki obsady mają po 39–47 MiB; po etapie 5 (tło 512 px) trzeba go przeliczyć na MiB. Dawcy liczą się do limitu, ale nie wypadają: jest ich 6, więc na telefonie każdy plik spoza dawców wypada zaraz po wyjściu ostatniej postaci, która go nosi. Postacie w scenie trzymają swoje pliki także ponad limitem.
- **G-562:** odrzucony promise wypada z `containers` (o ile nie zastąpił go nowszy), więc plik po zerwanym łączu wczytuje się przy następnym pytaniu.
- **G-580:** `parseModelManifest` odrzuca wpis, którego `lends` nie jest wartością logiczną, tak jak wpis puli ze złą wagą (G-488); `lends: true` przeżywa parsowanie (test w `packages/app/test/model-manifest.test.ts`).
- **Pomiar:** tekstury plików postaci w pamięci (RGBA8 z mipmapami, z wymiarów w plikach jak `model-textures.test.ts`) po wczytaniu zapisu przy Kurosawie, reszcie w tle i wyjściu Seki ze sceny: 299,0 MiB w 7 plikach przed etapem 4b (do końca sesji), 260,3 MiB w 6 plikach po 30 s (−38,7 MiB). Telefon: tak samo, ale po sekundzie.
- **Kontrakty bez zmian:** `RenderPort`, zapis, symulacja i złote hashe bez zmian. Testy bez przeglądarki: `packages/engine/test/model-release.test.ts` (zwolnienie po wyjściu, dawcy, limit na telefonie, wygląd po ponownym wczytaniu, ponowienie po błędzie, wczytanie zapisu w trakcie wczytywania pliku i z powrotem) i `model-loader.test.ts` (G-562).
- **Zostaje:** pula tła z nowych plików (etap 4) i limit w MiB po etapie 5; zawieszony fetch bez limitu czasu (G-561).
