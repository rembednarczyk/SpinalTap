# Ocena wzorcowej ulicy: od kliniki do Neon Koi (31.12, ADR-0143)

Dwie niezależne oceny i trzecia osoba, która sprawdziła ich uwagi na obrazach. Gra: main ca635a3c5, `look=full,elewacje`, obok wizji z tych samych kamer. Próg użytkownika z 24.12 to 8/10 w każdej cesze. **Wynik: ulica nie jest jeszcze gotowa**, poprawki idą w czterech porcjach, a Brama Krakowska i reszta miasta po nich. L to jasność 0–1 z wartości sRGB.

## Noty
| Cecha | Nota | Dlaczego |
|---|---|---|
| 1. Detal elewacji | 7 | Portal, kartusz i pola sieci stoją obok wizji, ale zgaszone okna to czarne dziury (mediana L 0,03-0,06 wobec 0,21-0,23 w wizji), a różowe szyby parteru są ok. dwa razy szersze niż w wizji. |
| 2. Głębia i sylwetka | 6,5 | Relief, wykusz i karp dają głębię, ale w koi.png pali się 1 z ok. 14 okien pięter Neon Koi (drugie prawie zasłania drzewo), a na piętrach Starego Buksa 0 z 9; w wizji mniej więcej co drugie. |
| 3. Światło i mrok | 6,5 | Neony dobrze barwią ściany, ale witryny są jaśniejsze od szyldów (mediana L 0,58-0,63 wobec 0,45 w wizji), a Stary Buks świeci fioletem na całej ścianie (0,32 wobec 0,20). |
| 4. Mokra ulica i mgła | 6,5 | W ulica-zach odbicia są świetne, ale bruk w prog ma medianę L 0,11 wobec 0,26 i 13% czerni wobec 0,3%, a na odbiciach widać kropki 2 na 2. |
| 5. Kreska i barwa | 6,5 | Paleta trzyma klimat wizji, ale tusz jest prawie czarny (ok. 11% frontu kliniki ma L poniżej 16/255 wobec 0,7% w wizji) i w ostrym skrócie zamienia się w szum. |
| 6. Ozdoby nad ulicą i znaki lokalu | 6,5 | Lampiony, mural, akwarium i karp są mocne, ale brakuje pionowych szyldów (w mega wizja ma ich kilkanaście, gra dwa słabe), a NEON KOI to cienkie, blade litery (mediana L pola szyldu 0,21 wobec 0,42). |
| 7. Plan daleki i widok z góry (etap P3h) | 4,5 | Niska nota wynika z niezrobionego etapu: dachy to ciemna masa, wieże są równo ucięte nad pasem mgły L 0,34, a ich okna czyta się jak różowe kreski. |
| 8. Zieleń i mała architektura (etap P3g) | 3,5 | Niska nota wynika z niezrobionego etapu: trzy gładkie korony, przy (316; -79,9), (300,3; -76,3) i (288; -73,5), psują kadry prog, koi i zdobienia, a drzewo z liśćmi z mega wygląda dobrze. |
| Telefon (tel-*) | 5,5 | Klimat zostaje, ale lampiony to gołe kwadraty, drzewa to bryły, balustrady to pełne deski, a opaski okien świecą płaskim błękitem i fioletem. |

