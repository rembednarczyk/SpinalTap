# Projekt: triki z dużych gier dla tłumu z generatora (22.12)

Zakres: jak duże gry robią wielu różnych przechodniów i co z tego bierzemy. Bez Blendera, przeglądarki i testów, więc **żadna liczba wydajności dla naszej gry nie jest tu pomiarem**. Oznaczenia: **[fakt]** ma źródło albo plik z linią, **[obliczone]** wynika z podanego wzoru, **[propozycja]** to mój wybór do sprawdzenia próbą.

## 1. Wniosek w skrócie
1. Duże gry robią to samo w trzech krokach: osoba składa się z części według przepisu, w pełnej wersji żyje tylko najbliżej, a dalej stoi tańsza wersja z limitem sztuk. Nikt ze znalezionych źródeł nie rysuje całego tłumu w pełnej jakości.
2. **[propozycja]** Dla nas: jeden wspólny atlas z paletą, trzy wersje tej samej osoby (A pełna, B średnia, C lekka), a wersje B i C w dwóch wspólnych siatkach, których pozy siedzą w **jednej teksturze kości liczonej na CPU**. To zmiana wobec dzisiejszego tłumu mniejsza, niż wygląda: wspólna siatka już jest.
3. **Dwóch popularnych trików na start nie biorę.** Animacja wypieczona do tekstury (VAT) w Babylonie nie miesza ruchów i skacze między klatkami. Impostor przy kilkudziesięciu osobach oszczędza mało trójkątów, a kosztuje pamięć, której telefon nie ma (rozdział 6).
4. Różnorodność najtaniej kupuje się na głowie i górze tułowia: dodatki na głowie, kolor i rysunek góry, tekstura twarzy. Sam kształt twarzy daje mniej (badanie W2). To dobra wiadomość dla modyfikacji: oprawa oka, ucho z portami i kark leżą dokładnie tam, gdzie ludzie patrzą.
5. **Najwęższe miejsce to telefon:** zostało ok. 41 tys. trójkątów i od 7 do 22 wywołań (zależnie od pomiaru) do limitu sceny `phone-low` (rozdział 3).

## 2. Liczby w briefie są starsze od kodu
Brief podaje do 12, 8 i 4 mieszkańców na kafel i rysowanie do 60 m. To wartości z ADR-0041, podniesione w ADR-0050.

| | brief | dziś w kodzie | gdzie |
|---|---|---|---|
| limit mieszkańców na chunk: high / medium / low | 12 / 8 / 4 | **32 / 18 / 6** | `packages/sim/src/content/crowd.ts:30` |
| zasięg rysowania tłumu | 60 m | **90 / 70 / 40 m** | `packages/engine/src/renderer/babylon-renderer.ts:100` |
| osób naraz w świecie | ok. 40 | 55 na Placu Zamkowym o 17:00 (`high`) | `docs/adr/archiwum/0050-zywe-ulice-meble-tlum-ruch.md:77` |

60 m to zasięg postaci nazwanych (`character-lod.ts:6`). Projekt niżej liczy na dzisiejsze liczby z kodu i liczby mieszkańców nie zmniejsza.

## 3. Od czego startujemy
- **[fakt]** Tłum to jedna siatka z obrysem, bez cienia księżyca (`crowd-views.ts:43-44`, `:224`). Figura ma 344–380 trójkątów i 522–550 wierzchołków, z dodatkami do 512 i 834 (`katalog/pomiar/figura.mjs`, wzory przepisane z `crowd-puppet.ts`).
- **[fakt]** Pozy liczy CPU dla każdego wierzchołka i co klatkę wysyła wszystkie pozycje i normalne (`crowd-views.ts:147-148`). **[obliczone]** 40 osób × 540 wierzchołków × 24 B = ok. 506 KB na klatkę. Tego sposobu nie da się przenieść na osoby po 5 tys. trójkątów.
- **[fakt]** Symulacja dodaje i zabiera ludzi tylko poza wzrokiem gracza (`crowd-system.ts:94`, `:98`), a wygląd zależy od ziarna, chunka i numeru (`world/crowd.ts:152-153`). Połowa reżyserii już działa. Wyjątek: świeżo wczytany chunk przychodzi z tłumem bez tego sprawdzenia (`fresh`).
- **[fakt]** `toon-shader.ts` obsługuje kości i instancje (linie 38–39 i 54–55), ale nie ma wstawki `bakedVertexAnimation`. Obrys Babylona 9.32 ją ma (`outline.vertex.js:51`).
- **[fakt]** Budżet telefonu (`tools/perf-budgets.json`, `phone-low`): limit 239 wywołań i 1,47 mln trójkątów; zapisane pomiary to 1,429 mln trójkątów (17.12) i, z innego, wcześniejszego dnia, 217 wywołań. **[obliczone]** Zostaje ok. 41 tys. trójkątów i ok. 22 wywołania. Zapas wywołań jest niepewny: w tabeli ADR-0050 ta sama scena miała 232 wywołania, czyli 7 wolnych. Oba pomiary trzeba powtórzyć przed próbą.
- **[fakt]** Pamięć: limit telefonu 100 MiB, a komplet obsady 512 px zajmie 90,0 MiB (ADR-0076, tabela etapów). Kod jest jeszcze przy limicie w plikach (`npr/quality.ts:58`).

