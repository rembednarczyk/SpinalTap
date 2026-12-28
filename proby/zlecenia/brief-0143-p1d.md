# ADR-0143 P1d: farba, kolor, światło neonów i barwna mgła jak w wizji
S=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad
Zasady: S/brief-rules.md. Karta liczb: S/karta-wizji.md (docs/plany/karta-wizji.md). Kod wizji: S/wizja/src/variants/pelna-moc/{post,swiatlo,gl,materialy}.js. Wzór: S/wizja/shots/pelna-moc-{zdobienia,prog,dachy,mega}.png, kadry gry S/pm/lib.mjs (`KADRY`). START od gałęzi `feat/adr0143-p1b-mrok` (4f87358f): mrok jest w niezależnej kontroli, a użytkownik chce Pełnej mocy szybciej. „Przed” to ta gałąź, a nie origin/main. Zanim zaczniesz i przed bramkami scal origin/main; gdy mrok wejdzie do main (squash), scal i w jego plikach bierz stronę main. Plików mroku (npr/dusk-*, toon-dusk, painted-ink) nie zmieniaj ponad jedno wpięcie farby. Równolegle worktree `glebia` (P3b-2) zmienia nadbudowy i kurtyny neonów (mapcity/superstructure, npr/toon-rooms): tych plików nie ruszaj. Najpierw `pnpm install --offline --frozen-lockfile`.

## Cel (użytkownik, 24.12)
„aby trzymać się poziomu referencji” i zgoda „na wszystkie trzy”: nowe przebiegi obrazu są dozwolone, etap farby, mgły i koloru wchodzi do planu, Brama Krakowska po ukończeniu wzorcowego fragmentu ulicy. „Liczby mamy już w kodzie także powinno iść szybciej”: przenosisz wzory i liczby, nie projektujesz od nowa.

## Dwa PR-y, w tej kolejności
**P1d-1, farba i kolor** (gałąź `feat/adr0143-p1d-farba`, worktree /home/user/SpinalTap/.claude/worktrees/farba): filtr farby i krzywa koloru jako część `farba` w `CityLook` i `?look=` (także w `full`). Farba przed tuszem, tusz zostaje ostry na wierzchu. Postacie, broń, napisy, HUD i skaner czyste. Paleta dzielnic i mrok P1b zostają: krzywa koloru wizji ma dać kontrast i odcień cieni, a nie jasność.
**P1d-2, światło neonów i mgła** (gałąź `feat/adr0143-p1d-swiatlo`, worktree /home/user/SpinalTap/.claude/worktrees/swiatlo): siatka barwnego światła z prawdziwych źródeł mapy (szyldy, lampiony, witryny, latarnie, kurtyny), zasłaniana budynkami, używana na ścianach, bruku i w mgle; para łapie kolor szyldów. Obejmuje P5 z ADR-u. Gra przesuwa się po mieście, więc siatka idzie za graczem kawałkami bez zacięcia i skoku koloru: najpierw porównaj co najmniej dwie drogi (kafle wypalone przy budowie mapy; liczenie na bieżąco w porcjach) z pamięcią i czasem, zapisz wybór. Światło zgaszone (dzień, wyłączony szyld, zniszczona lampa) znika też z siatki.

