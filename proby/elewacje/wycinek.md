# Co w wycinku robi bogate elewacje

Skróty ścieżek: `kit/` = `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/src/kit/`, `pm/` = `.../wizja/src/pelna-moc/`, `gra/` = `/home/user/SpinalTap/packages/engine/src/`.

## Wniosek

1. Bogactwo bierze się z kilku dużych rzeczy: jasnej ramy wokół ciemnego okna, cienia pod balkonem i gzymsem, poszarpanej sylwetki dachu ze świecącą nadbudową i z różnic między sąsiadami. Drobny profil prawie nie dokłada obrazu.
2. Zestaw opaska, parapet, naczółek, balkon, gzyms, portal ma w wersji oszczędnej 906 trójkątów, w kicie 17 856. Zmienia tyle samo pikseli ściany: 45/37/55% wobec 44/38/56% na 5/20/60 m. Jest ok. 20 razy tańszy.
3. Cały budynek z kadrów schodzi z 28-96 tys. do ok. 0,75-2,5 tys. trójkątów (tabela budynków, wyliczenie z cen jednostkowych).
4. Sieć stiukowa daje 2-3% pikseli i z daleka czyta się jako brud. W dużej skali na niewielu domach ma sens, na każdym filarze nie.
5. Wersja oszczędna też nie zmieści się wszędzie. Według pomiaru drugiego agenta (`gra.md`, pkt 1 i 2) test miasta ma zapas 32 830 wierzchołków, a telefon ok. 41 tys. trójkątów. 906 trójkątów to ok. 1,8 tys. wierzchołków, więc zapas testu starcza na ok. 18 kamienic. Potrzebny jest krótki zasięg detalu, osobna wersja telefonu i zgoda na budżet.

Odpowiedź na pytanie użytkownika o alternatywne wersje budynków: w wycinku fronty przy placu są ułożone ręcznie (`kit/plac.js` 22-39), a z ziarna losowany jest styl pozostałych (`kit/plac.js` 62). Budynki wymyślane przez regułę trzeba w grze dopiero zbudować.

## Jak mierzyłem

Koszt kitu: licznik trójkątów wpięty w funkcje kitu, jakość high (`pomiar/licz.txt`).

Efekt: ściana próbna 9,4 x 13,8 m, 4 osie, 4 kondygnacje, z grubsza klinika. Punkt odniesienia to dzisiejszy układ gry: płaska ściana, malowane okna, kordon i dwa pasy gzymsu. Dokładałem po jednym elemencie i liczyłem, jaki procent pikseli ściany się zmienił. Własny rasteryzator 1280 x 720, poziomy kąt 80 stopni, oko 1,5 m, kreska według progów `gra/npr/line-art.ts` 31-89, cień do 28 m. Kadry: 5 m pod ścianą, 20 m skosem, 60 m wzdłuż ulicy. Pierwsza liczba: ściana w świetle księżyca, druga: ściana w cieniu i lampa. Wartość powyżej 60% przy nadbudowie wynika z pikseli nieba, które dach zasłonił.

Wynik służy do porównywania elementów między sobą; obrazu z gry nie zastępuje. Skrypty: `pomiar/oszczedne.mjs`, `raster.mjs`, `efekt.src.mjs`, wynik `efekt3.txt`, obrazy `obraz-*.png`.

## Elementy: koszt i efekt

