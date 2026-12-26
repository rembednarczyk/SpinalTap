# ADR-0143 P3b-2: głębia nadbudów i kurtyny neonów jak w wizji (G-2089, G-2086)
S=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad
Zasady: S/brief-rules.md (przeczytaj koniec: nowy kontener). Karta liczb: S/karta-wizji.md. ADR: docs/adr/0143-pelna-moc-kierunek-obrazu-miasta.md („Nadbudowy 2077”). Gałąź `feat/adr0143-p3b2-glebia`, worktree /home/user/SpinalTap/.claude/worktrees/glebia od gałęzi `feat/adr0143-p1b-mrok` (4f87358f; mrok jest w niezależnej kontroli, użytkownik chce nadbudów teraz). Zanim zaczniesz i przed bramkami scal origin/main. Gdy mrok wejdzie do main (squash), scal origin/main i w jego plikach bierz stronę main. Plików mroku (npr/dusk-*, toon-dusk, painted-ink) nie zmieniaj: mogą się jeszcze zmienić po kontroli. Najpierw `pnpm install --offline --frozen-lockfile`.

## Cel (użytkownik, 24.12)
„Nadbudowy i okna w nich chyba potrzebują tego samego efektu głębi który zyskały fasady - poprawny wzorzec widać na wizji a u nas trochę jak płytka tekstura. Zgoda, że kurtyny neonów powinny być gęstsze - trzymamy się referencji wizji”.
Wzór obrazu: S/gen22/nadbudowy/wzor-uzytkownika.png. Porównanie z dzisiejszą grą: S/pm/p3b/glebia-porownanie.png (góra wizja, dół gra). Kod wizji to nasza próba, wolno z niej brać liczby: S/wizja/src/kit/dachy.js (`nadbudowa`, `oranzeria`), kit/detal.js (`stolarka`, `opaska`, `balustradaKuta`), variants/pelna-moc/materialy.js („szyba”), variants/pelna-moc/nad.js (`kurtyna`).

## Dlaczego dziś jest płasko (sprawdzone w kodzie)
- Okno fasady: `facadeRoom` w `npr/toon-rooms.ts` cofa szybę o 0,20 m, cieniuje ościeże, rysuje ramę, pokój, lampę, zasłonę, człowieka i odbicie nieba. Obraz przesuwa się, gdy patrzący idzie.
- Okno nadbudowy: `litPane` w `mapcity/superstructure/glow.ts` to świecący wielokąt z przejściem koloru z góry na dół. Szprosy, ludzie i lampa są płaskie i leżą tuż przy szybie. Nic się nie przesuwa.
- Wizja: szyba cofnięta o 0,14 m, okna łukowe z opaską i gzymsem, stalowe słupki, kuta poręcz przed szybą i ten sam materiał szyby z pokojem co na fasadzie.

## Zakres
1. **Szyby nadbudów z pokojem.** Ta sama matematyka co fasada (`roomHit`, `homeRoom`, `paneSky`), jedno źródło, bez kopii. Dane szyby (wymiary, punkt w pokoju, ziarno, światło) idą przez istniejące atrybuty; kształty: prostokąt, łuk, koło (kapsuły, serce Akweduktu), skośne i gięte pola oranżerii. Pokój oranżerii i arkady jest wspólny dla sąsiednich pól, żeby ściany nie wyrastały za każdym szprosem. Najpierw porównaj dwie drogi (gałąź w `facadeRoom` albo osobna funkcja w tym samym materiale) i zapisz wybór.
2. **Wnęka i rama.** Szyba cofnięta, ościeże cieniowane (nadproże ciemne, jedna strona ciemniejsza, parapet łapie światło), rama i szprosy z grubością. Domalowani ludzie i lampy schodzą w głąb pokoju z paralaksą; płaskie wielokąty znikają, gdy zastąpi je shader (odzyskane wierzchołki idą na pkt 3).
3. **Bryła ścian.** Gzyms, słupki, podział blachy i poręcz przed oknem czytelne z ulicy i z 20 m; ciemne okna też mają wnękę. Bez pustych gładkich płyt większych niż ok. 2 × 2 m na bliskim poziomie.
4. **Kurtyny neonów (G-2086).** Pełna gęstość jak w wizji: pręt co 0,45 m, okrągły, ok. 0,10 m, na zwisającej ciemnej lince, długość `(1,0 + 3,2..3,6 · q^1,7) · (0,75..1,25)`, gdzie q to odległość od osi ulicy (środek krótki, boki długie), 2-3 kolory na przemian. Korony mają być odsłonięte dzięki zawieszeniu kurtyny pod gzymsem (w wizji 9,4-9,8 m nad ulicą). Przerzedzanie odpada, `CURTAIN_CLEAR` znika. Prześwit nad jezdnią i głową zachowany, liczba w raporcie. Uwaga: `spanCurtain` czytają niskie patrole dronów (ADR-0058 7b), zmiana wysokości musi zostać z nimi zgodna. Kolory według palety dzielnicy z P1b. Zostaje wyciszenie przy miejscach pamięci (`hushed`).
5. Z G-2087 to, co leży w tych samych plikach (pomarańczowa kapsuła zza wazonu, lampa Jarzma, sześć mutacji testów). Reszta zostaje dla P3a-3.