## Warunki przyjęcia (każdy PR)
0. Postacie zostają nasze (użytkownik, 24.12): farba omija je co do piksela, kształt, tekstury i cieniowanie bez zmian. W P1d-2 barwne światło na postaciach jest osobnym przełącznikiem, domyślnie wyłączonym, z arkuszem Seki pod różowym, turkusowym i żółtym szyldem dla użytkownika.
1. Arkusz wizja | przed | po z czterech tych samych kadrów, noc w deszczu, plus dzień i dwie inne dzielnice. Niezależna ocena pisze listę różnic z wizją; cel 8/10 w każdej cesze swojego etapu na fragmencie od kliniki do Neon Koi.
2. Udział cieni 55-65% nocą z P1b zostaje (tolerancja 3 pkt), kontrast sylwetek Seki, przeciwnika, policjanta i drzwi z 5, 15 i 30 m nie niższy niż po P1b.
3. Ruch: brak pływania plam farby po ekranie przy marszu i obrocie większego niż w dzisiejszej grze (pomiar jak w P1), brak pasów i skoków w mgle.
4. Koszt dla high, medium i low osobno: przebiegi, wywołania, pamięć, czas GPU i procesora w S/pm narzędziach. Telefon (`low`) dostaje najtańszą wersję, która zachowuje odcień; w opisie, co można ująć najpierw, gdy telefon nie wyrobi. Budżetów w tools/perf-budgets.json nie zmieniasz bez pomiaru i mojej zgody.
5. Bez parametru 0 różnych pikseli. Wnętrza i klinika czytelne. Miejsca pamięci bez nowego neonu. Złoty hash i sim bez zmian. Ograniczenie błysków (`FlashLimiter`) i opcja mniejszych efektów działają dalej.
6. Progi i mutacje z obu stron, dowód, że testy padają bez zmiany.

## Kolizje
P3b-2 (mapcity/superstructure, canyon-signs, toon-rooms) idzie równolegle: tych plików nie ruszasz. P1c (mokra ulica) idzie po P1d-1 i korzysta z tego samego łańcucha przebiegów: zostaw w nim miejsce na odbicia przed farbą.

## Oddanie
S/pm/p1d/{farba,swiatlo}/ark.png i raport.md, PR: S/pr-p1d-1.md i S/pr-p1d-2.md bez nagłówka z tytułem, pliki w changelog.d. Mało dysku: po zdjęciach usuń swój dist.

## Dopisek do P1d-2 (25.12, porównanie pokazane użytkownikowi)
W kadrze deptaka mrok zabiera ścianom barwę: w szkicu „mrok 1” kamienice na piętrach 1-3 są wyraźnie fioletowe od neonów, w grze z mrokiem szare. Światło neonów ma oddać tę barwę. Mierz medianę jasności i nasycenia ścian pięter 1-3 w kadrach kliniki i deptaka wobec szkicu (`S/wizja/shots/mrok/ark-mrok.png`); arkusz: bez mroku, mrok, mrok ze światłem neonów, szkic (wzór układu: `S/pm/mrok/z-i-bez-*.png`). Jeżeli po tym ściany nadal są ciemniejsze niż w szkicu, zaproponuj wartość `DUSK_LOOK.light.high`, nie zmieniaj jej po cichu. Dotyczy tylko P1d-2, nie P1d-1.

## Dopisek 25.12: wzór dla P1d-2 (światło neonów na ścianach)
Szkic „mrok 1” odzyskany od użytkownika: `S/wizja/shots/mrok/{klinika,deptak}-szkic-mrok1.png` (cel) oraz `-bez-mroku.png` i `-z-mrokiem.png` (te same kadry gry przed P1d), całość w `ark-mrok.png`. Co szkic ma na piętrach 1-3, a gra nie:
- ściana zachowuje własny kolor (niebieskoszara klinika, fioletowa sąsiednia kamienica, rdzawa po prawej), tylko ciemniejszy; w grze gaśnie do szarości i czerni;
- światło szyldów i witryn dochodzi po ścianie do 2. i 3. piętra i słabnie ku górze;
- jaśniejsze są opaski okien, gzymsy i boniowanie, więc fasada jest czytelna mimo nocy;
- na deptaku lewa pierzeja jest fioletowa na całej wysokości, prawa rdzawoczerwona; w grze lewa jest prawie czarna;
- mokra ulica odbija kolory witryn (to zakres P1c).
Po P1d-2 te same dwa kadry idą do użytkownika obok szkicu.

