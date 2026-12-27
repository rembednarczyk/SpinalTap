Naprawia: G-1940, G-576, G-591, G-1946

Jedno zerwane pobranie nie zostawia już postaci tła ani broni bez modelu do końca sesji. Plik, który nie przyszedł, jest pobierany ponownie, a po nieudanej próbie nic nie zostaje w punkcie (0, 0, 0).

## Wspólna zasada
Każdy plik modelu ma jeden zegar ponowień (`model-retry.ts`, `ModelRetries` w `ModelLibrary`): 5, 10, 20, 40, potem co 60 s. Korzystają z niego postacie, dawcy ubrań i broń. Gdy plik przyjdzie z innego powodu (ekran ładowania), czekający ruszają od razu.

## G-1940: postacie tła
- `donorsOf` zapamiętywało odrzuconą obietnicę. Teraz ją zapomina, a gotowy egzemplarz z nieudanej próby wraca do puli i służy następnej. Gdy własny plik postaci jest jeszcze w drodze, ponowienie czeka, aż przyjdzie albo padnie, więc nie powstaje drugi egzemplarz.
- **Ten sam wygląd, to samo ubranie (G-560).** Gdy brakuje choć jednego dawcy, postać z pożyczanym ubraniem stoi jako figura zastępcza do ponowienia; dotąd ubierała się po cichu z krótszej listy, czyli inaczej.
- **Skutek, gdy dawca nie wróci nigdy:** postacie z pożyczką zostają figurami do końca sesji. Postacie bez pożyczki ubierają się normalnie.

## G-576 i G-591: zmiana manifestu
- Dawcy i modele wczytane dla starego manifestu nie wchodzą do nowego; postać w trakcie wczytywania ubiera się według nowego.
- Pliki starego manifestu schodzą z pamięci zwykłą regułą (30 s bez postaci albo nowa scena), ale nie wcześniej niż postać, która z nich pożyczyła.
- W grze manifest przychodzi raz, więc gracz nie widzi różnicy.

## G-1946: broń
`WeaponMounts.mount` czeka na zegar pliku i pyta ponownie, dopóki uchwyt istnieje i manifest nazywa plik. Dotyczy dłoni, kabury, pleców i widoku z oczu.

## Liczba żądań
- Ponowienia: jedno na plik na zegar, bez względu na liczbę czekających (dotąd każda postać miała własny).
- Pierwsze pytanie nowej postaci o własny plik i nowego uchwytu o broń idzie od razu, jak dotąd. Wyjątek: postać z pożyczanym ubraniem, która wchodzi w trakcie przerwy dawcy, pyta o własny plik po tej przerwie, bo bez dawcy i tak nie może się ubrać.
- Nowe są ponowienia dawców i broni, których wcześniej nie było: najwyżej raz na minutę na plik po rozbiegu.

## Dowód
- `pnpm dowod`: `model-retry.test.ts` i `weapon-retry.test.ts` padają bez zmiany, przechodzą z nią (awaria raz, trzy razy i na stałe, plik własny i dawcy, zniknięcie postaci i zmiana manifestu w trakcie, liczba egzemplarzy w scenie i żądań).
- Mutacje na GitHubie: 35 z 35 padają (`docs/mutacje/wczytywanie-postaci.json`), oba progi zegara w dół i w górę.
- Prawdziwe pliki (sonda w NullEngine, 5 postaci nazwanych z `ganger.vrm`, `mori.vrm` pada raz albo dwa razy, `ganger.vrm` idzie 3, 8 albo 20 s): zawsze 5 egzemplarzy i 70 siatek z geometrią, tyle co bez awarii.
- Bez awarii: istniejące testy wczytywania (kolejność i liczba pobrań, wygląd) przechodzą bez zmian.
- `pnpm gates`: 0 z 7 padło. Wszystkie `model-*` i `character-*` w `packages/engine` razem z testem broni: 227 z 227.
- Niesprawdzone: prawdziwe zerwanie sieci w przeglądarce, podgląd postaci w menu.

## Inne pamięci pobrań (przegląd kodu, bez zmian w tym PR)
| plik | po awarii | wraca |
|---|---|---|
| `renderer/model-library.ts`, `model-bytes.ts` | wpis zapomniany | tak |
| `renderer/garment-assets.ts` | wpis zapomniany, ale `garment-wear.ts` pyta dopiero przy zmianie wyglądu albo modelu | częściowo |
| `renderer/renderer-loading.ts` z `app/src/model-manifest.ts` | brak manifestu postaci: cała obsada to figury | nie |
| `renderer/city-kit-loader.ts` | proste bryły i dekoracje proceduralne | nie |
| `renderer/vehicle-closeup-files.ts` | wpis `failed`, auto w wersji „near” | nie |
| `renderer/model-ktx2.ts` (dekoder) | dzisiejsze tekstury | nie, ale jest zamiennik |
| `npr/detail-textures.ts` | szara tekstura 1×1 | nie |
| `audio/samples.ts` | wpis `failed`, dźwięk z syntezy | nie |
| `renderer/preview-stage.ts` | Seki wraca przy następnym otwarciu; broń bez zegara, przy zmianie broni | częściowo |

## Pomiar G-622 (bez zmiany kodu)
Jeden przebieg w Chromium z renderowaniem programowym, build main f2a2439, 640×360. Bez telefonu i bez GPU, więc liczby są orientacyjne.
- Start w Neon Koi (22,6 s): obrys skóry 2,37 s, z tego 1,94 s przy plikach i 0,43 s przy klonach.
- Nowa postać z gotowego pliku (ok. 16 siatek): 24 do 58 ms. Na początku gry 45 siatek naraz: 194 ms.
- Najdłuższe zadanie z obrysem: 914 ms, w tym 747 ms obrysu. Najdłuższe w ogóle: 4,9 s, bez obrysu.
- Kto go czyta: Babylon przy odrzucaniu siatek poza kadrem i sortowaniu przezroczystych. Nasze mapy cienia postaci liczą od korzenia figury (`shadow-square.ts`), a skaner bierze listę siatek.
- Bez obrysu postać znikałaby przy brzegu kadru. Pudełko z samej geometrii jest takie samo w `civilian`, `kaito`, `mori` i `seki`, ale w `base-female`, `ganger` i `kurosawa` przesunięte o 1,3 do 1,5 m, więc `useBoundingInfoFromGeometry` dla wszystkich plików byłoby błędem.

Schemat zapisu, złote hashe i budżety bez zmian.

## Znane braki testów (kod sprawdzony przez kontrolę)
- Postać ubrana z puli trzyma plik dawcy po zmianie manifestu (G-591): bez testu, w grze manifest przychodzi raz.
- Nowy manifest, gdy dawca już padł, a własny plik jest w drodze (G-1940): bez testu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