**Ile pikseli ma człowiek 1,7 m [obliczone, kamera 80° w poziomie, `camera-rig.ts:26`]:**

| odległość | 1280 px (PC) | 1920 px (PC) | 1200 px (telefon 800 × gęstość 1,5, `stage.ts:19`) |
|---|---|---|---|
| 3 m | 432 | 648 | 405 |
| 8 m | 162 | 243 | 152 |
| 15 m | 86 | 130 | 81 |
| 25 m | 52 | 78 | 49 |
| 40 m | 32 | 49 | 30 |
| 90 m | 14 | 22 | poza zasięgiem |

## 4. Co robią inni: źródła i liczby
Siła źródła: **S** studio albo producent silnika, **R** relacja prasowa z wystąpienia, **B** badanie, **M** dokumentacja społeczności modderów (opis plików gry z zewnątrz, bez potwierdzenia studia).

### Cyberpunk 2077
- **C1 [S]** Slajdy Charlesa Tremblaya, GDC 2024, „Anatomy of a frame in Cyberpunk 2077: Phantom Liberty”: instancje animacji dla dużego **stojącego** tłumu; brak aktualizacji animacji osób zasłoniętych, z wyjątkiem bliższych niż 5 m od gracza; strumień animacji w 40 MB przy 3–4 tys. animacji; osobny system dla postaci złożonych i prostych. https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Tremblay_Charles_Anatomy_of_a.pdf
- **C2 [S]** Artykuł Adobe z dyrektorem technicznym grafiki CD Projekt RED: prawie wszystkie modele używają warstw: wspólne szablony materiałów, rzadka maska obiektu, barwienie warstw. Podany powód: osobne tekstury nie mieściły się w pamięci żadnego rozsądnego sprzętu. https://www.adobe.com/products/substance3d/magazine/cyberpunk-2077-a-world-full-of-substance.html
- **C3 [M]** Materiał miesza do 20 warstw. https://wiki.redmodding.org/cyberpunk-2077-modding/for-mod-creators-theory/materials/multilayered
- **C4 [M]** Wygląd NPC to lista składników; losuje się go kilkoma drogami, w przykładzie z 9 gotowych wersji jednego typu. https://wiki.redmodding.org/cyberpunk-2077-modding/for-mod-creators-theory/files-and-what-they-do/file-formats/appearance-.app-files Daleko zamiast składników stoi jedna siatka z wypieczonymi teksturami. https://wiki.redmodding.org/cyberpunk-2077-modding/for-mod-creators-theory/files-and-what-they-do/file-formats/appearance-.app-files/proxy-appearances
- **C5 [M]** Cień rzuca osobna, niewidoczna, prostsza siatka. https://wiki.redmodding.org/cyberpunk-2077-modding/for-mod-creators-theory/files-and-what-they-do/file-formats/3d-objects-.mesh-files/meshes-shadows-and-shadow-meshes
- **C6 [M]** Ubrania mają kolejność warstw (koszula 70, kurtka 120), a silnik ściska to, co pod spodem. **Działa to tylko na ubraniach gracza, u NPC nie.** https://wiki.redmodding.org/cyberpunk-2077-modding/for-mod-creators-theory/3d-modelling/garment-support-how-does-it-work Zasłonięte kawałki siatek wyłącza maska. https://wiki.redmodding.org/cyberpunk-2077-modding/for-mod-creators-theory/files-and-what-they-do/file-formats/3d-objects-.mesh-files/submeshes-materials-and-chunks
- **C7 [M]** Pule wyglądów tłumu zapisane są w plikach społeczności miejsca. https://wiki.redmodding.org/cyberpunk-2077-modding/for-mod-creators-theory/files-and-what-they-do/crowds-random-npcs
- **C8 [S]** Lista zmian 1.5: tryb dla dysku HDD przyspiesza ładowanie i ruch tłumu „kosztem różnorodności tłumu”; tłum zróżnicowany w dzień i w nocy; poprawione znikanie. https://www.cyberpunk.net/en/news/41435/patch-1-5-next-generation-update-list-of-changes
- **C9 [R]** Lista zmian 1.3 opisuje naprawę błędu: wygląd NPC losował się na nowo po odwróceniu wzroku. https://mp1st.com/news/cyberpunk-2077-update-1-30-patch-notes-detail-long-list-of-fixes