## Decyzje orkiestratora po pierwszej ocenie obrazu P1d-1 (25.12, 23:45), dla rundy 2
Ocena: plama farby 4, zgodność z wizją 4, postacie 4. Główna przyczyna: ściany są gładkim gradientem, więc filtr nie ma czego scalić. Dlatego:
1. **Malunek ściany wchodzi do P1d-1**, w najmniejszym kształcie: trzy wzory z karty wizji (część „Ściana”): kolor domu razy szum, zacieki i przesunięcie progów światła o szum. Zakotwiczone w świecie, w shaderze fasad, za tym samym parametrem co farba. Osobny commit i osobny test. Reszta ściany (sieć, ubytki do cegły, opaski, boniowanie, portale, zdobienia) zostaje w P3a-3; nie zaczynaj jej. Worktree glebia (P3b-2) zmienia toon-panes.ts, map-signs.ts i neon-curtain.ts: tych plików nie ruszaj.
2. **Nieruchomi ludzie z siatki mebli** (`bakeFigure`) są postaciami i mają zostać co do piksela, jak żywe. Test na figurze siedzącej, stojącej i palącej, także na `low`. Sprawdź też piksel w lewym oku Seki.
3. **Jedna korekcja koloru:** z farbą wyłącz winietę i podbicie kontrastu z Grading, krzywe dzielnic zostają. Cień ku śliwce (R/B 0,80-1,0 na Krakowskim), dno skali ok. 0,03-0,04 przy udziale cienia nadal 55-65%. Kontrast sylwetek i drzwi nie może spaść poniżej stanu przed farbą.
4. **Fugi, kostka i cienkie listwy** zostają czytelne: rysunek na farbie, nie pod nią. Ziarno z farbą o połowę słabsze.
5. Cel tej rundy: każda cecha co najmniej 7, a „plama farby” i „zgodność z wizją” tyle, ile da się bez P1d-2, P1c i P3a-3. Oceniający wymienia osobno, co należy do tamtych etapów. Zmierz czas klatki na `high` i `medium` przed i po.

## Dopisek 26.12, 20:00: start P1d-2 porcja a (światło neonów na ścianach); ma pierwszeństwo przed resztą
- Worktree /home/user/SpinalTap/.claude/worktrees/swiatlo, gałąź feat/adr0143-p1d2-swiatlo-sciany, już założone od gałęzi farby (feat/adr0143-p1d-farba, przyjęta, PR w CI) z main po lampionach; pakiety zainstalowane. Gdy farba wejdzie do main (squash), scal origin/main i w plikach farby bierz stronę main. Nie zmieniaj plików farby ponad konieczne wpięcie.
- „Przed” to kod farby (HEAD z chwili startu). Oceniane adresy: `?look=full` (bez farby) i `?look=full,farba`; światło ma wyglądać dobrze w obu. Farba nie jest częścią `full`, a elewacje, nadbudowy 2077 i lampiony są za `elewacje`: jeden kadr arkusza zrób z `?look=full,elewacje`.
- Światło jest częścią `?look=` o własnej nazwie (`neony`) i wchodzi do `full`. Bez parametru 0 różnych pikseli. Mrok zostaje osobnym przełącznikiem.
- Źródła światła z prawdziwych danych mapy: szyldy, witryny, latarnie, kurtyny i lampiony (`streetLanterns()` w `mapcity/lantern-lines.ts` daje miejsce i kolor każdego; tylko przy `elewacje`). Lampiony z daleka są o ok. 20% ciemniejsze niż na wizji: tu wolno podnieść `LANTERN_LOOK.even` z 0,75 do 0,90-0,95, jako osobny commit.
- Niebo na wizji jest śliwkowe, w grze prawie czarne: zmierz medianę koloru nieba w kadrach deptaka i dachów wobec szkicu i zbliż je; to jest w zakresie tej porcji, w osobnym commicie. Prawa połowa deptaka bywa czarna: zmierz i napisz dlaczego.
- Koszt: telefon ma dziś 31,5 ms na klatkę i kartę u granic (ADR-0079 „Czwarty pomiar”). Światło na ścianach nie może dodać przebiegu ani drugiego rysowania miasta; policz odczyty tekstur na piksel ściany i podaj tańszą wersję na `low`.
- Dwa domy mają barwne światło z farbą poszarpane przy brzegach (ściana nad Setką nocą, rozrzut R/G 0,244 przy celu 0,08): światło z siatki ma mieć miękki brzeg (4-6 pikseli z 20 m).
- Nie ruszaj: `packages/engine/src/npr/line-art.ts` i bufora geometrii (worktree karta), `packages/app/src/arena*` i `tools/zdjecia` (worktree arena2), rąk i fartucha.