| element (na ścianie próbnej) | kit, tr. | oszczędna, tr. | 5 m % | 20 m % | 60 m % | shader albo tekstura |
|---|---|---|---|---|---|---|
| ościeże cofnięte 20 cm, 16 otworów | 150-1186 na budynek | 204 | 11,0/7,7 | 10,2/6,3 | 25,8/23,9 | tak, robi to drugi agent w `facadeGlass`, 0 tr. |
| opaska, 12 okien | 808 | 216 (18/okno) | 6,8/6,0 | 11,3/9,9 | 26,8/26,0 | kolor tak, cień i kreska boku tylko z bryły |
| opaska z łukiem | - | 396 (33/okno) | 7,1/6,3 | 11,9/10,7 | 27,0/25,8 | zasłania rogi prostokątnego okna, bez zmiany shadera |
| parapet, 12 | 360 | 120 (10/okno) | 7,7/4,7 | 5,6/3,1 | 4,6/4,1 | słabo, wartość daje wysięg 20 cm |
| naczółek, 8 | 5900 | 156 (10 gzymsik, 29 odcinek) | 4,0/2,7 | 6,4/3,9 | 5,9/4,9 | nad wyższymi piętrami można malować |
| zwornik, 4 | 80 | 40 | 0/0 | 0,6/0,5 | 1,6/1,3 | tak |
| płycina podokienna, 12 | 384 | 24 | 2,0/1,6 | 2,7/1,4 | 2,7/1,3 | tak |
| balkon długi 4,4 m | 9656 | 170 | 8,0/5,3 | 5,5/3,5 | 7,7/6,8 | pręty tak (dziury z maski) |
| balkoniki 1,9 m, 3 szt. | 14 838 | 372 (124/szt.) | 28,1/17,0 | 8,7/5,6 | 10,6/9,9 | pręty tak |
| gzyms 3 stopnie i kroksztyny | 1002 | 114 | 0/0 | 6,3/3,6 | 6,0/5,9 | ząbki tak, wysięg nie |
| naroża boniowane | 720 | 380 | 0,9/0,8 | 2,9/2,4 | 6,3/7,5 | tak, najlepiej w całości |
| bonie parteru | 720 | 240 | 3,3/1,6 | 1,5/0,5 | 0,8/0,9 | tak, w całości |
| pilastry wielkie, 5 | 1015 | 110 (22/szt.) | 9,1/8,3 | 17,2/16,1 | 37,9/32,6 | częściowo, dziś malowane w `toon-city.ts` 77 |
| attyka lubelska 9,4 m | 3116 | 308 (33/m) | 0/0 | 8,9/6,9 | 16,5/16,0 | ślepa arkada tak, sylwetka nie |
| szczyt falisty 6 m | 954 | 112 | 0/0 | 6,9/6,3 | 12,7/12,6 | sylwetka nie |
| portal | 1941 | 130 | 26,5/22,2 | 7,8/7,0 | 11,7/11,7 | kartusz jako tekstura |
| sieć stiukowa, 9 pól | 31 640 | 0 | 2,0/2,0 | 2,6/2,6 | 2,6/2,6 | tak, w całości |
| lukarny, 3 | 636 | 51 (17/szt.) | 0/0 | 2,6/1,4 | 11,2/9,9 | nie |
| nadbudowa, skrzynia 7,4 m | 9794 | 122 | 0/0 | 16,3/10,4 | 70,2/65,5 | okna i poręcz tak |
| nadbudowa, oranżeria 7,4 m | 8294 | 186 | 0/0 | 10,6/5,9 | 62,4/55,6 | szprosy i wnętrze tak |
| wykusz, 2 kondygnacje | brak w kicie | 78 | 11,7/10,5 | 8,2/7,5 | 17,0/19,4 | gzymsy tak |

Zera na 5 m oznaczają, że element jest poza kadrem przy patrzeniu lekko w górę; gracz zobaczy go po zadarciu głowy. Portal z kitu liczony w budynku (1941), bez kartusza 67 671 i fryzu 15 680. W tym pomiarze szyby nadbudów kitu nie świecą, a w mojej wersji świecą, więc ich nocnych liczb nie należy porównywać między sobą.

Skala w pikselach na wprost: 1 m to 153 px na 5 m, 38 px na 20 m, 13 px na 60 m. Opaska 17 cm ma 26, 6,5 i 2,2 px, listwa sieci 4,5 cm ma 6,9, 1,7 i 0,6 px.

## Budynki z kadrów zdobienia, prog i mega

Kolumna kit jest zmierzona (bez sieci i kartusza z `pm/ozdoby.js`). Kolumna oszczędna to **wyliczenie** z cen jednostkowych powyżej, z zaokrągloną listą elementów.

| budynek | kit | oszczędnie | rozkład wersji oszczędnej |
|---|---|---|---|
| 130 klinika | 42 089 | **1 758** | opaska 216, parapet 120, naczółek 160, balkon 170, gzyms 114, naroża 380, attyka 310, portal 130, lukarna 17, skrzynia 66, oranżeria 75 |
| 129 RAMEN | 28 066 | **1 186** | opaska 162, parapet 90, naczółek 120, balkon 144, gzyms 96, naroża 380, szczyt 112, skrzynia 82 |
| 127 PACHINKO | 29 035 | **754** | opaska 162, naczółek 120, gzyms 93, pilaster 88, tralki paskowe 166, skrzynia 50, oranżeria 75 |
| 131 SIEĆ PLASTER | 49 436 | **1 118** | opaska 144, naczółek 160, balkon 144, gzyms 127, pilaster 110, tralki paskowe 234, lukarna 17, skrzynia 82, oranżeria 100 |
| 134 | 41 708 | **880** | opaska 180, parapet 100, naczółek 100, gzyms 144, pilaster 132, skrzynia 99, oranżeria 125 |
| 95 lombard  hotel | 80 070 | **1 712** | opaska 216, parapet 120, naczółek 160, balkon 144, gzyms 216, pilaster 176, attyka 581, skrzynia 99 |
| 97 Neon Koi | 95 977 | **2 495** | opaska 324, naczółek 360, balkon 496, gzyms 233, naroża 380, szczyt 336, lukarna 34, skrzynia 132, oranżeria 200 |
| 96 Kusuri | 40 984 | **907** | opaska 180, naczółek 200, balkon 144, gzyms 135, pilaster 132, lukarna 17, skrzynia 99 |
| 126 SETKA KROTEK | 88 060 | **1 686** | opaska 252, naczółek 280, balkon 144, gzyms 200, attyka 594, lukarna 51, skrzynia 165 |
| 111 OBRĄCZKI | 42 670 | **1 089** | opaska 72, naczółek 80, gzyms 118, naroża 380, attyka 323, skrzynia 116 |
| 161 | 46 001 | **950** | opaska 180, naczółek 200, gzyms 143, pilaster 132, szczyt 112, lukarna 51, skrzynia 132 |
| 84 Urząd Miasta | 41 272 | **2 419** | opaska 468, parapet 260, balkon 170, gzyms 355, pilaster 176, tralki paskowe 690, portal 130, lukarna 170 |