### Assassin's Creed Unity
- **A1 [R]** Relacja z GDC 2015 (F. Cournoyer), trzy wersje. https://game.watch.impress.co.jp/docs/news/20150307_691715.html Opis sesji: https://www.gdcvault.com/play/1022141/Massive-Crowd-on-Assassin-s

| wersja | odległość | wielokąty | kości | wygląd | czas procesora |
|---|---|---|---|---|---|
| pełna, najwyżej 40 | do 12 m | do 20 000 | 300 | dowolne połączenia | 0,5–5 ms |
| pośrednia | 12–40 m | „wystarczająco dużo” | brak danych | brak danych | < 150 µs |
| lekka | od 40 m | ok. 2000 (w porównaniu do 1700) | 11, dłonie nieruchome | 29 wzorów podmiany | < 25 µs |

### Hitman
- **H1 [S]** Slajdy o „Hitman 2” u Intela: 1700 osób na poziom, do 700 na ekranie (na 8 rdzeniach do 1400). Symulacja co klatkę, animacja asynchronicznie, rozłożona na kilka klatek. Wersje przy 7, 15 i 22 m, najwyżej 25, 75 i 300 sztuk. Pula 30 (do 90) pełnych NPC, w których zamienia się osoba z tłumu, gdy trzeba. https://www.intel.com/content/dam/develop/external/us/en/documents/06-create-a-scalable-and-destructible-world-in-hitman2-807276.pdf

### Watch Dogs
- **D1 [R]** „Legion”, GDC 2021 (C. Dragert): profil ma 19 kategorii, wybór jednej zawęża resztę w obie strony, zawód steruje ubraniem, zgodności to tablice bitów. Pełne osoby są tylko w kręgu wokół gracza, a szczegóły dogrywają się, gdy gracz na kogoś spojrzy. **Pułapka:** ok. 30% młodych londyńczyków wychodziło piłkarzami, dopóki nie poprawiono udziałów. https://www.4gamer.net/games/464/G046433/20210726074/
- **D2 [S]** Ubisoft o tym samym systemie: generowanie wymaga „ogromnego strojenia”. https://news.ubisoft.com/en-ca/article/4po3S9Pwp1YcgBmGPmQxAh/watch-dogs-legion-the-tools-that-built-london

### Spider-Man i inne
- **P1 [S]** 3Lateral: twarze NPC w „Marvel's Spider-Man” projektowano parametrycznie narzędziem Gene Splicer. https://www.3lateral.com/portfolio/marvels-spider-man Liczb o przechodniach nie znalazłem; wystąpienia w GDC Vault nie obejrzałem.
- **P2 [S]** City Sample (Unreal): najbliżej pełne postacie, dalej siatki z animacją wierzchołków zrobione z tych samych postaci. https://dev.epicgames.com/documentation/en-us/unreal-engine/city-sample-project-unreal-engine-demonstration
- **P3 [S]** MetaHuman Crowds: osoba z 9 miejsc (głowa, włosy, góra, dół, buty i dalsze) plus kolor włosów i odcień ubrań; przykład 10 pełnych osób blisko i setki lekkich daleko; przesunięte fazy, żeby nikt nie szedł w takt; limit osób mieszających ruchy. https://dev.epicgames.com/documentation/metahuman/create-metahuman-crowds-in-unreal-engine
- **P4 [S]** Mass (Unreal): inne progi odległości dla osób w kadrze i poza nim, limit sztuk na wersję, zmienna częstość obliczeń. https://dev.epicgames.com/documentation/en-us/unreal-engine/overview-of-mass-gameplay-in-unreal-engine
- **P5 [S]** Scalanie modułów w jedną siatkę: 50 osób po 3 części to 50 wywołań zamiast 150. Cena: wysoki koszt jednorazowy, potrzebny wspólny atlas, **kształty mimiki nie przechodzą**. https://dev.epicgames.com/documentation/en-us/unreal-engine/working-with-modular-characters-in-unreal-engine
- **P6 [S]** GPU Gems 3, rozdz. 2 (NVIDIA): 9547 postaci, ok. 34 kl./s na GeForce 8800 GTX, 160 wywołań zamiast 59 726; macierze kości w teksturze; kolor osoby nakładany tam, gdzie maska pozwala. https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-2-animated-crowd-rendering
- **P7 [S]** Mafia II, GDC Europe 2010 (J. Kratochvil): opis sesji mówi o algorytmach pojawiania się i znikania przechodniów. Treści nie widziałem. https://gdcvault.com/play/1013728/Living-City-in-Mafia

