# ADR-0132 E3f: materiały i luźne części ubrań
S=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad
Zasady: S/brief-rules.md. ADR: docs/adr/0132 (wiersze E3e, E3f, E3d i warunek E3f). Start po scaleniu E3e, z najnowszego origin/main; worktree /home/user/SpinalTap/.claude/worktrees/gen-material, gałąź feat/adr0132-e3f-materialy.

## Cel (użytkownik, 24.12)
„Zdefiniowania fizyki i symulacji materiałów i to by ułatwiło?”, potem „Tak, dopisz ten etap przed E3d”. Fartuch kosztował trzy rundy, bo jeden stały zestaw wag ma pasować do stania, biegu i kucania.

## Trzy małe PR-y zamiast jednego dużego, potem płaszcz
1. **Karty materiałów i wzór** (tylko narzędzia): `materials/<klucz>.json` dla bawełny, dżinsu, płótna, skóry, gumy i wełny płaszczowej: grubość, ciężar, sztywność na zgięciu, tarcie, luz od warstwy pod spodem, brzeg. Liczby rozsiane dziś w garments/*.json i drape.py przechodzą do kart bez zmiany kształtu ubrań (te same bajty). Symulacja tkaniny w Blenderze (4.0.2, `/usr/bin/blender`, bez okna, stałe ziarno i liczba wątków) daje wzór dla fartucha w tych samych pozach; `drape.py` porównany z nią liczbowo. Jeśli Blender nie jest powtarzalny co do bajta, wzór służy tylko do miary i nie trafia do pliku postaci.
2. **Łańcuszki w grze:** dwa lub trzy łańcuszki kości w dole płachty, liczone przez istniejące `spring-bones.ts`, odpychane przez uda i kolana. Dziś kolizje to kule; sprawdź, czy wystarczą, zanim dodasz kapsułę. Uwaga na regułę spódnic (ruch w górę i w dół idzie z postacią) i na `maxAngle`. Poza bliskim zasięgiem i na `low` wraca stała wersja, bez skoku przy przejściu.
3. **Film i koszt:** trzy wersje obok siebie w staniu, chodzie, biegu, zwrocie, siadzie i kucaniu, z przodu i z boku; koszt procesora na postać w narzędziu pomiarowym oraz przelicznik na 1, 5 i 12 postaci. Bez zgody użytkownika łańcuszki nie wchodzą do pliku Moriego.
4. **Próbny płaszcz do kolan** (użytkownik, 24.12: „płaszcze mogą wrócić”), osobny PR po wyborze z filmu, Mori na niego nie czeka: rozcięcie z tyłu, poły na łańcuszkach, siad i kucanie bez przebicia, broń w ręce i chwyt oburęczny, dorosły manekin. Najpierw film dla użytkownika, do gry nic nie wchodzi.

## Warunki przyjęcia
Z ADR-u, wiersz E3f. Do tego: kości pomocnicze nie psują retargetu, twarzy, dłoni ani limitu materiałów; dziecko i Seki bez kości ciała (G-2005) dalej bez nich, ale z tkaniną; brak drgań po teleporcie, wczytaniu, pauzie i zwolnionym czasie; mutacje z obu stron progów, dowód, że testy padają bez zmiany.

## Kolizje i poza zakresem
G-2011 (ręce) zmienia packages/engine/src/renderer clips i pozy, nie sprężyny. Poza zakresem: ruch ciała (E3d), przydział płaszczy postaciom i tłumowi, wejście Moriego do gry (E7).

## Oddanie
Arkusze i film: S/0132-e3f/. PR-y: S/pr-0132-e3f-{1,2,3}.md bez nagłówka z tytułem. Główki manekinów, wszyscy dorośli, kadry na ubranie.

## Przejęte z oceny E3e (24.12)
Schodek rąbka fartucha między udami w chodzie i biegu (kreska robi z niego rozcięcie) i szelki odstające od pleców do 5 cm: pierwszy rozwiązują łańcuszki albo dodatkowy rząd punktów w środku dołu (PR 2), drugie popraw w PR 1 razem z limitem 2,5 cm (to jedyna dozwolona zmiana kształtu w PR 1, osobny commit).

## Kolory stroju Moriego (użytkownik, 24.12): „Tak, rozjaśnij spodnie i zostaw jaśniejszą koszulę”
W PR 1, osobny commit: spodnie jaśniejsze o jeden stopień wartości, ten sam odcień granatu, tak żeby z 3 m w rendererze gry (dzień i noc) było widać kolana i szew, a spodnie dalej były ciemniejsze od koszuli. Koszula zostaje w kolorach biblioteki (#4c686c, #62807f); karta Moriego przejmuje te wartości zamiast #3f5558 i #354a4d. Arkusz przed i po z 1,5 m i 3 m.

## Przejęte z kontroli PR 1 (25.12), dla PR 2
- Opadanie `drape.hung`, czyli cel nauki fartucha, wchodzi w spodnie pod paskiem: klęk lewy 23 cm², prawy 108, siad 7, do 1,5 cm w głąb; w staniu rozciąga płótno o 4,9 cm (G-2100). Nie bierz go za cel łańcuszków bez poprawki; wzór z Blendera ma 0. Pole mierz `garmentcheck.within`.
- Największe odchylenia dzisiejszej płachty od wzoru: bieg 26,1 cm, klęk 36,1 i 28,9 cm. Od nich mają zejść łańcuszki.
- Progi w testach zawsze z obu stron; mutacja „miara zwraca 0” ma padać.
- `garmentcheck.within` bez `np.abs` przechodzi testy: dodaj próbkę z siatką odwróconą na lewą stronę. Luz dżinsu (`materials/dzins.json` i `basewear.THIGH`) zwiąż testem jak bawełnę.

## Wybór użytkownika z filmu (25.12): „Przyjmuje łańcuszki i rząd punktów dla obydwu”
Wersja C (łańcuszki z rzędem punktów) obowiązuje we wszystkich ruchach: stanie, chód, bieg, zwrot, siad, kucanie. Wersji mieszanej nie robimy. Stała płachta zostaje tylko daleko i na `low`. Wersja B (bez rzędu punktów) odpada.
Trwająca runda i jej druga kontrola rozliczają mechanizm, testy i liczby. Kucanie, siad, rąbek i usunięcie B robi następna gałąź według `S/brief-0132-e3f3.md`; ich brak nie blokuje obecnego PR, bo żadna postać gry łańcuszków nie ma.
