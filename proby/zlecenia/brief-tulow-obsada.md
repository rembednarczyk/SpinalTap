# Tułów i ręce z klipu, ubranie ustępuje pod ręką: cała obsada (G-2110)
Zasady: S/brief-rules.md („Tryb pracy od 26.12” ma pierwszeństwo). S=/tmp/claude-0/s/999399459739/scratchpad. Podstawa i liczby klipów: S/brief-tulow.md. Worktree /home/user/SpinalTap/.claude/worktrees/tulow, gałąź feat/tulow-z-klipow, stan 72759ea98 (próba na Seki, Hanie i Kurosawie za `?tulow=klip|ugin`). Narzędzia próby: S/tulow/{film.ts,shots.ts,film2.sh,film-u.sh}, klatki „dziś” w S/tulow/klatki/dzis.

## Decyzja użytkownika (27.12)
„Tak, wprowadź tułów z ustępującym ubraniem dla całej obsady”, po obejrzeniu filmu z trzema kolumnami. Wzorem jest prawa kolumna tego filmu (S/tulow/film-dla-uzytkownika.mp4). Scalenie po obejrzeniu w grze, testach i niezależnej kontroli, bez kolejnego pytania.

## Zakres
1. **Cała obsada:** każdy plik z manifestu i pule przechodniów, bez parametru w adresie. Jedna stała poprawka na model z szerokości ciała bez ubrania, liczona przy wczytaniu tak jak w próbie. Bez ręcznych poprawek kątów na postać: jeśli model ich wymaga, napisz który i dlaczego. Dzieci: ten sam klip i ta sama zasada w ich skali, bez żadnych nowych kości.
2. **Dwie wady, które obiecaliśmy poprawić:** jasnoniebieska plama światła brzegowego na dalszym barku Kurosawy w biegu i sprincie (osłabić o 40-50 % albo zwęzić do 2-3 cm); ostry róg rąbka i jaśniejszy pasek na spódnicy Hany w chodzie (cofnięcie rąbka do 2-3 cm, przejście 7-8 cm, wygaszanie światła przez co najmniej 3 klatki). Jeśli to tanie, także: palce Seki za plisą (1 cm zapasu), chód mężczyzn cofnięty o ok. 3 stopnie według klipu.
3. **Ukryta skóra barku** sprawdzona w innych pozach: celowanie, kucanie, osłona, cios, trafienie, upadek, siad, niesienie; bez dziur przy szyi i rękawie.
4. **Zostaje po staremu:** celowanie, broń w dłoni, niesienie, osłona, ranni, kucanie, siad, chód tyłem (brak klipu). Przejścia między nimi a chodem i biegiem bez skoku: nadgarstek najwyżej 150 mm na klatkę 1/60 s.
5. **Usunięcie starego kodu:** gdy cała obsada chodzi i biega z klipu, usuń gałęzie `arm-*.ts`, `body-*.ts` i testy, które służyły tylko wolnym rękom w chodzie i biegu. Podaj, ile linii odeszło, a ile zostało i dla czego.
6. **Telefon i `low`:** uginanie wyłączone na `low` i dalej niż odległość, z której przestaje być widoczne (zmierz ją). Na krótki czas przełącznik samego uginania w adresie, żeby użytkownik mógł zmierzyć koszt na telefonie (`?koszt=karta`).

## Co oddajesz w etapie OBRAZ
Film K/film{N}.mp4 do 60 s i arkusz K/ark{N}.png (K to katalog z zadania): „dziś” i „po” na postaciach, których nie było w próbie, dobranych do ubrań: długa spódnica (Ume), szeroka kurtka, garnitur lub kamizelka, luźna bluza, barman, strażnik lub bandyta, przechodnie z pul, dziecko; chód, bieg, ruszanie i zatrzymanie, z przodu, z boku i z tyłu. Do tego gra, a nie podgląd: ulica z tłumem nocą i w dzień oraz arena (`pnpm podglad --arena chod stop`). Tabela na model: najmniejszy odstęp dłoni od ciała, największe wejście w ubranie po ugięciu, największy skok nadgarstka.