### Kreska i toon
- **K1 [S]** Arc System Works: grubość kreski w kanale alfa koloru wierzchołka (0 brak, 0,5 zwykła, 1 podwójna); szerokość rośnie z odległością razy tan(FOV/2); na twarzy 1–3 mm w zbliżeniu i 7–10 mm w planie dalekim. https://www.docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng
- **K2 [S]** Unity Toon Shader: dwie odległości, przy bliższej pełna kreska, przy dalszej znika. https://docs.unity3d.com/Packages/com.unity.toonshader@0.13/manual/Outline.html

### Badania nad tym, co widać
- **W1 [B]** McDonnell i in. 2008: powtórzony wygląd widać łatwiej niż powtórzony ruch; kopie maskuje kolor, obrót i ruch. https://research.gold.ac.uk/id/eprint/15203 (praca z W4 streszcza to odwrotnie, więc pilnujemy obu)
- **W2 [B]** McDonnell i in. 2009: wzrok pada najpierw na głowę i górę tułowia. Dodatki na głowie, tekstura góry i tekstura twarzy działają równie dobrze, zmiana kształtu twarzy słabiej. Wybiórcza zmiana koloru działa tak samo jak pełna. https://www.tara.tcd.ie/items/9ffa2d7e-2a7a-4da5-8082-071b60ca0471
- **W3 [B]** Sun i O'Sullivan 2026: siatka wygrywa blisko, impostor jest najtańszy daleko, ale wymaga dużych atlasów i słabo miesza ruch. Jedna postać i jeden ruch, więc wynik tylko orientacyjny. https://arxiv.org/pdf/2510.20558v2
- **W4 [B]** Przegląd w pracy z 2024: trzy różne chody, przesunięte w fazie i równo rozdzielone, wystarczyły, by tłum wydawał się w pełni różny. https://arxiv.org/pdf/2412.16151v1

### Babylon
- **N1 [S]** VAT: brak mieszania ruchów i brak przejścia między klatkami. https://doc.babylonjs.com/features/featuresDeepDive/animation/baked_texture_animations Kod 9.32 to potwierdza (`bakedVertexAnimation.js`: `floor(VATFrameNum)`).
- **N2 [S]** Cienkie instancje: rysują się wszystkie albo żadna, zmiana ich liczby jest droga. https://doc.babylonjs.com/features/featuresDeepDive/mesh/copies/thinInstances

**Czego nie znalazłem:** wystąpienia o tłumie z Digital Dragons; oficjalnego opisu składania przechodniów w „Cyberpunku 2077” (jest C4, źródło społeczności); liczby wierzchołków ani limitów osób w tej grze. Nie wolno więc pisać „jak w Cyberpunku” przy progach odległości, limitach i liczbach trójkątów.

## 5. Wybrane 11 technik
Wszystkie wartości dla naszej gry to **[propozycja]**. „Telefon” oznacza WebGL2, profil `low`.

### T1. Osoba z przepisu: moduły na wspólnym szkielecie
Wzorzec: C4, P3, D1. Przepis to kilkanaście numerów: ciało, głowa, włosy, zarost, góra spodnia, góra wierzchnia, dół, buty, dodatek na głowie, do trzech modyfikacji z poziomem, wiersz palety, chód. Generator wydaje moduły, gra je łączy.
- Każdy moduł wychodzi od razu w trzech wersjach (A, B, C), więc osoba nie gubi modyfikacji z daleka.
- Warstwy ubrań rozwiązuje **generator, z góry**: każde ubranie ma numer warstwy, obrys na każdym ciele bazowym i listę trójkątów ciała do ukrycia. Tak samo proteza ukrywa odciętą kończynę. Wzorem jest C6, a powodem to, że nawet tam ściskanie warstw nie obejmuje NPC.
- Ciał bazowych 6. Wzrost to skala całej osoby w wąskim zakresie, bo proporcje siedzą w ciele bazowym.
- **Babylon i telefon:** tak. **Toon:** tak; normalne na styku modułów muszą być wspólne, inaczej próg cienia pokaże szew na szyi i nadgarstku.