## Dopisek 27.12, 01:00: start porcji b (bruk i barwna mgła); ma pierwszeństwo przed resztą
- Worktree /home/user/SpinalTap/.claude/worktrees/mgla, gałąź feat/adr0143-p1d2-mgla, już założone od przyjętej gałęzi światła na ścianach (feat/adr0143-p1d2-swiatlo-sciany, PR w CI), pakiety zainstalowane. Gdy światło wejdzie do main (squash), scal origin/main i w plikach światła bierz stronę main, chyba że sam je zmieniasz.
- „Przed” to HEAD z chwili startu. Oceniane adresy: `?look=full` i `?look=full,farba`; jeden kadr z `?look=full,elewacje`. Farba nie jest częścią `full` i użytkownikowi się dziś nie podoba: porcja ma wyglądać dobrze bez niej.
- Bierzesz istniejącą siatkę światła (`npr/neon-field.ts`, `npr/neon-look.ts`, `mapcity/neon-sources.ts`), nie budujesz drugiej. Mgła i para czytają ją tanio: bez nowego przebiegu na cały ekran, chyba że pomiar pokaże, że inaczej się nie da; wtedy napisz koszt i co odpadnie na `low`.
- Uwagi z przyjętej oceny ścian, które wchodzą do tej porcji (osobny commit, tylko te liczby): NEON KOI, mur do 1,5 m od tablicy L 0,33-0,38 i odcień 335-345 (dziś 0,21-0,25, światło prawie równe na całej fasadzie; to najbardziej widoczna różnica); nad KLINIKĄ najwyżej 0,40 i zasięg barwy o ok. 1 m większy; latarnia przed KOI do 0,28 (dziś 0,37-0,40); klinika od strony 24H odcień 225-250; dom na lewo od KOI L 0,23-0,25, odcień 285-300; niebo z wysokości dachów 0,10-0,12, odcień 265-275.
- Udział cieni (poniżej 0,12): celem jest szkic „mrok 1”, czyli klinika 44% i deptak 58% (tolerancja 4 pkt). Dziś 39% i 66%. Dawny przedział 55-65% nie obowiązuje, bo sam szkic się w nim nie mieści.
- Zmierz i pokaż to, czego nikt dotąd nie widział: jak światło na ścianach i bruku dogrywa się w zwykłym marszu i biegu oraz w jeździe (gra bez ręcznego krokowania; pasek klatek z kamery idącej 40 m), i jak wygląda pierwsze 6 s po starcie. Gdy widać skok albo ciemną krawędź okna siatki, to błąd tej porcji.
- Koszt: telefon ma na Krakowskim 37,5 ms na klatkę (ADR-0079, szósty pomiar) i kartę oraz procesor u granic. Podaj dodatkowe odczyty na piksel bruku i mgły oraz co wypada na `low`.
- Nie ruszaj: `renderer/gpu-pacer.ts`, `city-cost*` i `frame-gate.ts` (worktree klatki), rąk (worktree rece), płaszcza, odbić na mokrej ulicy (P1c).
- Uwaga z CI (01:25): moduły czytane przez `npr/dusk-look.ts` nie mogą importować `babylon.ts`, bo skan glitchy ładuje je w zwykłym Node. Poprawka `film-curve.ts` (commit 293b761d0 na gałęzi światła) wejdzie z main; nowe pliki, które czyta `neon-look.ts` albo `dusk-look.ts` (np. `neon-air.ts`), trzymaj bez Babylona. Po scaleniu main pilnuje tego `tools/code-health/test/scan-loads.test.ts`.