## Warunki kodu (DOMKNIĘCIE)
- Najpierw scal origin/main: weszły ponowienia modeli (`character-models.ts`, #2122), a mogą wejść nogi (`clips/*`, `body-pose.ts`), światło na bruku i płaszcz (`toon-material-factory.ts`). Obraz po scaleniu bez zmian poza nimi.
- Testy na całej obsadzie z `scene.warm` i bez `skipSkinnedBounds` (usunięte: obrys liczy się raz na plik od G-622); nowy test najwyżej 50 % limitu 20 s w CI. Pozy zmieniają migawki `rynek-*` (`e2e/models.spec.ts`) i `market-shopper-bag` (`e2e/npr-perf.spec.ts`): obejrzyj przed zatwierdzeniem.
- Gates biorą tylko 40 najbliższych testów, więc osobno puść wszystkie `packages/engine/test/{arm,body,character,model,clip,pose}-*`.
- Koszt: procesor na postać dziś i po, przy 46 postaciach blisko; karta z uginaniem i bez; wczytanie jednej postaci (ukrywanie skóry); pamięć. Obietnica zysku tylko z pomiaru.
- Mutacje docs/mutacje/tulow-z-klipow.json (`--ci`, S/mutacje-ci.md), `pnpm gates` raz.
- ADR-0090 pkt 4 zmieniony (górna część ciała z klipu w chodzie i biegu) z decyzją użytkownika; changelog.d; opis S/pr-tulow.md z pierwszym wierszem „Naprawia: G-2110” i znanymi brakami; stopka jak w S/pr-modele.md. Napisz, czy G-2117 znika, bo ręce nie są już odsuwane od ubrania.
- Pliki Mixamo nie wchodzą do repo; dane klipów tylko przez `tools/animations`.

## Kolizje
Nogi (worktree nogi, G-2070 i dalsze) zmieniają `clips/*` i `body-pose.ts`; obrys (worktree obrys, G-622) `model-library.ts`; płaszcz `sheet-*.ts` i światło brzegowe luźnej tkaniny; ciało Moriego nie wchodzi do gry. Rejestru nie edytujesz.

## Dopisek 27.12, 09:59
PR #2124 (światło na bruku i w mgle: `npr/*`, `mapcity/map-city.ts`, `neon-sources.ts`, `babylon-renderer.ts`, `toon-material*.ts`) wchodzi do main. Przed bramkami scal origin/main.

## Dopisek 27.12, 18:55: start etapu
- Nogi przyjęte, PR #2136, gałąź fix/nogi-na-ziemi, sha b4558a85c (`clips/{cut-blow,body-pose,melee-clips,death-clips,stop-steps,shown-pose}.ts`, `character-animation.ts`), CI trwa. Zacznij od `git fetch origin && git merge origin/fix/nogi-na-ziemi`: zawiera też main do 280ae7479. Zatrzymanie, sprint, cios i osłona z nóg mają zostać bez zmian: ich testy (`gait-changes`, `blow-changes`, `stop-steps`, `stop-cast`, `stance-changes`, `stick-let-go-session`) są zielone po Twoim scaleniu i na końcu.
- Gdy #2136 wejdzie do main jednym commitem, scalenie main da konflikty w tych samych plikach. Weź swoją wersję tylko tam, gdzie `git diff b4558a85c origin/main -- <plik>` jest pusty.
- Najdłuższa droga głowy na klatkę przy zmianie tempa (nogi: do 4,8 cm przy puszczeniu gałki, 3,4 bieg do sprintu) nie rośnie przez tułów z klipu. Zmierz to na początku, bo oba systemy pochylają ciało.
- Równolegle: figury (worktree figury: `model-bounds.ts`, `model-library.ts`, `vehicle-fleet.ts`) i mokra ulica (worktree mokro: `npr/toon-material*.ts`, `toon-shader.ts`). Zmiany w tych plikach trzymaj jak najmniejsze. Przeglądarka tylko przez seki-heavy, najwyżej jedna.

## Dopisek 27.12, 21:15: stary kod rąk (rozstrzygnięcie orkiestratora)
- Punkt 5 dotyczy tylko kodu, do którego po zmianie nie dochodzi już żadna postać. Ręce uzbrojonych, rannych, idących tyłem i z zajętą ręką zostają w starym kodzie, bo ten zakres użytkownik zna.
- W DOMKNIĘCIU: wypisz gałęzie `arm-*.ts` i `body-*.ts` z informacją, kto z nich jeszcze korzysta; usuń te bez użytkownika razem z ich testami. Podaj w opisie PR, ile linii odeszło i ile zostało. Jeśli odejdzie 0, napisz to wprost.
- Testy starego kodu nie mogą sprawdzać wyłącznie postaci bez klipu, której nie ma w grze: tam, gdzie gra używa klipu, próg ma mierzyć klip. Klip dostaje własne testy na całej obsadzie (dłoń w ciele, dłoń w ubraniu, skok nadgarstka na 1/60 s, droga głowy).
- Do materiału rundy 2 dodaj 2 kadry z gry (nie z podglądu): postać z modelem w chodzie i dziecko w biegu.

## Dopisek 27.12: decyzja użytkownika po filmie 1. wersji
Użytkownik: „Ruch jest w porządku, scal tułów po poprawkach ubrań”. Ruch tułowia i rąk zostaje taki jak na filmie (stan 6aa3edfdf): nie zmieniaj go już. Poprawiasz tylko ubrania (plecak dzieci, rąbek Hany i drobne z oceny).
Wyjątek: mniejszy zamach wolnej ręki postaci z laską (b1495ac53, Ume) zostaje, bo jest już gotowy i wynika z oceny; orkiestrator zgłosił go użytkownikowi.

## Dopisek 27.12: plecaki i Ume (decyzja użytkownika)
Użytkownik: „Zostaw słabszy zamach Ume, co do plecaków to trzeba będzie po prostu zrobić lepszy model generatorem”.
- Ume: b1495ac53 zostaje.
- Plecak dzieci: poprawka e6f6814a4 zostaje i na tym koniec, bez kolejnych rund kształtu, pochylenia i szelek. Nowy model powstanie w generatorze (G-2149). W ocenie plecak blokuje tylko wtedy, gdy nadal błyska prawie białym kolorem, którego dziś nie ma; reszta idzie do „Znane” z odesłaniem do G-2149.
- Rąbek spódnicy Hany ocenia się jak dotąd.

## Dopisek 27.12, 22:58: jedna wąska runda ubrań (decyzja użytkownika, ma pierwszeństwo)
Użytkownik po trzeciej ocenie i obrazku S/tulow2/ocena3-uzytkownik.png: „Tak, zrób tę wąską rundę i scal tułów”. Stan wyjściowy a445828ea. To ostatnia runda obrazu.
1. **Kurosawa, bieg z przodu:** skóra uda przez czarne spodnie tuż pod bluzą, 11 z 45 klatek, do 23 px. Klatki S/tulow2/k8/po/kurosawa/bieg-przod 2, 3, 4, 15, 27, 28.
2. **Przechodząca (civilian.vrm z puli), chód od tyłu:** białe punkty na czarnej spódnicy pod rąbkiem, 20 z 63 klatek, do 13 px. Klatki S/tulow2/k8/po/ulica-k/chod-tyl 7, 9, 23, 25, 42, 57, 58, 60. W k5 ich nie było.
- Zacznij od sprawdzenia przyczyny (podejrzenie: `cloth-under.ts` cofa spodnie albo pas spódnicy, a nie to, co pod nimi). Jedna zasada dla wszystkich plików, bez wyjątków na postać. Usunięte wcześniej wady (brzuch i rąbek Hiny oraz jasnej kamizelki) nie mogą wrócić.
- **Ruch bez zmian:** pozy kości identyczne z a445828ea (porównaj liczbami na całej obsadzie). Nie poprawiasz rogu rąbka Hany, barku Kurosawy, plecaków, szelek ani niczego innego.
- **Miara, której dotąd brakło:** cała obsada z filmu oraz obie pule przechodniów, chód, bieg i sprint, przód, tył i bok, wszystkie klatki pełnego cyklu, ta sama kamera (4,2 m, klatka 420x560). Plamka to nowe skupisko od 4 px w obrysie ubrania, którego nie ma w tej samej klatce „dziś”; każde trafienie obejrzyj i odróżnij kontur, palce i światło od przebicia. Cel: 0 klatek z przebiciem na każdym ujęciu. Tabela plamki.md (postać, ruch, strona, klatki, największa plamka, „dziś”). Osobno Seki od tyłu w chodzie i biegu. Nie oddawaj, dopóki tabela nie jest czysta; jeśli którejś pozycji nie da się domknąć bez zmiany ruchu, przerwij i napisz to wprost.
- Dodatkowo tania miara geometryczna bez przeglądarki, jeśli wychodzi zgodna z obrazem: przyda się jako test w domknięciu.

## Dopisek 28.12: miernik rąk czyta tylko cztery wagi
`cornersOf` w `packages/engine/test/arm-clearance.ts` czyta tylko pierwsze cztery wagi punktu. Punkty z ośmioma wagami (fartuch Moriego i inne płachty na łańcuszkach z E3f) lądują wtedy daleko od miejsca, w którym rysuje je silnik, i dają fałszywe odczyty dłoni w ubraniu. Silnik gry (`renderer/*`) czyta wszystkie osiem. Poprawkę robi gałąź feat/adr0132-e4-cialo. Jeśli któraś liczba tułowia pochodzi z tego miernika i dotyczy postaci z taką płachtą, przelicz ją z drugą czwórką wag albo nie podawaj. Postaci bez płachty to nie dotyczy.

## Dopisek 28.12, 08:15: mała poprawka spódnic i scalenie (decyzja użytkownika, ma pierwszeństwo)
Użytkownik: „Tułów: scalamy po małej poprawce spódnic”. Stan wyjściowy 43a4010d0. Zgoda obejmuje poprawkę spódnic, domknięcie i scalenie; ruch zostaje przyjęty i się nie zmienia.
1. **Wada:** pod długą spódnicą starszych postaci (`buildSkirt`, `skirt-cloth.ts`) zostaje rysowana własna krótka spódnica z pliku i wychodzi przez długą. Sachiko w chodzie tyłem 60 z 63 klatek (dziś w grze 22), do 47 px; Ume chód tyłem 47 (dziś 32), bieg tyłem 43 (dziś 40).
2. **Poprawka:** nie rysować tego, co leży w całości pod długą spódnicą: krótkiej spódnicy z pliku i skóry ud, z zapasem przy pasie i przy dolnym rąbku, żeby przy uniesionym rąbku nie było widać pustki. Jedna zasada dla każdej postaci z długą spódnicą, bez wyjątków na nazwę. Zdjęcie długiej spódnicy albo wariant bez niej (ta sama siatka pliku u kogoś innego, także przechodnie z puli) rysuje wszystko jak dziś: siatki bywają wspólne, więc nie tnij wspólnej geometrii.
3. **Bez zmian:** pozy kości identyczne z 43a4010d0 na całej obsadzie, reszta postaci identyczna co do trójkąta. Nie poprawiaj niczego innego.
4. **Dowód:** Sachiko i Ume oraz każdy inny z długą spódnicą, stanie, chód, bieg i sprint, przód, tył i bok, wszystkie klatki cyklu, ta sama kamera co w S/tulow2/k12 i `plamki.md`; siad, kucanie, upadek i trafienie po jednym ujęciu. Cel: 0 klatek z krótką spódnicą lub skórą przez długą i 0 klatek z pustką pod rąbkiem. Noga przez długą spódnicę jest „znana” (tak jak dziś), ale nie może przybyć klatek: podaj dziś i po.
Materiał: S/tulow2/{ark5.png,film5.mp4,plamki5.md,dist-po5}.
5. **Domknięcie:** scal origin/main; konflikty w `character-views.ts`, `model-apron.ts`, `model-rig.ts` i `test/arm-clearance.ts` rozwiązuj ręcznie, zachowując obie strony (main: Mori E4 #2144, fartuch na łańcuszkach, ośmiowagowy miernik, lampy i skaner). Po scaleniu przelicz tabelę liczb rąk nowym miernikiem.
6. Równolegle zmieniają się: `swiatlo-postaci` (`character-views.ts`, `crowd-views.ts`, `npr/toon-*`), `postacie-drobne` (skaner, czapka, telefon w dłoni, `garment-cover.ts`), `tkanki` (`spring-bones.ts`). Ta gałąź scala się przed nimi, więc nie czekaj na nie.