### T2. Jeden atlas i paleta zamiast tekstur na osobę
Wzorzec: C2 (szablon, maska, odcień) i P6 (kolor przez maskę).
- Atlas trzyma w R jasność i rysunek, w G maskę drugiego koloru, w B stałe zacienienie, w A świecenie albo wycięcie. Numer strefy (skóra, włosy, góra, dół, metal, akcent) jest w **wierzchołku**, bo numer zapisany w teksturze psuje się przy filtrowaniu i mipmapach.
- Paleta: 32 kolory × 256 wierszy = 32 KB. Jedna osoba to jeden wiersz.
- **[obliczone]** Atlas RGBA8 z mipmapami: 1024 px 5,3 MiB, 2048 px 21,3 MiB. Na telefonie do limitu zostanie ok. 10 MiB, więc 1024 px na wszystko i 512 × 1024 na twarze (2,7 MiB), razem ok. 8 MiB. Kompresji KTX2 w kodzie nie ma; to późniejsza rezerwa.
- **Toon:** dobrze pasuje, płaski kolor znosi paletę lepiej niż fotorealizm. Ton powierzchni z ADR-0142 (skóra, ubranie, włosy, oko) wynika z tej samej strefy.

### T3. Pieniądze na głowę i górę tułowia
Wzorzec: W2, P1. Kolejność wydatków: dodatek na głowie i modyfikacja głowy, włosy, tekstura twarzy (makijaż, zarost, szwy, wiek), kolor i nadruk góry, sylwetka góry, dopiero potem nowe kształty głów. Na start 12 głów × 4 tekstury twarzy × 16 fryzur. Doły i buty: mało krojów, dużo kolorów.
- Wzorów nóg nie trzeba mnożyć, ale proteza nogi musi mieć wyraźną sylwetkę albo krótką nogawkę, bo tam wzrok pada rzadziej.
- **Telefon i toon:** tak, to dobór treści bez kosztu w klatce.

### T4. Trzy wersje tej samej osoby, z limitem sztuk
Wzorzec: A1, H1, C4, P2.

| wersja | odległość | najwyżej: komputer / telefon | trójkąty: komputer / telefon | kości | co ma |
|---|---|---|---|---|---|
| A pełna | wejście 8 m, wyjście 10 m; telefon 5 i 6,5 m | 6 / 2 | do 20 000 (z ręką 24 000) / 10 000 | pełny szkielet | mimika, palce, sprężyny, cień |
| B średnia | do 25 m; telefon do 20 m | 24 / 6 | 5000 / 2500 | ok. 24 + kości protezy | ta sama głowa, włosy, strój, bryła modyfikacji |
| C lekka | do końca zasięgu | reszta | 1200 / 700 | ok. 14 | sylwetka, kolory, duża modyfikacja |

- **[obliczone]** Telefon, 15 osób w zasięgu: 2 × 10 000 + 6 × 2500 + 7 × 700 = ok. 40 tys. trójkątów. Dzisiejsza figura oddaje ok. 6 tys., więc mieści się w zapasie 41 tys. **bez luzu**. Jeśli świeży pomiar da mniej, pierwsza schodzi wersja A telefonu do 7000. Liczba osób zostaje.
- **[obliczone]** Komputer, 60 osób: 6 × 20 000 + 24 × 5000 + 30 × 1200 = ok. 276 tys. na przebieg. Obrys, linie z bufora i cień dokładają swoje przebiegi.
- **Próg jest w pikselach, a metry z niego wynikają.** Błąd sylwetki ma być poniżej 1 px w chwili zmiany. W 1920 px daje to 7 mm przy 8 m i 22 mm przy 25 m; w 1280 px 10 i 33 mm. Celowanie i tryb zdjęć zwężają kadr, więc wersję wybiera wielkość na ekranie z aktualnym polem widzenia.
- Pierwszeństwo do A: środek kadru, potem osoba, z którą gracz rozmawia albo na nią celuje, potem odległość. Poza kadrem próg jest ostrzejszy (P4).
- **Toon:** normalne wersji B i C przenosi generator z wersji A. Bez tego przy zmianie przeskakuje granica cienia, a to widać bardziej niż zmianę sylwetki.
- Zmiana: przy błędzie poniżej 1 px w jednej klatce. Zapas to przenikanie kropkami przez 0,2 s; mechanizm jest w `body-dither.ts`, ale działa na siatkę, więc we wspólnej siatce trzeba dodać wartość na osobę.

