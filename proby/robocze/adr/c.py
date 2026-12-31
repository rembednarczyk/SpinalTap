f=F("docs/adr/0132*.md")
f.r("Dotyczy ADR-0076 (obsada, manifest, limit pamięci)","Dotyczy ADR-0076 (obsada i manifest; limit pamięci w MiB przeszedł tu jako E13)")
f.r("do 20 000 trójkątów, 1,6 MiB, 5,3 MiB w GPU;","do 20 000 trójkątów, 1,6 MiB, 21,3 MiB w GPU (z KTX2 ok. 4–5);")
f.r("- **19.12, elementy K1–K7:**","- **19.12, elementy (dawne K1–K7, dziś bez oznaczeń, bo K1–K15 to partie katalogu):**")
f.r("wybrał twarz „Blisko dziś” (wariant 1); styl reszty obsady bez zmian.","wybrał twarz „Blisko dziś” (wariant 1); styl reszty obsady bez zmian. **Zastąpione 29.12:** nowy wzór Seki (szare oczy, bob, trzy pary portów na karku, płyta krtani), `docs/plany/seki-wzor-29-12.md`.")
f.r("Nic z niego nie jest zbudowane; trójkąty, pamięć i czytelność to rachunki.","W grze jest z niego tylko plecak; trójkąty, pamięć i czytelność pozostałych części to rachunki.")
f.r("pamięć tekstur (obsada ma 299 MiB przy limicie 300, który sami ustaliliśmy)","pamięć tekstur (E13)")
f.r("Pamięć: najpierw próba kompresji KTX2 (w rachunku ok. 75 MiB bez zmniejszania obrazu), komplet twarzy 512 px jest zapasem.","Kompresja KTX2 zmniejsza obsadę z 224 do 56 MiB (próba 23.12, ADR-0076), komplet twarzy 512 px jest zapasem.")
f.cut("- **Kolejność:** T0 (próba 46","- **Plecak w grze","- **Kolejność:** partie K0–K15 i etapy tłumu T1–T7 stoją w tabeli „Etapy”. K1 mierzy, ile trwa partia; plecak z tej partii wszedł osobno (użytkownik, G-2149).\n- **Narzędzie:** zostajemy przy samym Blenderze. Próba 3D Builds na łokciu protezy (28.12) nie dała wyraźnej wygranej (`docs/decyzje.md`).\n")
f.r("- **Tłum:** mieszkańcy z ADR-0041 to proste figury rysowane hurtem (`crowd-views.ts`), bez modeli i bez wszczepów.","- **Tłum:** mieszkańcy z ADR-0041 to dziś proste figury rysowane hurtem (`crowd-views.ts`), bez modeli i bez wszczepów; zastąpią ich osoby z generatora (T1–T7).")
f.line("- **Sprzeczność do rozstrzygnięcia poza tym ADR-em:**","- Skaner nie hakuje Ume ani Nao „przez wszczepy” (użytkownik, 23.12; pilnuje tego test, G-2026).")
f.r("- **Styk z żywą grą, bez budowy w tym ADR-ze.**","- **Styk z żywą grą (T3).**")
f.r("Wszczep na figurach tłumu zobaczymy dopiero po etapie 6 z ADR-0076 albo jako prosty kolor kończyny w `crowd-look.ts`. To osobna pozycja, tak samo jak marka wszczepu w skanerze.","Wszczepy na ludziach z tłumu przychodzą razem z tłumem z generatora. Marka wszczepu w skanerze to osobna pozycja.")
f.r("Mori wejdzie do gry dopiero w E7, więc gra jeszcze nie ma łańcuszków.","Łańcuszki są w grze od 29.12, razem z Morim (#2195).")
f.r("Szkielet i układ nerwowy dostają porty i segmenty na karku.","Porty i płytę kręgosłupa Seki ma na karku od początku gry (użytkownik, 29.12), więc montaż musi być widać inaczej. Co się wtedy zmienia, czeka na odpowiedź użytkownika (31.12); zalecenie: oczy i ręce wyraźnie, a wszczepy szkieletu i nerwów metalem i światłem części na karku.")
f.cut("E1, E2 i E2b działają","\n### Etapy\n","Gotowe: podgląd `pnpm podglad:postac`, raport liczbowy i `pnpm ocena:slepa`, głowa, ciało, ubrania, atlas i Mori w grze (`models/ripperdoc.vrm`, #2195). Brakuje protez kończyn (katalogu `tools/blender/characters/mods` jeszcze nie ma) i dalszych postaci.\n")
f.r("(zastępuje wariant 1 „Blisko dziś” z 22.12). Najpierw arkusz wzór, dziś, nowy; do gry po zgodzie użytkownika |","(zastępuje wariant 1 „Blisko dziś” z 22.12). Trwa runda 6 (użytkownik, 31.12): wydatniejszy biust i podkreślone pośladki w granicach z 22.12, wszczep szyi zintegrowany z ciałem, pozostałe wszczepy bez zmian. Do gry po zgodzie użytkownika na arkusz |")
f.r("| E8a; od szóstego pliku ADR-0076 5a |","| E8a, E13 |")
f.cut("| E9 | poziomy zamożności","| E10 |","| E9 | poziom zamożności w kartach postaci i stali bywalcy z poziomem z ręki; same części w czterech poziomach robią partie K0–K15 | M | E8a, K15 | karty, `sim/src/content/cast.ts` |\n")
f.r("| E8s, E9, E10 |","| E8s, K0 i partie z tymi częściami, E10 |")
f.r("| E5 | stały krok 1/60 s","""| E13 | limit pamięci w MiB zamiast w plikach (dawny ADR-0076 5a): `modelMiB` w profilu jakości, waga pliku w manifeście; zamyka G-585, G-590 i G-2040 | S | nic | `npr/quality.ts`, `model-memory.ts`, `character-models.ts`, `model-cast.ts`, `manifest.json` |
| K0 | szkielet katalogu: `mods/`, schemat karty, łączenie poziomów, gniazda, atlas, pomiar, wypiek L1–L3 | M | nic | `tools/blender/characters/mods/` |
| K1 | `noga-ploza`, `pokrywa-ciemienia`, `stelaz-plecowy`; część gotowa: plecak (G-2149) | M | K0 | jak K0, tak samo dalsze partie |
| K1b | `przedramie-bebnowe`, `noga-kolek`, `grzebien-chlodzacy` | M | K1 | |
| K2 | `ucho-modul`, `panel-skroni`, `wtyk-glowny` | M | K0 | |
| K2b | `antena`, `plyta-barku`, `kregoslup` | M | K2 | |
| K3 | `palce-mechaniczne`, `dlon-plytowa`, `karwasz-plytowy` | M | K0 | |
| K3b | `dlon-zebrowa`, `chwytak-trojpalczasty`, `hak-dwudzielny` | M | K3 | |
| K4 | `stopa-plytowa`, `noga-plytowa`, `noga-podporowa`, `orteza-nogi` | M | K1 | |
| K5 | `oko-soczewka`, `oko-oprawa`, `plyta-oczodolu`, `nos-filtr` | M | K2 | |
| K5b | `ucho-cewka`, `malzowina`, `krtan-glosnia`, `porty-karku` | M | K2 | |
| K6 | `szyna-skroniowa`, `pole-gniazd`, `kostka-danych` | M | K2, K5b | |
| K6b | `obrecz-szyi`, `czujnik-ramienia`, `lata-skory` | M | K5b | |
| K7 | `reka-zebrowa`, `reka-plytowa` | M | K3 | |
| K7b | `przedramie-listwowe`, `reka-robocza`, `reka-ciegnowa` | M | K7, K3b | |
| K8 | `kolano-krazkowe`, `noga-zebrowa`, `noga-schowkowa` | M | K1, K4 | |
| K9 | `gniazdo-barku`, ręce od barku | M | K7 | |
| K10 | poziom 4 z siatki ciała: `reka-powlokowa`, `noga-powlokowa` | M | K0 | |
| K11 | `klapa-mostka`, `filtr-krwi`, `chlodnica-lopatkowa` | M | K2b | |
| K11b | `listwa-ledzwiowa`, `ucho-asekuracyjne`, `uchwyt-narzedzi`, `pokrowiec` | M | K2b | |
| K12 | `reka-harmonijkowa`, noga od biodra | M | K9, K10 | |
| K13 | świecąca skóra: `sciezki`, `panel-skorny`, `tusz-reaktywny` | M | zmiana w rendererze | |
| K13b | `laska-kula` | M | poza chodu z podporą | |
| K14 | `zuchwa`, `plytki-podskorne` | M | głowa B | |
| K15 | złożenie: osiem osób z kart, wpięcie w generator | M | K1–K11b | |
| T0 (zrobione 23.12) | próba tłumu na telefonie użytkownika, wynik w „Katalog modyfikacji i tłum” | S | nic | |
| T1 | 4 głowy, 2 ciała, 6 fryzur, 6 strojów, 2–3 pozycje z K1, wersje L0–L3, atlas; cel 46 osób w pobliżu, najwyżej 10 wywołań | L | K1 | generator, `crowd-views.ts` |
| T2 | nowy tłum za parametrem startu, wszystkie czynności | L | T1 | `crowd-views.ts` |
| T3 | pełna biblioteka, zamożność, reguła sąsiedztwa | L | T2 | |
| T4 | cień, rzadsze pozy daleko, usypianie zasłoniętych | M | T2 | |
| T5 | 44 sprzedawców i 453 nieruchome figury z tej samej biblioteki | M | T3 | |
| T6 | film z przejścia ulicą, ślepa ocena, zgoda użytkownika, włączenie | S | T4, T5, E13 | |
| T7 | przechodnie, kierowcy, metro, dzieci z własnym ciałem | L | T6 | |
| E5 | stały krok 1/60 s""")
f.r("\n**Dlaczego twarz jest przed ciałem:**","""
Rozmiary partii K i etapów T to propozycja, bez pomiaru; K1 pokaże, ile trwa partia. Zakresy z `katalog.md`, sekcje 7 i 10.5.

**Nowa Seki (E8s), czeka na odpowiedź użytkownika (31.12):**
- Czy wchodzi do gry od razu po zgodzie na arkusz, czy razem z cieniowaniem z ADR-0142; zalecenie: od razu. C0 i C1 z ADR-0142 nie czekają na tę odpowiedź.
- Czy stary mundurek zostaje do wyboru (tak zapisano 22.12); zalecenie: nie, może wrócić później jako zwykłe ubranie na nowym ciele (po E11).

**Dlaczego twarz jest przed ciałem:**""")
f.r("dalsze elementy z 19.12 (K1 fryzury, K2 dłonie z chwytami, K3 ubranie warstwami, K4 mimika, K5 akcesoria i implanty, K6 buty, K7 wersje dla tła w 512 px), styl `wampiry`.","fryzury, dłonie z chwytami, mimika i akcesoria z listy z 19.12 oraz styl `wampiry`. Ubranie warstwami i buty są zrobione, a wersje dla tła 512 px zastąpiły wersje odległości L0–L3.")
f.r("| tekstura | jedna 1024 × 1024 px, 5,3 MiB w GPU, twarz co najmniej na 1/4 powierzchni | rozmiar z 19.12, pamięć policzona; podział to propozycja bez pomiaru |","| tekstura | jedna 2048 × 2048 px, 21,3 MiB w GPU z mipmapami, z KTX2 ok. 4–5 MiB | `garments/atlas.py`, zmierzone w E6 i E7 |")
f.r("| po etapie 5b ADR-0076 zostaje 13,3 MiB paczki na 8 plików; wypiek niesprawdzony |","| cel z 19.12; Mori ma 1,45 MiB (pomiar E6) |\n| limit pamięci obsady (E13) | dziś w planie 100 MiB na `low` i 300 MiB na `medium` i `high`; policzyć od nowa z plikami KTX2 i bez mipmap, których gra nie tworzy (G-2040) | przyjęte 22.12 dla kompletu 512 px, który odpadł; dziś pliki stałe z Morim 281,6 MiB, z Kurosawą 320,3 (z mipmapami) |")
f.r("- **E9:** próg z P1","""- **E13:** `model-memory.test.ts`: poniżej limitu nic nie wypada przed upływem 30 s, ponad limitem wypada najdłużej nieużywany, plik noszony nigdy. `model-release.test.ts`: suma wag z manifestu zgadza się z wymiarami tekstur do 0,1 MiB. Na `low` trzy odejścia od Kurosawy i powroty co 2 s dają jedno pobranie pliku (G-590).
- **E10, warunki z ADR-0086 U1 i U2:** hełm do 1500 trójkątów, na każdym pliku obsady żaden rysowany wierzchołek włosów ani głowy nie leży na zewnątrz w chodzie, siadzie i celowaniu, po zdjęciu włosy wracają, w widoku z oczu nie zasłania kamery; użytkownik ocenia zrzut Seki i siłacza Hebi. Kamizelka do 2500 trójkątów, 1 cm od ciała, płyty 2–3 cm, żaden wierzchołek ciała nie wychodzi przed nią w tych samych pozach. Oba bez dodatkowych siatek, tekstura 512 px, dwa przebiegi dają te same bajty. **E11 (dawne U6):** drugi krój kurtki przechodzi `garment-assets.test.ts`.
- **E9:** próg z P1""")
f.r(" Zamożność tłumu jest poza tym ADR-em.","")
f.cut("- Czy głowa B wygląda w grze","- **Poza tym ADR-em (osobne pozycje):**","- Czy zmiana liczb w karcie daje drugą, wyraźnie inną osobę: rozstrzyga E8a.\n- Do sprawdzenia przy budowie: czy pliki Seki i Kaito mieszczą się w limicie pamięci bez E13 (pomiar po E8a).\n")
f.r("miny i patrzenie na rozmówczynię, wszczepy na figurach tłumu.","miny i patrzenie na rozmówczynię.")
f.r("Kolejność: Mori, Seki, Kaito, reszta. Zastępuje decyzję","Kolejność: Mori, Seki, Kaito, reszta. Od 29.12 twarz i strój Seki idą według nowego wzoru. Zastępuje decyzję")
f.r("Szczegóły w ADR-0142; włączenie dla gracza po osobnej zgodzie.","Szczegóły w ADR-0142; włączenie po niezależnej ocenie co najmniej 7/10 w każdym punkcie, stary wygląd pod przełącznikiem (użytkownik, 23.12).")
f.r("dojrzalszy strój zamiast mundurka powstaje osobnym projektem do wyboru użytkownika.","dojrzalszy strój zamiast mundurka powstaje osobnym projektem do wyboru użytkownika. **Zastąpione 29.12:** trzy pary portów i płyta kręgosłupa od początku gry.")
f.r("Bez etapu 5a z ADR-0076 szósty własny plik nie mieści się w limicie.","Limit pamięci w MiB robi E13.")
f.r("do tego czasu każda postać dokłada 5,3 MiB.","do tego czasu każda postać dokłada 21,3 MiB, a z KTX2 ok. 4–5.")
f.w()
g=F("docs/plany/seki-wzor-29-12.md")
g.r("| biodra, 46 % | 20,8 | 21,1 | bez zmian |","| biodra, 46 % | 20,8 | 21,1 | runda 6 (31.12): podkreślone pośladki |")
g.r("Sylwetka jest bardziej wysportowana:","**Runda 6 (użytkownik, 31.12):** wydatniejszy biust i podkreślone pośladki w granicach z 22.12, a wszczep szyi ma być zintegrowany z ciałem, bez nagłego ucięcia; pozostałe wszczepy bez zmian. Sylwetka jest bardziej wysportowana:")
g.w()