## Warunki przyjęcia
1. Niezależna ocena „głębia okien nadbudów” i „głębia i sylwetka” cel 8/10, najmniej 7/10 obok wzoru użytkownika, noc w deszczu i dzień, z ulicy, z 20 m i z dachu naprzeciw. Osobno: okno nadbudowy i okno fasady w jednym kadrze mają wyglądać jak z jednej gry.
2. Paralaksa zmierzona: dwa kadry z przesunięciem oka o 0,5 m; punkt na tylnej ścianie pokoju przesuwa się względem ramy tak jak na fasadzie. Test po obu stronach progu.
3. Kurtyny: cel 8/10, najmniej 7/10 obok wzoru; szczyty Koi i Fali odsłonięte z 20 m i 50 m nie gorzej niż w #2072.
4. Zero nowych wywołań rysowania, przebiegów, tekstur i modeli. Wierzchołki w dzisiejszym limicie testu miasta (bliski zapas był ok. 299: bilans przed i po). Limitów nie podnosimy. Koszt shadera na `high` podany.
5. Migotanie w ruchu nie większe niż dziś; przejście bliskie/dalekie bez skoku.
6. Bez parametru `?look=elewacje` 0 różnych pikseli. Złoty hash, sim, kolizje, `rise` i 5 m od zabytków bez zmian. Telefon (`medium`) ma głębię szyb, geometrię może mieć uboższą.
7. Dowód, że testy padają bez zmiany; mutacje obu stron.

## Kolizje
P1b (mrok) zmienia toon-city, dusk-* i światło: startujesz z jego gałęzi, więc „przed” to feat/adr0143-p1b-mrok, a nie origin/main. P3a-3 (malunek ścian) idzie po tobie. Brama PR 1 rusza mapcity/landmarks, tych plików nie dotykaj.

## Oddanie
Arkusz S/pm/p3b2/ark.png: wzór | przed | po, te same kadry; arkusz kurtyn osobno; raport.md. PR: S/pr-p3b2.md bez nagłówka z tytułem, plik w changelog.d. Na dysku jest mało miejsca: po zdjęciach usuń swój dist.