## Porcja 1. Okna, witryny i drzwi (M)
Szacunek: detal 7 → 8, głębia 6,5 → 8, światło 6,5 → 7,5. Pliki: `npr/toon-rooms.ts`, `npr/toon-city.ts`, `npr/toon-shops.ts`, `npr/shop-fronts.ts`, `npr/dusk-look.ts`, `npr/door-panes.ts`, `renderer/mapcity/door-models.ts`.
- Zgaszone okno: szyba z L 0,03-0,06 na 0,15-0,18, rama i szprosy na 0,25-0,32 w chłodnej szarości (w wizji ok. 0,38 przy szybie ok. 0,2). Ślemię na 0,64 wysokości i drugi szpros, czyli 6 pól zamiast 4. Jeden skośny połysk.
- Zapalone okna tylko na 14 domach fragmentu: 25-30% okien pięter i co najmniej 2 na front, sylwetka w 40% z nich. To nadal mniej niż w wizji (ok. połowy), więc mrok zostaje. Trzeba ominąć losowe gaszenie całych pięter (floorOn).
- Różowe witryny: kolor z [1; 0,42; 0,78] na ok. [0,9; 0,28; 0,66], tył pokoju ciemniejszy o 35%. Cel: mediana L 0,45, p90 najwyżej 0,60 (dziś 0,83). Najwyżej dwa różowe przęsła na dom. Zmiana koloru w LIGHTS przyciemni też odbicie i światło na ścianie, więc tę porcję mierzyć przed porcją 2.
- Szyby kliniki, SIECI i OBRĄCZEK szersze niż 2,2 m podzielić filarkiem 0,40 m z łukiem odcinkowym, wycinając otwór w shaderze pokoju. Nie robić tego bryłą: limit trójkątów 14 frontów jest już na granicy ustalonej przez użytkownika (22 500).
- Drzwi SETKA KROTEX, SREBRNA KROPLA, SIEĆ i RAMEN: zamiast gładkiego turkusu (#3fa1a9) pokój za szybą, jak w drzwiach kliniki.
- Parter Starego Buksa: dwa otwory w bursztynie, L ok. 0,45, bo lokal z szyldem ma dziś same czarne otwory.

## Porcja 2. Mokry bruk i mgła (M)
Szacunek: mokra ulica 6,5 → 8, światło +0,2. Pliki: `npr/wet-mirror.ts`, `npr/wet-mirror-pass.ts`, `npr/neon-air.ts`, `npr/weather-haze.ts`.
- Usunąć kropki 2 na 2 i kratkę na brzegach odbić. Rozstaw kropek pasuje do czterech próbek w WET_MIX_FRAGMENT: jeden ciemny piksel z połowy rozdzielczości odbija się cztery razy. Odrzucać takie próbki albo brać medianę.
- Mokry kamień bez trafienia: dim z 0,08 na 0,16. Cel w prog: mediana bruku 0,17-0,20 (dziś 0,11, wizja 0,26) i najwyżej 4% pikseli poniżej L 0,05 (dziś 13%).
- Odbicia witryn: clear z 1,45 na 1,1. Cel przed kliniką: p90 bruku 0,36-0,40 (dziś 0,47, wizja 0,33). Zacząć po porcji 1, bo ciemniejsza szyba sama osłabi odbicie.
- Czarny pas pod ścianą (przed Neon Koi L 0,05-0,09, w wizji 0,2-0,3): dodać na kamieniu rozproszone światło witryny o sile 0,25-0,35 i zaniku na 4 m, a under obniżyć z 0,45 na 0,30.
- Fugi: parametru joint nie podnosić. 0,3 to najciemniejsza dozwolona fuga, więc 0,5 by ją osłabiło. Jeśli po zmianach giną, zejść do 0,2.
- Mgła na końcu deptaka: ciepły bursztyn, światło o 20-25% mocniejsze w pasie 40-90 m, 3 słupy pary szerokości 3,4-5,2 m.

## Porcja 3. Szyldy i drobne przedmioty (M)
Szacunek: ozdoby i znaki 6,5 → 8. Pliki: `renderer/koi-sign.ts`, `renderer/koi-sign-plan.ts`, `renderer/mapcity/sign-plan.ts`, `renderer/mapcity/blade-housings.ts`, `renderer/mapcity/canyon-signs.ts`, `renderer/mapcity/neon-curtain.ts`, `renderer/mapcity/prop-civic.ts`, `tools/blender/rooms/deptak.py`, `packages/app/public/city/room-detail-deptak-props.glb`.
- 8 pionowych szyldów 0,7 × 2,4 m między kliniką a wylotem deptaka, co 8-12 m na przemian po obu stronach, środek 5-8 m nad ulicą. Ciemna skrzynka, rama neonowa 6 cm, znaki 0,45 m, pięć kolorów. Bez zabytków i miejsc pamięci. Szyldy w siatce znaków komórki trafiają do światła neonów same (signSources).
- NEON KOI, kształt fali zostaje: połowa grubości rurki z 0,039 na najwyżej 0,048 m, rdzeń z bladego #ffc4e4 na nasyconą magentę, CLOSE z 0,15 na ok. 0,35 dla poświaty na murze. Grubiej się nie da bez zmiany limitu 2% światła ściany, a wyżej niż ok. 0,55 m też nie, bo litery wejdą w parapety.
- Czerwony kształt przed RAMEN to butla gazowa z modelu rd-dp-ramen w świecącym materiale neon-red. Dać zwykły czerwony lakier i odsunąć zestaw od środka drzwi. Tak samo biała torba Ume (rd-dp-ume, win-white).
- Płotek ogródka przy RAMEN: płyta z #e9e1cf na stonowany kolor, nocą L najwyżej 0,35 (dziś ok. 0,65).
- Schować starszą tablicę, która wystaje spod RAMEN (widać tylko K i JA). Hologram 24 H odsunąć od rury i gzymsu albo zdjąć.
- Kurtyny neonów w głębi: pręt co najmniej 2 px na ekranie i dodana zieleń z magentą, bo dziś dominują turkus i lila.

## Porcja 4. Tusz, ściany i czerń (M)
Szacunek: kreska i barwa 6,5 → 8, światło (razem z porcjami 1 i 2) → 8. Pliki: `npr/line-art.ts`, `npr/painted-ink.ts`, `npr/ink-reach.ts`, `npr/neon-look.ts`, `npr/wall-paint.ts`, `npr/film-curve.ts`.
- Tusz miasta z #0b1016 na śliwkę #1c1428. Postacie zostają przy ciemnym tuszu.
- Spody gzymsów i balkonów co najmniej L 0,08-0,10, z odbitą barwą ściany, zamiast czarnych pasów 6-12 px.
- Kreska wewnętrzna rzednie, gdy linie są bliżej niż 5 px, a w ostrym skrócie zostają obrysy okien i gzymsu. Oceniać na ulica-wsch i ulica-zach oraz na krótkim filmie.
- Stary Buks i inne fioletowe domy: house.bright.violet z 1,28 na ok. 0,85. Cel: mediana pięter 0,20-0,23 (dziś 0,32, wizja 0,20), z jaśniejszymi plamami tylko przy szyldach i lampionach.
- Klinika i sąsiad powyżej 9 m ciemniejsze o ok. 25%, żeby szyld KLINIKA był środkiem kadru, jak w zaakceptowanym szkicu mroku.
- Podłoga cienia ok. L 0,06 w śliwce (#1b1630), tylko miasto. Cel: L poniżej 0,05 najwyżej 4% kadru prog bez drzewa. Udział cienia L poniżej 0,12 nie może spaść.

Do decyzji użytkownika: liczba zapalonych okien pięter (porcja 1, punkt 2; dwa zdjęcia próbne) i zamiana trzech gładkich drzew fragmentu na drzewa z liśćmi.

## Błędy znalezione przy ocenie
- POTWIERDZONY, przyczyna znaleziona: czerwony kształt przed RAMEN to butla gazowa z modelu rd-dp-ramen (tools/blender/rooms/deptak.py, funkcja ramen) w świecącym materiale neon-red. To nie hydrant ani znacznik. Stoi na osi drzwi i daje czerwoną smugę na bruku. Porcja 3.
- POTWIERDZONY: kropki 2 na 2 na odbiciach (koi x 270 y 690, ruch-ulica-1) i kratka na brzegach. W ruch-ulica-2 w tym samym miejscu kropek już nie ma, więc w ruchu będą migotać. Układ zgadza się z czterema próbkami w WET_MIX_FRAGMENT; przyczyny nie sprawdzono uruchomieniem. Porcja 2.
- POTWIERDZONY: wieże w dachy mają równo uciętą podstawę nad jasnym pasem mgły (L 0,34). Zostaje dla P3h.
- POTWIERDZONY: płaskie turkusowe pola bez wnętrza w drzwiach SETKA KROTEX, SREBRNA KROPLA, RAMEN i pod szyldem SIEĆ. Porcja 1.
- POTWIERDZONY: starsza tablica wystaje spod RAMEN, widać tylko K albo JA. Porcja 3.
- POTWIERDZONY: biały płotek ogródka jest najjaśniejszą plamą lewej części ulica-wsch, a dolny brzeg ma ząbki. Porcja 3.
- POTWIERDZONY: hologram 24 H na rogu kliniki nachodzi na rurę i gzyms i jest nieczytelny. Porcja 3.
- POTWIERDZONY, drobny: ząbkowana, przerywana kreska wzdłuż ościeży i kolumn portalu z 4 m. Sprawdzić przy porcji 4.
- POTWIERDZONY: okrągłe, twarde plamy światła latarni na gładkich koronach. Znikną razem ze starymi drzewami.
- POTWIERDZONY: dzien-prog, front Neon Koi o 13:00 ma medianę L 0,12, ciemniej niż nocą (0,19). Fragment ma też wyglądać dobrze w dzień, więc sprawdzić po porcji 4.
- CZĘŚCIOWO: deszcz. Na powiększeniu krople to cienkie kreski z ciemnymi kropkami tuszu, a nie grube czarne kreski. Drobna wada, do porcji 4 tylko jeśli wyjdzie tanio.
- CZĘŚCIOWO: tęczowe paski na rurze kliniki to zamierzone kable w okienku kanału. Z bliska są czytelne, wystarczy pokazywać je później.
- NIEROZSTRZYGNIĘTE: migotanie drobnych linii. Pomiar powtórzony (3,7% pikseli w klinice, 0,6% na ulicy), ale trzy klatki bez dopasowania ruchu tego nie dowodzą. Potrzebny krótki film.
- PRZEOCZONY: biała torba przy bramie Ume (klinika x 1235 y 635, ulica-zach x 1043 y 483) świeci jak lampa, bo ma materiał win-white. Porcja 3.
- PRZEOCZONY: na dzien-prog i dzien-ulica przechodzień niesie otwarty parasol przy ustawionej bezchmurnej pogodzie, a nocą w deszczu w tych kadrach parasoli nie widać. Sprawdzić, czy to celowe.
- PRZEOCZONY, do sprawdzenia: w ulica-wsch na brzegu muralu i ubytków tynku widać drobne pomarańczowoczerwone strzępy. Widać je na jednym powiększeniu, przyczyny nie znam.
- PRZEOCZONY: w prog poza akwarium cały parter jest ciemny: Stary Buks, żaluzja BANK POWSZEDNI i niebieski dom. W wizji świecą tam lombard, bursztynowe witryny i apteka. Porcja 1 zapala Buks.

## Czego nie robić
- Ruszać trzech okien akwarium. Użytkownik wybrał je 28.12, a obie oceny chwalą akwarium.
- Powiększać liter NEON KOI do 0,75 m ani pogrubiać rurki o 40-50%. Pierwsze wchodzi w parapety, drugie przekracza limit 2% światła ściany.
- Budować filarków, klińców i opasek z brył na 14 frontach. Test już pozwala na 22 500 trójkątów, czyli tyle, ile użytkownik dopuścił jako maksimum.
- Dawać ciemnym oknom szprosów w jasnym kolorze kamienia. W wizji rama jest stalowoszara, a jasna jest dopiero opaska wokół okna.
- Pilnować progu 13% ostrych krawędzi z oceny B. W moim pomiarze prawa ściana wizji w mega ma ok. 28%, tyle co klinika w ulica-wsch, więc liczba nie rozróżnia dobrej kreski od złej.
- Przesuwać latarni (320,1; -80,8) dla jednego kadru. Zasłania szyld tylko z tego miejsca, a z koi i ulica-wsch napis widać.
- Włączać teraz farby. Różnica w kadrze jest mała, a głównych braków nie naprawia. Decyzja należy do użytkownika po całej pełnej mocy.
- Poprawiać przed P3h i P3g dachów, wież, megabudowli na osi ulicy, ławek i donic.
- Dokładać osobnych prac dla cech 1-6: nici i łuski karpia, połać i kominy domu OBRĄCZEK, lizeny na świątyni. Zysk 0,2-0,3 każda i nie decydują o progu 8.
- Robić osobną porcję dla telefonu przed oceną fragmentu. Zmiany okien i witryn w shaderze częściowo przejdą na telefon, reszta należy do etapu z pomiarem 33 ms.