### T5. Dwie wspólne siatki i jedna tekstura kości
Własne złożenie znanych części: P6 (kości w teksturze) i nasz dzisiejszy tłum w jednej siatce. Żadnej grze go nie przypisuję.
- Jedna siatka dla wersji B i jedna dla C, podzielone na stałe miejsca. Osoba dostaje miejsce, jej wierzchołki wpisuje się **raz**, a numery kości przesuwa o numer miejsca.
- Co klatkę idą tylko macierze. **[obliczone]** 25 kości × 64 B = 1600 B na osobę: 40 osób to 63 KB zamiast dzisiejszych 506 KB, 100 osób to 156 KB.
- Pozy liczy dalej CPU, więc zostają obecne aktywności, kulenie, parasol, płynne przejścia i stopy na ziemi (`crowd-pose.ts`). To główny powód wyboru zamiast VAT.
- **Babylon:** szkielet zapisuje macierze do tekstury zmiennoprzecinkowej i sam łamie ją na wiersze, gdy przekroczy limit szerokości (`Bones/skeleton.js`, `_computeTextureSize`); `boneSampler` czytają toon i obrys. **Do sprawdzenia w próbie:** czy wystarczy jeden `Skeleton` z ok. 1000 kości, czy lepiej własna tekstura; jego domyślny przelicznik chodzi po wszystkich kościach w JS.
- **Wywołania:** 2 siatki × przebiegi zamiast 1. Na telefonie (kolor i obrys) to +2, a dwie osoby A po 2 materiały to kolejne 8. Razem ok. 10 z wolnych ok. 22 (jeśli świeży pomiar da tylko 7, osoby A na telefonie dostają jeden materiał: +4, razem 6, prawie bez zapasu). Pięć materiałów na osobę A na telefonie by się nie zmieściło: 20 + 2.
- **Pułapka licznika:** budżet trójkątów liczy indeksy siatki, więc puste miejsca też się liczą. Zajęte miejsca trzymamy na początku siatki i rysujemy tylko ich zakres.

### T6. Awans na pełną osobę z puli
Wzorzec: H1 (pula 30–90), A1 (najwyżej 40). Osoba A to miejsce w puli: własny szkielet, mimika, sprężyny, rozmowa, reakcja na potrącenie. Pula 6 na komputerze i 2 na telefonie, osobno od postaci nazwanych.
- Awans przejmuje fazę kroku i pozę z wersji B, więc noga nie przeskakuje.
- Mimika zostaje na osobnej siatce twarzy, bo scalanie gubi kształty (P5; dla Babylona sprawdzić `MergeMeshes`).
- Awans najwyżej jeden na klatkę, najlepiej 0,5 s przed progiem według kierunku ruchu gracza.
- Wersja potrąconej osoby (ADR-0118) musi brać ten sam przepis.

### T7. Mało chodów, dużo rozjechania
Wzorzec: W4, P3, H1, C1.
- Trzy chody na budowę ciała to minimum z badania. Na start 6: sprężysty, zmęczony, pewny, ostrożny, starszy, z ładunkiem. Każda osoba ma własną fazę, tempo ±8% i drobne przesunięcie pochylenia i ramion. Sąsiad nie dostaje tego samego chodu.
- Noga z protezy chodzi równo i sprawnie. Kulenie jako znak protezy odpada (zasada z briefu).
- Częstość póz: A co klatkę; B co klatkę na komputerze i co drugą na telefonie; C 15 razy na sekundę z płynnym przejściem. Bez przejścia rzadkie klatki wyglądają jak zacięcie.
- Zasłonięci przez budynek bliżej niż 5 m dalej liczą pozę, dalsi nie (C1). U nas: jeden promień na osobę po obrysach budynków co kilkanaście klatek, po kilka osób na klatkę.
- **Telefon i toon:** tak.

### T8. Kreska, cień i ruch luźnych części według odległości
Wzorzec: K1, K2, C5.
- **[obliczone]** Dzisiejszy obrys modeli ma 6 mm: 1,5 px przy 3 m, 0,46 px przy 10 m i 0,18 px przy 25 m (1280 px). Kreska cieńsza od piksela migocze. Figury tłumu mają 18 mm (`outline.ts:4`), czyli trzy razy grubiej: przy zamianie figury na model skok kreski byłby widoczny od razu.
- Szerokość w pikselach: 1,3 px do 6 m, 1 px do 15 m, zanik do zera między 25 a 35 m; najwyżej 10 mm w metrach. Alfa wierzchołka ścienia kreskę na włosach, palcach i drobnych częściach protez.
- Babylon ma jedną szerokość obrysu na siatkę. Na początek osobna wartość dla B i C. Dopiero gdy film pokaże różnicę między 8 a 25 m, własny przebieg obrysu z szerokością na osobę.
- Cień: A rzuca cień z siatki wersji B, a B z siatki C; dalsi mają miękką plamę pod stopami. Dziś tłum nie rzuca cienia wcale, więc to dodatek i wchodzi po pomiarze.
- Sprężyny, tkanki miękkie i kable tylko w A.