Dokładki kitu poza tabelą: klinika sieć 31 640, kartusz 67 671, fryz 15 680; Koi sieć 72 040; SETKA KROTEK 43 520; RAMEN 17 680; OBRĄCZKI 10 560. Wszystkie do zastąpienia teksturą.

Urząd Miasta (84) i kościół Św. Ducha (87, kit 22 496) to gmach i zabytek z własnym projektem; reguły kamienic nie powinny ich zmieniać. Wykusza nie ma żaden budynek kitu.

## Co niesie wrażenie, a co nie

Najwięcej za najmniej, w kolejności wdrażania:
1. Ościeże z shadera i jasna opaska z łukiem albo prosta. Okno przestaje być naklejką na każdej odległości. W kicie stiuk jest rozjaśniony wobec ściany (`pm/materialy.js` 20-21, opaska x1,40); bez tego rozjaśnienia opaska nocą znika.
2. Nadbudowa z dużymi świecącymi szybami i jednym czystym obrysem: 122-186 tr., największa zmiana sylwetki.
3. Pilastry na części domów: 110 tr. Wykluczają się z siecią stiukową na tych samych filarach.
4. Portal: 130 tr., najmocniejszy element na 5 m, gdzie gracz spędza najwięcej czasu.
5. Balkony: duży cień i ciemna koronka. Jeden długi na środku albo dwa-trzy małe.
6. Gzyms z wysięgiem 75 cm oraz attyka albo szczyt: 112-310 tr.
7. Wykusz: 78 tr., łamie płaską pierzeję jak żaden inny element.
8. Parapet: 10 tr. na okno, daje poziomy cień.
9. Lukarny: 17 tr. za sztukę, pracują dopiero z daleka.

Za darmo w shaderze: bonie parteru i naroży, ząbki, zworniki, płyciny, ślepa arkada attyki.

## Co w wycinku wygląda źle

- Sieć stiukowa w wąskich polach między oknami: kreska obrysowuje listwę z obu stron i z kilkunastu metrów zostaje szara plama (Koi w prog, prawa ściana w mega; `OCENA.md` pisze to samo).
- Wzór sieci na całym tynku (`pm/materialy.js` 15): fioletowy dom SIEĆ PLASTER i lewy dom w mega wyglądają jak tapeta albo kamuflaż.
- Plamy odpadłego tynku bez związku z budową ściany (`pm/materialy.js` 17): na klinice i lombardzie czytają się jak szum.
- Kuta balustrada z gęstym ornamentem: z 10 m zlewa się w czarną plamę, a kosztuje 6682-9656 tr.
- Ciemna stal i pergola nad lewym domem w mega oraz nad RAMEN i PACHINKO: kłąb kresek, bryły nie widać.
- Attyka lombardu (95) w prog ginie, bo ciemna stoi na ciemnym niebie. Na klinice i w mega działa, bo jest jasna. Attyka wymaga światła od dołu albo jasnego stiuku.
- Klimatyzatory na osi okien zasłaniają parapety i naczółki (`pm/nad.js` 26-33). W grze jest to samo: `wall-clutter.ts` stawia je w osi.
- Tralki, kule i pinakle poniżej 15 cm: 3-6 tys. tr. na budynek bez śladu na 20 m.
- Oranżerie z tą samą szachownicą żółtych, różowych i błękitnych szyb na kilku dachach naraz: widać powtórzenie.
- Ciemne elewacje w prog: detal istnieje, lecz nikt go nie widzi. Światło jest warunkiem całej roboty.