## Dopisek 28.12: start porcji c (światło neonów na postaciach); ma pierwszeństwo przed resztą
- Worktree /home/user/SpinalTap/.claude/worktrees/swiatlo-postaci, gałąź feat/adr0143-p1d2-postacie, założone od origin/main dc875c8bb, pakiety zainstalowane. W main są: światło na ścianach, bruku i mgle, mokra ulica.
- Osobny przełącznik (`?look=…,postacie`), domyślnie WYŁĄCZONY i poza `full`: włączenie rozstrzyga użytkownik po arkuszu. Bez parametru 0 różnych pikseli, także z `?look=full`.
- Kształt, tekstury i cieniowanie postaci zostają nasze. Światło szyldu dochodzi jako barwa na krawędziach zwróconych do źródła i słaby odcień na najbliższych płaszczyznach. Skóra, oczy i włosy twarzy zachowują kolor: twarz czytelna z 2, 5 i 15 m, bez różowej ani zielonej skóry. Nasycenie białych włosów Seki rośnie tylko na krawędzi.
- Bierzesz istniejącą siatkę (`npr/neon-field.ts`, `npr/neon-look.ts`, `mapcity/neon-sources.ts`): odczyt raz na postać na procesorze (kierunek, barwa, siła, wygładzone w czasie), a w shaderze postaci tylko jednostki uniform, bez nowych odczytów tekstur i przebiegów. Podstawa: światło krawędzi w `npr/toon-shader.ts` i `CHAR` w `npr/presets.ts`.
- Dotyczy wszystkich ludzi tak samo (Seki, mieszkańcy, wrogowie, policja), a figury z siatki mebli albo dostają to samo, albo raport mówi dlaczego nie. We wnętrzach, w dzień i przy zgaszonym szyldzie światła nie ma. Podświetlenie skanera, obrys wroga i kontrast sylwetek z 5, 15 i 30 m nie słabną.
- Arkusz: Seki dziś | po, z 2 m pod różowym (NEON KOI), turkusowym (KLINIKA) i żółtym (RAMEN) szyldem, przodem i bokiem; bez szyldu; dzień 13:00; twarz z bliska; mieszkaniec i przeciwnik z 5 m; `quality=low`. Postać stoi w zwykłej pozie. Do tego 3 s filmu, gdy Seki mija dwa szyldy: barwa przechodzi płynnie.
- Koszt: czas procesora na postać przy zwykłym tłumie i 12 osobach w kadrze; liczba uniformów.
- Kolizje: `malunek` (czeka na użytkownika) zmienia `toon-shader.ts`, `toon-material*.ts` i `neon-look.ts` w kilku wierszach, `tulow` (czeka) `toon-material*.ts`, `presets.ts` i `quality.ts`. Rób małe, wydzielone zmiany w nowym pliku i jedno wpięcie. Tekstur ścian i mroku nie ruszaj.

## Dopisek 28.12 11:10 do P1d-2 c (domknięcie)
Obraz przyjęty w 3. rundzie (9/8/7). W domknięciu, o ile nie wydłuża to pracy o osobną rundę obrazu: (1) krótki film 60 kl./s z ruchem Seki pod KLINIKĄ i RAMEN i miara migotania kropek na spódnicy oraz linii na włosach (tego w ocenie nie sprawdzono); (2) opis PR wymienia wady z trzeciej oceny liczbami, w tym łopatkę 11 px, pas na piersi 8 px, włosy cięte tuszem i ścianki mieszkańca z klocków. Niczego w obrazie nie zmieniaj bez wpisania tego do raportu.