### T9. Kto tu pasuje: tabele zgodności i test rozkładu
Wzorzec: D1, C7. Miejsce i godzina wybierają zawód, zawód zawęża strój, zamożność i modyfikacje, a tablice bitów trzymają zakazane połączenia. Poziom modyfikacji, ubranie i postawa schodzą z jednej liczby zamożności, z małym odchyleniem (ktoś po awansie nosi jeszcze starą rękę).
- **Test, który bierzemy z cudzej wpadki:** 10 000 osób z ziaren, histogram zawodów, wieku, poziomów i braku wszczepu na dzielnicę i porę, każdy udział ma dolną i górną granicę. Bez niego wyjdzie nasza wersja „30% piłkarzy”.
- Wiek poniżej 18 lat odcina modyfikacje w tabeli, przed losowaniem.
- Wygląd z osobnego strumienia obok `crowd-look`; zapis i złoty hash bez zmian.

### T10. Bez sobowtórów i bez podmiany na oczach
Wzorzec: W1, C9, C8, P7 oraz nasza reguła `watched`.
- Zakaz powtórki liczy się **z góry, bez pamiętania sąsiadów**: połączenia (głowa, włosy, góra) idą z potasowanej talii, więc w jednym chunku żadne się nie powtarza. Chunki malujemy jak mapę w cztery kolory, każdy kolor ma swoją ćwiartkę puli, więc sąsiednie chunki też się nie powtórzą. Przy 32 osobach na chunk potrzeba co najmniej 128 połączeń; 12 głów × 16 fryzur daje 192, a góra resztę.
- Osoba zostaje sobą: przepis zależy tylko od ziarna, chunka i numeru, nigdy od kamery, wersji ani pamięci. Błąd z C9 jest u nas niemożliwy, dopóki tego pilnuje test.
- Opis widoku ma dziś samo `look` i `umbrella` (`core/src/ports/types.ts:219`). Talia potrzebuje chunka i numeru: albo jedno nowe pole kontraktu, albo numer przepisu policzony w `sim`. Decyduje Architekt.
- Reżyseria kadru: pula osób o mocnej sylwetce trafia na stałe miejsca przy trasach (kolejka, ławka, wejście). To wybór miejsca w danych; losowanie „pod kamerę” odpada, bo łamie poprzedni punkt.
- Świeżo wczytany chunk ma tłum od razu. Jeśli film pokaże pojawianie się ludzi z bliska, osoby świeżego chunka wchodzą kolejno, od najdalszych.

### T11. Składanie z wyprzedzeniem i budżet różnorodności
Wzorzec: C8, D1, P5.
- Osoba w wersji C powstaje przy wczytaniu chunka, B przed 25 m, A przed 8 m. Jedna porcja pracy na klatkę, do 2 ms na komputerze i 3 ms na telefonie; resztę robi następna klatka. Gdy B nie jest gotowa, stoi C. Nigdy pusta sylwetka.
- Gotowe osoby trzyma pamięć podręczna według przepisu (LRU), a moduły wczytuje dzielnica po dzielnicy.
- **Zawór na słaby sprzęt:** najpierw mniej różnych modułów w pamięci, potem mniej sztuk w A, potem krótszy zasięg B. Liczba mieszkańców ostatnia i tylko po pytaniu do użytkownika. W C8 studio wybrało tak samo: na wolnym dysku oddało różnorodność, a ruch tłumu zostawiło.

## 6. Czego nie brać teraz

| Technika | Powód | Kiedy wrócić |
|---|---|---|
| VAT (P2, N1) | brak mieszania i płynnych klatek w Babylonie; nasz shader wymaga dopisania; przy ok. 60 osobach macierze liczone na CPU ważą 63–156 KB i dają pełną swobodę ruchu | setki stojących osób, np. koncert albo protest (jak w C1) |
| Impostory (W3) | **[obliczone]** 30 osób C to 36 tys. trójkątów, a obrazy 8 stron × 8 faz × 32 × 64 px to 0,5 MiB na osobę, czyli ok. 15 MiB, drugie tyle z mapą normalnych pod zmienne światło i neony; na telefonie wolne jest ok. 10 MiB; parasol i aktywność trzeba by wypiec osobno | ludzie dalej niż 90 m, w oknach, w tramwaju |
| Instancje tej samej siatki (P6, N2) | każda osoba jest inna, więc instancje modułów dałyby osobne wywołanie na moduł i widoczne szwy; rysują się wszystkie albo żadna | nie planuję |
| Ściskanie warstw ubrań w grze (C6) | liczone na wierzchołkach w JS; generator zrobi to raz | nie planuję |
| Zapytania GPU o zasłonięcie | odpowiedź spóźniona o klatki, a osoby są we wspólnej siatce | nie planuję |
| Do 20 warstw materiału (C3) | za dużo odczytów na telefonie; atlas i paleta dają to samo w toonie | bohaterowie w zbliżeniu, jeśli zabraknie detalu |

## 7. Kolejność wdrożenia [propozycja]
Każdy krok wchodzi za parametrem startu, z pomiarem przed i po w tych samych warunkach. Krok, który nie przejdzie bramki, zatrzymuje następne.