## Decyzje orkiestratora po pierwszej ocenie (25.12, 14:15)
Mają pierwszeństwo przed starszym tekstem briefu. Użytkownik chce poziomu wzoru, więc przy sporze briefu ze wzorem rację ma wzór.
1. **Barwy kurtyn:** cztery barwy wizji (#00e5ff, #b46cff, #ff2e88, #39ff8a) na przemian, bez powtórzeń w jednej kurtynie, nie mniej niż trzy różne. Udział barwy dzielnicy dla prętów ok. 0,25, własna stała kurtyny; `DUSK_LOOK.neon.share` dla rurek i szyldów bez zmian.
2. **Ułożenie kurtyn:** na deptaku po trzy rzędy co 12-13 m, w głębi ulicy zamiast tuż przed skrzyżowaniem, linka na 9,4-9,8 m (wspornik albo maszt na niższym domu). To ma też odsłonić szczyt Fali z 50 m od wschodu. Gdy po tym zostaje zasłonięcie, podaj procent i kadr obok wzoru; zdecyduje użytkownik.
3. **Mury nadbudów nocą:** jasność 20-28 (mediana 0-255) barwami z karty, tak żeby było widać gzyms, opaskę, słupek i szew. Własną siłą światła nadbudów (ich wierzchołki albo materiał), bez zmiany stałych `DUSK_LOOK` i bez jaśniejszego nieba: niebo i mury kamienic należą do mroku i do P1d. Opaska łuku i ościeże jaśniejsze od muru, parapet najjaśniejszy. Wodociąg i Jarzmo dostają po 2-4 świecące okna albo wizjery, obręcze i szwy.
4. **Okna:** uwagi oceny 7-13, 17 i 18 (opaska, ościeże, jedna bliska osoba na salę, czyste górne pola oranżerii, rośliny w ok. 20% pól, pięć rzędów po łuku, balustrada z prętem co 0,24 m, słabszy połysk). Budżet wierzchołków bez zmian: gdy nie starcza, najpierw shader, potem skromniejszy szczegół z daleka.
5. **Migotanie:** pręty cieńsze niż piksel nie mogą migać; szerokość nie mniejsza niż ok. 1 piksel z odpowiednio mniejszym kryciem. Cel: skaczące piksele z 50 m nie częstsze niż przed zmianą (0,204%).
6. **Kod:** wszystkie trzy uwagi blokujące (oś `wallward` znormalizowana, prześwit na `CellBuilder` z `drawnGround`, test skoku na całym zakresie odległości) i testy na ocalałe mutacje okablowania. Zrób sam przegląd wszystkich podpięć tej zmiany mutacjami, zanim oddasz; w P1b taki przegląd znalazł dziesięć luk, których kontrola nie zdążyła zgłosić.
7. Poza tym etapem: odbicie prętów na bruku (P1c), światło neonów na ścianach kamienic (P1d-2), kreska i malunek kamienic (P3a-3).

### Dopisek po drugiej kontroli kodu (25.12, 20:50), dla rundy 3
1. **Patrol nad wschodnim deptakiem zostaje.** Trasa (435, -95) → (371, -95) nie może zniknąć przez kurtyny: poprowadź ją nad linkami (powyżej 9,8 m z prześwitem jak dla innych przeszkód) albo obok rzędów. Liczba niskich tras z `elewacje` = bez parametru (11). Test liczby i tej trasy, z obu stron.
2. **Migotanie szerokiego kadru 0,434 → 0,538%: przyjęte**, bo na jednostkę krawędzi bez zmian, a przyrost dają pręty bliskie i grubsze niż piksel. Zapisz to w PR.
3. **Kurtyny zasłaniające Akwedukt i warsztat z 65-95 m: przyjęte.** Warunek 20 i 50 m zostaje.
4. Obie blokady testów (kierunek poszerzenia pręta liczony z tekstu shadera, `ROD_LOOK.day` z obu stron) i pięć drobnych luk z listy popraw w tej rundzie; potem własny przegląd mutacjami każdego podpięcia w shaderze szyldów i w `patrol-world.ts`.
5. **Koi i kapsuły nocą:** w S/pm/p3b2/ark.png mury obok okien dalej są prawie czarne; podnieś je do tego samego zakresu 20-28 co Jarzmo i zbiorniki, warsztat z 16 też. Ocena obrazu ma pierwszeństwo, jeśli mówi co innego.
6. Scal origin/main (mrok jest tam od #2089, w jego plikach bierz stronę main) przed bramkami. Zdjęcia: jedna przeglądarka, tylko kadry, które się zmieniły, bo kolejka czeka po 45 minut.

## Runda 4, krótka poprawka po trzeciej ocenie obrazu (26.12, 02:00)
Ocena: głębia okien 7,5; sylwetka 7; okno obok fasady 8; ściany 6,5; kurtyny 7,5; korony 7,5; dzień 7; zgodność 6,5. Pełne uwagi: dziennik przebiegu wf_f1d1b20b-fca, drugi wynik. Arkusze: S/oc/*.png. Każdy punkt osobny commit z testem.
1. Oranżeria: lampa ucięta ścianą boczną (`greenRoom`, warunek `z > hit.x`). Rozstaw lamp od środka sali; test: żadna kula nie przecina ściany bocznej ani szprosa rzędu.
2. Pręty kurtyn: zieleń ma być zielona (#39ff8a; domieszka `ROD_LOOK.share` dla zieleni 0 do 0,08), pręt szerszy niż 3 piksele ma jasny rdzeń (ok. 60% ku bieli) i miękką barwną obwódkę; daleko czyste barwy.
3. Rzędy deptaka z zestawami barw jak we wzorze: pierwszy cztery barwy, drugi turkus z fioletem, trzeci fiolet z różem (zmienia decyzję 1 z pierwszej oceny).
4. Pręt nie przecina szyldu karaoke: odstęp od ściany z szyldem 1,6 do 1,8 m albo pominięte pręty przed szyldem. Kable lampionów nie tną końców prętów zachodniego rzędu (przesuń rząd ok. 0,3 m).
5. Oranżeria czytana jako jedna sala: żebra i donice na jednej wysokości przez wszystkie dolne pola, druga osoba, zapalony wachlarz szczytu, cienkie szprosy i co trzeci gruby.
6. Opaski łuków, gzymsy i szprosy ciemnych okien chłodno liliowe i ok. 2 razy jaśniejsze od muru; nasycenie murów do barw karty bez podnoszenia jasności (kamienice pod spodem są ciemne, nadbudowa nie może być jaśniejsza niż teraz).
7. Dzień: kule w oranżerii zgaszone, `ROD_LOOK.day` ok. 1,3.
8. Podaj procent zasłonięcia koron Koi, Fali i Akweduktu po poszerzeniu prętów do 2 pikseli.
Limit trójkątów 8500 i wywołania rysowania bez zmian; 0 innych pikseli bez parametru. Reszta uwag (Jarzmo, zbiorniki, kapsuły, Nawis, wysokie sale Koi) idzie do P3a-3.
9. Luki testów z trzeciej kontroli kodu (kod PRZYJĘTY na 3bbdd563, jeden mały commit): (a) `paneRoom` `kind < 1.5` → `0.5` przechodzi, porównaj `superPane` z `capsuleRoom`; (b) `rises` w patrol-flight.ts `lifts?.[end]` → `[0]` przechodzi, sprawdź zejście także na końcu pasa; (c) `planNeonLines(..., lite)` w cell-builder.ts, telefon nie dostaje linek bez prętów; (d) normalne obu stron linki w `drawCurtainLine`; (e) plama pod półką oranżerii, cień nadproża w `glazed`, zanikanie ościeża `deep`.
10. Ostatnia lampa w sali Koi też jest ucięta na bocznej ścianie (`l.x < size.x` w `paneRoom`): ta sama poprawka co w punkcie 1.
11. Opis PR S/pr-p3b2.md: dopisz migotanie main obok gałęzi (50 m od zachodu 0,296 → 0,325%, mega 0,328 → 0,359%, wycinek kurtyn 0,42 → 0,69%), popraw „szczyty 0%”: Fala 0%, Akwedukt 3,4% z 50 m od zachodu.
Zakres pracy: ok. 2 h. Nie powtarzaj wszystkich dawnych mutacji, tylko nowe i te z plików, które zmieniasz. Nowe pręty i lampy mierz też na migotanie: nie gorsze niż w rundzie 3.


## Domknięcie po rundzie 4 (26.12, 06:20)
HEAD ef982ba0d. Pełne uwagi obrazu i kontroli kodu z numerami, miejscami i liczbami: S/p3b2-r4-ocena.json (przeczytaj całe). Rób tylko poniższe, każde osobnym commitem z testem, który pada bez zmiany:
1. **Blokada kontroli kodu:** lampy galerii r1156579 zgodne między łukami (`hung` 1.65 albo szerokość sali jedna dla całej sali, co jest prostsze i pewniejsze). Test po wszystkich dziewięciu domach: szyby jednej sali dają tę samą liczbę lamp, a lampy leżą w tym samym miejscu ściany do 0,2 m.
2. **Obraz 1:** trzy lampy oranżerii całe także przy patrzeniu w górę z ulicy, z 9 m i z 12 m wysokości. Test z promieniem w górę o nachyleniu 0,4 i 0,9, w bok i poziomo. Jeśli żadne jedno położenie nie daje całych lamp z każdego z tych miejsc, wybierz widok z ulicy i z 9 m, a resztę zapisz liczbą.
3. **Obraz 2, 3 i 4:** szczyt oranżerii z wachlarzem szprosów (kod w shaderze jest, szyba nie mówi, że jest łukiem), cieńsza rama, gładszy łuk, bez czarnej dziury w dolnym polu. Limit 8500 trójkątów stoi.
4. **Obraz 6 i 7:** donica bez dwóch ukośnych belek przy bocznych ścianach, roślina nie przechodzi przez twarz osoby, osoby nie stoją jedna na drugiej.
5. **Obraz 15, 16, 17 i 18:** opaska nocą ok. 2 razy jaśniejsza od muru, za dnia o połowę mniej liliowego, rdza zbiorników spokojniejsza (ok. 1,3), poręcz ciemna i gęstsza zamiast brązowej listwy.
6. **Luki testów z kontroli kodu:** pięć mutacji, które przechodzą (liście donicy na ścianach bocznych, odbicie drugiej osoby, osoba za ścianą, `max` w superNight, zwornik łuku). Popraw komentarz przy `lampStep`.
7. **Opis PR (S/pr-p3b2.md):** warsztat w67499276 z 50 m od zachodu zasłonięty w 6,8% (w rundzie 3 było 0%); tabela ocen rundy 4 i lista tego, co zostaje na P3a-3, P1c i P1d-2 (uwagi 5, 8, 9, 11, 14, 19, 20, 23, 24).
Bez parametru dalej 0 różnych pikseli. Arkusz S/pm/p3b2/ark5.png: wzór | runda 4 | po, kadry: oranżeria z 9 m, z ulicy i od szczytu, Jarzmo, galeria r1156579 (oko 374,12,-92), klinika nocą i dniem, wodociąg. Zwięźle: jeden przebieg bramek na końcu, mutacje tylko nowych progów.
