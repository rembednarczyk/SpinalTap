# ADR-0142 C1 do C3: nowe cieniowanie postaci za ?shading=sheet
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md. ADR: docs/adr/0142-cieniowanie-arkuszowe-postaci.md (cały; „Do poprawienia względem próby”, „Etapy”, „Test przyjęcia” wiążą). Baza: main z podziałem shadera (#2237); nowe światło trafia do `npr/toon-shader-light.ts`. Użytkownik 31.12: „Dać nowe cieniowanie postaci i Seki od razu do gry”.

## Źródła
- Próba z 22.12: łatka S/gen22/cien/engine.diff (sprzed podziału pliku, przenieś ręcznie, bez przełączników próby `__cien`, `__r2` i bez poprawki Kaito) i S/gen22/cien/raport.md (sekcje „Co wymaga shadera” i „Ryzyka”).
- Obrys światłem bez szarych plam w kroku i pod pośladkami: część shaderowa S/gen22/stroj/spodnie-2/obrys-docelowe_po.diff, opis w raport.md obok.
- Wzór wyglądu: dwukolorowy cień w płaskich płatach jak na arkuszach postaci w S/gen22/cien/ (arkusz_wzor.png, jeżeli przepadł: opis w raport.md) i kadry wizji S/wizja/shots/pelna-moc-{prog,zdobienia}.png. Referencji użytkownika z /root/wzor-seki nie kopiuj do repo ani na GitHub.
- Powtarzalne kadry ze stałym czasem klatki: S/0142-c0/staly2.mjs.

## Zakres
**C1.** Parametr `?shading=sheet`; bez niego 0 różnych pikseli. Kolor tekstur sRGB tylko w nowym cieniowaniu, barwione ubrania z kolorem katalogu (różnica do 5 na kanał), dwa twarde progi, kolor cienia osobny dla skóry, ubrania, włosów i oczu, jasność poniżej bieli, światło z tyłu z jednej strony, cień miasta osobno od cienia postaci (mapy rozdzielone zawsze, także w ruchu kamery), ton powierzchni z danych modelu przy wczytaniu, mapa cienia twarzy z kanału R `occlusionTexture`.
**C2.** Cztery cele z tabeli ADR-u: twarz w cieniu dnia co najmniej 115, nocą co najmniej 80, neon różowy i turkusowy widoczny na skórze z 2 m przez istniejące `npr/figure-neon.ts` (bez drugiego mechanizmu), ciągły kontur z 2 m, cień bez skoku przy obrocie kamery. Tłum, wrogowie, policja, rekwizyty w dłoni i parasole. Mori, Kurosawa i Kaito w czarnych spodniach nie zlewają się nocą z ziemią.
**C3.** Film ok. 40 s „dziś | nowe” klatka po klatce ze stałym krokiem: chód i obrót kamery wokół Seki, wejście ze słońca w cień budynku, rozmowa w klinice, noc przy neonach w deszczu, tłum z bliska, błysk wystrzału; podpisy po polsku, do 12 MB. Koszt klatki low i high przed i po, liczba programów shaderów i czas startu.
C4 (włączenie dla gracza i nowe migawki) jest osobnym krokiem po ocenie co najmniej 7/10 w każdym punkcie: nie włączaj domyślnie.

## Kolejność i dowód
Najpierw C1 na dwóch postaciach (Seki, Mori) i arkusz, dopiero potem strojenie. Dzisiejsza Seki w main zostanie niedługo zastąpiona nową (gałąź feat/adr0132-e8s-seki): nie strój niczego pod jej jeden plik, a gdy to tanie, sprawdź też plik nowej Seki lokalnie, bez kopiowania go do gałęzi.
Kadry: Seki, Mori, Kaito, Ume, przechodzień, ganger i policjant; klinika, ulica w dzień w słońcu i w cieniu, noc przy neonach w deszczu, z 1,5, 3 i 10 m, high i low, z `look=full,elewacje,postacie` i bez parametru look.
Testy: każdy próg z obu stron, każdy plik obsady ma ton dla każdego materiału, bez wpadania w domyślny.

Zacznij od testu `packages/engine/test/toon-shader-parts.test.ts`: dopisz do listy `order` FIGURE_NEON_CLOTH_GLSL, FIGURE_NEON_MAIN_GLSL i WET_STREAKS_GLSL. Kontrola C0 pokazała, że zamiana LIGHT_RIM_GLSL z FIGURE_NEON_CLOTH_GLSL albo LIGHT_FLASH_GLSL z WET_STREAKS_GLSL przechodzi niezauważona, a pierwsza zmieniłaby neon na ubraniu.

## Kolizje
fokna (npr/{toon-city,toon-panes,toon-rooms,toon-shops,door-panes,shop-fronts}.ts), graffiti (mapcity/decal-*), seki-gra (tools/blender/characters/seki, renderer/loadout, kamizelka). `toon-shader.ts` trzymaj poniżej 450 linii.

## Wznowienie
Pierwszy autor zaczął 31.12 o 14:31 i został zatrzymany po kilku minutach na rzecz Seki. W worktree cien2 leżą jego niezacommitowane zmiany (`npr/sheet-tones.ts`, `toon-moon-shadow.ts`, `toon-shader-light.ts`, `toon-shader.ts`; kopia S/pm/cieniowanie/przerwane.diff). Przejrzyj je i zdecyduj, czy z nich korzystasz.

## Runda 4 (decyzja użytkownika 1.01: „Czwarta runda”, wąska)
Zakres to TYLKO trzy wady blokujące albo najniżej ocenione. Wszystko inne zostaje jak w rundzie 3 (kolor 8, płaty 8, telefon 8).
1. **Czarne kropki w kącikach ust** (high, 1,3-3 m; Kaito, ganger, dziewczyna, policjant, Seki): w obrębie ust i 2 cm wokół nich linia ekranowa 0%, zostaje kreska z tekstury przyciemniona do 35-40% jasności skóry. Kryterium: 0 skupisk czerni (suma RGB < 60) większych niż 2 px przy ustach na 1,3, 1,5, 2 i 3 m.
2. **Poszarpana czarna łata na skroni Moriego** i puchnąca linia włosów: styk włosy-skóra ma stałą grubość 2-3 px, najwyżej 1,3 grubości obrysu głowy, bez wypełniania wgłębień; w skroni najwyżej ok. 60 czarnych px (1280x720, 1,3 m). Oprawki okularów: najmniej 1,5 px i przerwy do 5% długości do 3 m.
3. **Za mocny różowy neon na twarzach nocą:** róż najwyżej 18% twarzy, turkus po tej samej stronie 0%, granica wygięta po kości policzkowej o 8-12% szerokości twarzy, zamiast pionu od linijki.
Nowa Seki (#2254) wchodzi do main w trakcie tej rundy: nie strój pod jej plik; gdy będzie w main, scal i pokaż ją w arkuszu.
**Warunek wejścia do gry (użytkownik):** każda cecha co najmniej 7/10 u niezależnego oceniającego, wtedy cieniowanie wchodzi bez kolejnego pytania. Gdy nie, decyzja wraca do użytkownika.
Arkusz ark4.png: DZIŚ | runda 3 | runda 4, zbliżenia ust (5 postaci), skroni i oprawek Moriego, twarzy nocą (5 postaci), plus kontrolne całe sylwetki. Bez wzorów użytkownika w arkuszu (folder jest BEZ-KOPII, tak zostaje). Nic z /root/wzor-seki do repo ani na GitHub.

## Runda 5 (decyzja użytkownika 1.01, 15:10: „Tak, zrób piątą rundę cieniowania”, wąska)
Runda 4: kolor 5, płaty 8, noc 7, kontur 6, spójność 4, ruch 7, telefon 6. Pełna ocena: `jq -c 'select(.type=="result")|.result|select(type=="object")' /root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/subagents/workflows/wf_bdd3f434-966/journal.jsonl | tail -1`. Usta, skroń Moriego, oprawki i neon na twarzach są przyjęte: nie ruszaj ich, a po zmianach potwierdź pomiarem, że nie wróciły. Zakres to TYLKO:
1. **Łyse łaty we włosach Ume** (regresja rundy 4). Najpierw ustal przyczynę: cofaj po jednym commicie z rundy 4 (02db41c78: przesunięcie głębi linii włosów w `npr/outline.ts`; 78a822fd6: `fringe-shade.ts`, `head-form.ts`) i zapisz, który daje łaty. Kryterium: 0 px skóry wewnątrz fryzury z przodu, boku, tyłu i góry, high i low, 1,3-10 m, u KAŻDEJ postaci z włosami (obejrzyj całą obsadę i cztery postacie tłumu, nie samą Ume), przy czym skroń Moriego dalej bez czarnej łaty.
2. **Kolor nowej Seki:** `paint.film` w jej pliku rozjaśnia tekstury pod dzisiejszy shader, więc przy `sheet` jest wyprana. Przy `?shading=sheet` ma być jak na jej wzorze: włosy w cieniu dnia do 10 na kanał od (44,51,70), nasycenie co najmniej 0,35, klamra i pomarańcz nasycenie co najmniej 0,8, kurtka fioletowa, nie szara. Dzisiejszy wygląd (bez `sheet`) bit w bit bez zmian. Sprawdź, którzy inni z obsady mają pliki po tej samej krzywej (Mori z generatora), i nie zmień ich przyjętych kolorów bez potrzeby. Ubrania z ekwipunku na Seki i wersja KTX2 mają dawać ten sam kolor.
3. **Czarne strzępy za uchem i na karku Kaito:** 0 skupisk czerni większych niż 2 px wewnątrz włosów, 1,3-3 m, także przy pochylonej głowie. Przy okazji czarne zacieki na szelkach i plakietce Ume: 0 skupisk większych niż 4 px na płaskim materiale.
Drobne, tylko jeśli wyjdą same z tych poprawek: kreska na styku włosów ze skórą u Moriego 1,5-2 px w ciemniejszym tonie włosów; turkusowe paski na szyi Seki nocą.
**Main:** przed pracą scal origin/main. Seki ma od #2262 węższe biodra i nowy plik `seki.vrm`; zdjęcia rób z niego.
Arkusz ark5.png: DZIŚ | runda 4 | runda 5; rzędy: Ume z czterech stron, Seki dzień, cień, klinika i noc (high i low), Kaito zza ucha, kontrolnie usta pięciu postaci, skroń Moriego i twarze nocą, na końcu cała obsada w szeregu. Film „dziś | nowe” tylko z ujęć, w których widać Seki albo Ume. Bez wzorów użytkownika w arkuszu.
**Warunek wejścia bez zmian:** każda cecha co najmniej 7/10. **Dysk:** masz ok. 2 GB; stare dist-r3, dist-r4, z5, f1, k1, ci1, f3, film3 i fin w pm/cieniowanie możesz usunąć pełną ścieżką.