## Dopasowanie do okien gry

- Rozstaw i piętro liczy `gra/renderer/mapcity/facade-frame.ts`; `wallMeta` zaokrągla piętro do 0,1 m i przęsło do 0,01 m. Bryły muszą używać tych samych zaokrąglonych wartości, inaczej na 20 m ściany opaska zejdzie z okna.
- Prostokąt okna jest w `gra/npr/toon-city.ts` 94-106. Kamienica: szerokość 0,30-0,70 przęsła, wysokość 0,24-0,80 piętra. Gmach 0,28-0,72 i 0,20-0,86. Blok 0,2-0,8 i 0,30-0,76.
- Parter: 1,25 piętra, witryny i brama z ziarna (`toon-city.ts` 109-167). Portal ma stanąć tylko tam, gdzie shader rysuje bramę (146-149) i gdzie nie ma drzwi z gry.
- `facadePaint` już maluje nadproże, parapet, pilaster i bonie (34-91). Przy bryłach trzeba to malowanie wyłączyć, bo powstaną podwójne linie.
- Kit ma nierówne osie kliniki (`kit/plac.js` 22-39), gra równe. Zachowanie nierównych wymaga zmiany shadera; prościej przyjąć równe.
- Kolizje: klimatyzatory w osi okna, talerze na filarach, neony i szyldy omijane przez `bandGaps`.
- Budynki 131 i 111 mają w danych 2 kondygnacje, kit rysuje 131 z trzema. Gra zostaje przy danych.

## Sześć pomysłów z Lublina i roku 2077

1. **Żywa sieć.** Renesansowa sieć stiukowa, ta z lubelskich kościołów, wychodzi na fasadę w dużej skali: jeden wzór na 2-3 piętra, żebra 12-15 cm. W żebrach płynie ciepło i światło. Świeci tylko odcinek przy zapalonych oknach, więc rysunek pokazuje, kto jest w domu. Maska w shaderze, 0 tr., najwyżej jeden dom na dziesięć, klinika pierwsza.
2. **Kamienica rozwarstwiona.** Tynk odcięty dużymi, prostymi polami jak odkrywki konserwatorskie: gotycka cegła, renesansowe sgraffito, szyld z PRL, laminat z 2040. Zastępuje przypadkowe plamy, daje historię ściany w jednym spojrzeniu. Maska w shaderze plus krawędź 3-5 cm, ok. 40 tr.
3. **Attyka-chłodnia.** Lubelski grzebień attyki pracuje jako radiator serwerowni na strychu: między wolutami żarzą się szczeliny, z pinakli idzie para. Rozwiązuje problem ciemnej attyki na ciemnym niebie. 310 tr. i świecące paski.
4. **Winnica na gzymsie.** W herbie koziołek wspina się na winorośl, więc winorośl rośnie naprawdę: zwisa z koryt pod attyką, oplata balkony, a nocą ma różowe lampy wzrostowe. Kilka domów na ulicę. Karty liści, ok. 150-250 tr. (szacunek).
5. **Dach pod prądem.** Nadbudowy bez zgody miasta kradną prąd z sieci trolejbusowej: z rozet na fasadzie idą liny do pałąków na dachu. Przejeżdża trolejbus i okna nadbudowy na chwilę przygasają. Ok. 60 tr. na dom (szacunek), działa tylko przy ulicach z trakcją w grze.
6. **Wędrujący wykusz.** Pokój-kapsuła na dwóch pionowych szynach, na konsolach w kształcie koziołków. Dom ma o jeden pokój mniej niż mieszkańców, więc wykusz co noc stoi na innym piętrze. 78 tr. i szyny. Stałe miejsce z ziarna i pory doby, zawsze ponad głową gracza.

Karp nad Neon Koi i patronka na klinice są już w ADR-0143, sztukmistrz na linie nad Grodzką jest w backlogu, więc ich nie powtarzam.

## Czego nie sprawdziłem

- Wersji oszczędnej w grze: ani wyglądu, ani czasu klatki. Efekt pochodzi z modelu bez mgły, deszczu, bloom i neonów.
- Liczb dla 95 i 161 na zrzucie z bliska; lista elementów oszczędnych jest zaokrąglona względem kitu.
- Rozmiaru wierzchołka po stronie GPU i kosztu cieni od nowych brył.
- Czy migotanie cienkich prętów balkonu na 20-60 m jest do przyjęcia w ruchu. Wszystkie kadry są nieruchome.
- Bloków, wież i gmachów: wycinek pokazuje prawie same kamienice.
- Faktów do pomysłów (herb, sieć lubelska, rozety trakcji na fasadach) nie szukałem w źródłach; pochodzą z wiedzy ogólnej.