| Krok | Techniki | Co powstaje | Bramka |
|---|---|---|---|
| 0 | T4 | świeży pomiar `phone-low`, deptaku i Placu Zamkowego; 15 minut z telefonem użytkownika | znany zapas wywołań, trójkątów i czasu klatki |
| 1 | T5 | próba techniczna: 40 kopii **jednego** modelu w wersji B i C we wspólnej siatce, ruch z dzisiejszego `crowd-pose.ts`, toon i obrys | czas CPU tłumu nie wyższy niż dziś; najwyżej +2 wywołania na przebiegi telefonu; poza różni się od zwykłego szkieletu o mniej niż 1 mm |
| 2 | T2, T1 | atlas, paleta, 2 ciała, 3 głowy, 4 fryzury, 4 góry, 3 doły; generator wydaje A, B i C | bez szwu na szyi i nadgarstku w dwóch tonach; do 8 MiB na telefonie |
| 3 | T4, T6 | trzy wersje i awans | film przejścia: ocena na ślepo nie wskazuje chwili zmiany; różnica sylwetki poniżej 1 px |
| 4 | T8 | kreska i cień według odległości | brak migotania na filmie; mieści się w budżecie |
| 5 | T10, T9 | talia bez powtórek, tabele, test rozkładu | 10 000 osób: zero powtórek w chunku i w sąsiednich; udziały w granicach |
| 6 | T3, T1 | pełna biblioteka i pierwsza partia modyfikacji z katalogu | dwóch sędziów nie znajduje pary w 20 kadrach; duża modyfikacja czytelna z 10 m w wersji B |
| 7 | T7, T11 | sześć chodów, rzadsze klatki, kolejka składania, zawór | najdłuższa klatka przy wejściu na Plac Zamkowy nie rośnie o więcej niż 3 ms |
| 8 | porządki | usunięcie `crowd-puppet.ts` i figur | żadna ścieżka gry nie rysuje figury z brył, także przy braku pliku |

Krok 1 idzie pierwszy, bo rozstrzyga wykonalność i nie czeka na grafikę. Gdyby padł, zapasem jest osobna siatka na osobę z jednym materiałem: na komputerze zmieści się w wywołaniach, na telefonie (15 osób × 2 przebiegi = 30 przy wolnych ok. 22) już nie bez podniesienia limitu.

**Styk z katalogiem modyfikacji:** każda pozycja potrzebuje trzech wersji (A, B, C), listy ukrywanych trójkątów ciała, stref palety i odpowiedzi, co z niej zostaje w C. Drobiazg poniżej ok. 25 mm może w C zniknąć albo zostać plamą koloru, bo przy 25 m ma mniej niż piksel. Całej protezy, dużej bryły na głowie i kręgosłupa nie wolno zgubić.

## 8. Test wygranej
1. Film 40 s z przejścia deptakiem o 20:00 i Placem Zamkowym o 17:00, stały krok, komputer i telefon. Dwóch oceniających bez podpisów zaznacza chwile zmiany wersji i pary sobowtórów. W zestawie są dwa filmy kontrolne z celowym skokiem i celową parą: kto ich nie zauważy, tego oceny nie liczymy.
2. Ta sama scena z zamrożonym ruchem, wymuszona zmiana A na B i B na C: różnica sylwetki i granicy cienia w pikselach.
3. Odwrócenie kamery o 180° i powrót, 100 razy: każda osoba ma ten sam przepis.

## 9. Pytania i niepewności
- **Do użytkownika:** jeśli świeży pomiar telefonu nie zostawi ok. 40 tys. trójkątów, co oddajemy najpierw: szczegół osób blisko czy limit sceny? Rekomendacja: szczegół wersji A na telefonie.
- **Do Architekta:** numer chunka i osoby w opisie widoku tłumu (T10).
- Liczby osób w A, B i C oraz trójkąty są szacunkiem opartym na A1 i H1. Tamte gry działały na konsolach i komputerach, w innym stylu.
- Nie wiem, jak telefon użytkownika zniesie teksturę zmiennoprzecinkową aktualizowaną co klatkę. To pierwsza rzecz do sprawdzenia w kroku 1.
- Tłum w cieniowaniu arkuszowym (ADR-0142, etap C2) i ten projekt zmieniają te same pliki toon. Podział C0 powinien wejść wcześniej.
- Źródeł M nie da się potwierdzić u studia. Służą tu jako pomysł, żadna nasza liczba z nich nie wynika.
- Pobrane strony i slajdy leżą w `gen22/katalog-zrodla-sieciowe/` (tylko do wglądu; nie trafiają do repo ani do gry).
