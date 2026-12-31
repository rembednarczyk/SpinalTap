# E8s: nowa Seki z generatora według wzoru użytkownika z 29.12 (ADR-0132)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/seki-gra, gałąź feat/adr0132-e8s-seki z origin/main (worktree istnieje). Pełny ruch Seki (#2211) wchodzi na main w trakcie: scal main, gdy to nastąpi, i dopiero wtedy mierz klipy; do tej pory pracuj nad modelem i nie ruszaj `renderer/clips`, `full-*`, `model-rig.ts`. Praca CIĘŻKA.

## Wzór
`/root/wzor-seki/cialo.jpg` i `/root/wzor-seki/glowa.jpg` (obejrzyj oba w całości), opis i pomiar: `docs/plany/seki-wzor-29-12.md`. Grafiki tylko do patrzenia i mierzenia: nie trafiają do repo, gałęzi, PR-a, na GitHub ani do S (S jest kopiowane do publicznej gałęzi). Arkusze „wzór | model” też trzymasz w `/root/wzor-seki/arkusze/`.
Decyzje użytkownika 29.12: nowy wygląd i strój według wzoru; „Drugi od początku, to modyfikacje po wypadku na samym starcie”: pełen zestaw wszczepów z arkusza głowy od początku gry, jedna wersja głowy i szyi. Wszczepy są wyglądem, bez premii i puli cyberware.
**Do gry model wchodzi dopiero po zgodzie użytkownika na arkusz wzór | model.** Ten brief obejmuje tylko obraz.

## Porcja 1 (obraz, kolejność)
1. **Ciało** z siatki generatora jak Mori, dorosła kobieta 27 lat, wzrost dzisiejszy. Szerokości z tabeli pomiaru ±1 punkt procentowy: szyja, barki, talia, biodra, uda, łydki. Granice ADR-0132 i decyzji 22.12: naturalna dorosła sylwetka w ubraniu roboczym, bez obcisłości i bez kadrów skupionych na ciele.
2. **Głowa:** twarz, szare oczy, brwi, włosy i spinka według arkusza 2. Punkt wyjścia S/gen22/seki/blisko-dzis (malowanie, porty, sprężyny włosów). Miny i sylaby działają jak dziś.
3. **Wszczepy głowy i szyi:** czujniki nad uszami, listwy na policzkach, płyta krtani, porty po bokach szyi, trzy pary portów na karku ze ścieżkami, płyta kręgosłupa, szwy na obojczykach. Kształt własny, bez kopiowania istniejących postaci. Kark ma czytać się z kamery gry (3 m za plecami).
4. **Strój:** kurtka z S/gen22/stroj/talia-3 (krój, znak, odblaski, rozdarcia); nowe spodnie, ochraniacze kolan i buty według arkusza 1. Elementy ubrań przez wspólny moduł `garments/`, każdy osobną warstwą; `GarmentSlot` zostaje.
5. Kołnierz odsłania kark. Hełm, kaptur, plecak v2, maska i okulary z ekwipunku nie przecinają czujników ani płyty kręgosłupa (pokaż po jednym kadrze).

## Kopie i prywatność
Katalog roboczy to `/root/wzor-seki/praca`. Arkuszy z grafiką użytkownika ani jej wycinków nie zapisuj w S, w worktree (także jako pliki nieśledzone, bo kopia zapasowa je wysyła), w PR-ze ani w opisach zadań na GitHubie. Skrypty budowy, kartę postaci (`chars/seki/`) i gotowe modele zatwierdzaj w gałęzi często: kontener może zniknąć.

## Miary
Do 20 000 trójkątów (limit jak Mori; dzisiejsza Seki 34 395), do 5 materiałów, plik do 2 MiB, ≥500 tekseli na metr, wersja KTX2 w budżecie pamięci. Łatki silnika S/gen22/stroj/spodnie-2/{obrys_po,ramiona_po}.diff (obrys, `armsOut` 12) oceń, czy dalej potrzebne po pełnym ruchu.
Bez zmiany poz rąk i klipów: pełny ruch Seki jest świeżo przyjęty. Pokaż przenikanie i odległość dłoni od ciała w klipach przed i po.

## Obraz do oceny
`pnpm podglad:postac <vrm> --arkusze orto` (dołóż widok z góry i z dołu, żeby było siedem jak we wzorze; osobny commit narzędzia), zbliżenia głowy z arkusza 2, kadry gry: 3 i 10 m od tyłu i z przodu, dzień i noc, `?look=full` i bez, `high` i `low`. Arkusz „wzór | dziś | nowy” dla użytkownika. Cel oceny ≥8/10 za zgodność ze wzorem, osobno głowa, sylwetka, strój.

## Potem, w osobnej porcji (nie teraz)
Wejście do gry: `models/seki.vrm`, manifest, `credits.ts`, ikona, ekran nowej gry, tabele dłoni i leżenia przeliczone dla nowego pliku, migawka NPR, testy z listy E7 (S/brief-0132-e7.md, „Dopisane 29.12”), propozycja 1–2 kwestii Moriego o wszczepach (PL i EN) do zgody użytkownika.

## Runda 4 (decyzja użytkownika 30.12: „Seki zgodnie z Twoimi uwagami, z wyjątkiem wszczepów - niech zostaną jak są”)
- **Wszczepy zostają bez zmian:** czujniki nad uszami, listwy, płyta krtani, porty, ścieżki, płyta kręgosłupa, szwy. Nie zmieniasz ich kształtu, położenia, barwy ani wielkości, nie oceniasz ich i nie poprawiasz „przy okazji”. Odsłonięcie listwy i ucha przez węższe pasmo włosów jest zamierzone. Włosy nie mogą przecinać czujników.
- **Do zrobienia:** wszystkie uwagi z `/root/wzor-seki/praca/uwagi-runda4.md`: włosy (pasmo, ucho, grzywka, dół boba, barwa i połysk, końce z góry), twarz (brwi, usta, rzęsy i tęczówki, barwa cienia), skóra karku w słońcu, strój (dekolt koszulki, ochraniacze kolan, spodnie, łydki, buty). Sylwetki nie ruszasz poza łydką w nogawce.
- Arkusz `ark4.png` jak ark3: wzór, dziś, nowa; głowa z pięciu stron obok wzoru w tej samej skali i pod tym samym kątem.
- main scalony z #2211 (pełny ruch Seki): sprawdź model w chodzie, biegu i przewrocie, kilka klatek na arkuszu; do tego kadr z plecakiem, kapturem i maską.
- Po tej rundzie użytkownik ogląda arkusz niezależnie od oceny.

## Runda 5 (decyzja użytkownika 30.12: „Tak zgadzam się na piątą rundę Seki”, wąska)
- **Zakres, nic ponad to:** włosy z przodu (szerokość przy policzkach i żuchwie, wypełnienie przerwy za uchem bez prześwitów, grzywka, strzępki i dolna krawędź), usta (czarna kropka, linia ust, szpic dolnej wargi, barwa), brzeg koszulki i dół rozcięcia kurtki wyżej, ochraniacze kolan (jaśniejsza płyta, zaokrąglone rogi, wypukłość), pomarańczowy punkt i czarne kropki na kurtce Hebi. Pełna lista z liczbami: `/root/wzor-seki/praca/uwagi-runda5.md`.
- **Bez zmian:** wszczepy (kształt, miejsce, barwa), oczy, brwi, uszy, skóra i jej barwa, tył włosów i podwinięcie do karku, sylwetka, spodnie, buty, reszta kurtki. Profil z boku był przyjęty: po poszerzeniu przodu pasmo w profilu zostaje na 18-24 % szerokości głowy, ucho i policzek odsłonięte, włosy nie przecinają czujników.
- Zacznij od zmierzenia obrysu włosów z przodu na wzorze na pięciu wysokościach (brew, oko, nos, usta, żuchwa) i tych samych na modelu, w częściach wysokości głowy; po zmianie różnica najwyżej 5 % na każdej. Wpisz tabelę do raportu.
- Sprawdź przenikania: runda 3 miała 19, runda 4 ma 22; po tej rundzie najwyżej 19. Trójkąty najwyżej 20 000, plik do 2 MiB.
- Arkusz `ark5.png`: wzór, runda 4, runda 5 (głowa z pięciu stron, siedem widoków ciała, gra z 1 i 3 m w dzień i w nocy, usta przy minach neutralnej, a, i; kurtka Hebi od tyłu; trzy klatki biegu). Zbliżenia ust i kolan w pełnej rozdzielczości obejrzyj sam przed oddaniem.
- Commit autora wyłącznie w gałęzi `feat/adr0132-e8s-seki`; wzorów użytkownika nie kopiujesz do worktree, do S ani na GitHub.

## Runda 6 (decyzja użytkownika 31.12: „Tak, zrób szóstą rundę Seki. Upewnij się, że Seki ma kobiece kształty - podkreślone pośladki i wydatniejszy biust. Wszczep na szyi też nie powinien się nagle ucinać tylko być zintegrowany z ciałem”)
- **Zakres:** `/root/wzor-seki/praca/uwagi-runda6.md`, w kolejności: sylwetka, wszczep szyi, włosy, usta i strój. Ta decyzja wygrywa z „sylwetki nie ruszasz” i „wszczepy bez zmian” z rund 4 i 5, ale tylko dla sylwetki i szyi.
- Sylwetkę pokaż najpierw sam sobie jednym arkuszem orto (przód, 3/4, bok, tył) obok rundy 5 i popraw liczby, zanim ruszysz włosy.
- Trójkąty najwyżej 20 000, plik do 2 MiB, przenikania w podglądzie najwyżej 19 (runda 5: 18).
- Arkusz `ark6.png`: wzór, runda 5, runda 6 (głowa z pięciu stron, szyja z przodu, z 3/4 i z tyłu z bliska w kadrze od brody do obojczyków, siedem widoków ciała, gra z 1 i 3 m w dzień i w nocy z przodu, z boku i z tyłu, usta neutralne, a, i; kurtka Hebi od tyłu; trzy klatki biegu). Obejrzyj wszystko w pełnej rozdzielczości przed oddaniem.
- Katalog scratchpad jest wspólny: własne pliki pomocnicze trzymaj w `/root/wzor-seki/praca/r6/`, nie nadpisuj cudzych. Wzorów użytkownika nie kopiujesz do worktree, do S ani na GitHub.


## Runda 7 (decyzja użytkownika 31.12: „Siódma runda na Seki”, wąska)
- **Zakres:** `/root/wzor-seki/praca/uwagi-runda7.md`, nic ponad to. Sylwetka i szyja z rundy 6 zostają co do wierzchołka; pokaż to porównaniem siatek.
- Zacznij od scalenia origin/main. Obrys włosów zmierz na wzorze i na modelu na pięciu wysokościach (brew, oko, nos, usta, żuchwa) z przodu, z boku i z 3/4; różnica najwyżej 5 % wysokości głowy, tabela w raporcie.
- Trójkąty najwyżej 20 000, plik do 2 MiB, przenikania w podglądzie nie więcej niż w rundzie 6 poza punktem 7, który ma spaść.
- Arkusz `ark7.png`: wzór, runda 6, runda 7: głowa z ośmiu stron co 45 stopni w tej samej skali, gra z 1 i 3 m z przodu, boku i tyłu w dzień i w nocy, kamizelka balistyczna z przodu, z 3/4 i z boku, kurtka Hebi, trzy klatki biegu i chodu.
- Pliki pomocnicze w `/root/wzor-seki/praca/r7/`. Wzorów użytkownika nie kopiujesz do worktree, do S ani na GitHub. Kadry pokazują postać w całości albo samą głowę i strój roboczy, bez kadrów skupionych na ciele.

## Runda 8 (decyzja użytkownika 31.12: „Tak, zrób ósmą rundę Seki nową metodą. Biust mniejszy”)
Uwagi oceny 7 w całości: `/root/wzor-seki/praca/uwagi-runda8.md`. Gałąź i worktree te same (8b34286e1), najpierw scal origin/main. Runda 7 dopisywała poprawki do starej fryzury i kamizelki i pogorszyła tył; teraz obie rzeczy powstają od nowa.
1. **Włosy, nowa metoda.** Nie poprawiaj `hairdo.py` kosmyk po kosmyku. Zbuduj całą fryzurę jako jedną zamkniętą powłokę rozpiętą na obrysach zdjętych ze wzoru `glowa.jpg` (przód, 3/4, profil, tył; obrys co 1 cm wysokości, przeliczony na głowę modelu), z promieni od środka głowy: jedna gładka masa od czubka przez czujnik do żuchwy, która bez przerwy przechodzi w długie przednie końce.
   - Najpierw sama powłoka bez kosmyków, z miarami: tył od ucha do krawędzi ok. 0,49 wysokości głowy, dół z tyłu na 0,85-0,92, linia dołu opada od karku ku twarzy; obrys na pięciu wysokościach (brew, oko, nos, usta, żuchwa) w każdym widoku do 5 % wysokości głowy od wzoru. Dopóki tabela się nie zgadza, nie dodawaj detalu.
   - Potem nacięcia w samej powłoce: grzywka z łukiem 2-3 kosmyków do bocznego pasma, brwi odsłonięte jak w rundzie 7, końce pasm w 1-2 szpicach, dół z tyłu z nacięciami 5-10 mm co 1,5-2,5 cm o nierównej szerokości, jeden odstający kosmyk na stronę wychodzący z obrysu na wysokości nosa.
   - Zakazane: pęk za uchem, wolne kosmyki wiszące osobno, pionowa przerwa ze skórą w 3/4 z tyłu, czarne skrawki w rogach, kolce przy brodzie.
   - Spinka, czujniki, połysk i kolor zostają. Ucho widać jak we wzorze. Włosy nie wchodzą w kołnierz i barki w staniu, chodzie, biegu i obrocie głowy.
2. **Kamizelka balistyczna, nowa bryła** zamiast pogrubionej warstwy: płyta przednia i tylna o grubości 1,5-2 cm z domkniętymi brzegami, obszycie 1 cm w ciemniejszym tonie, 2-3 poziome taśmy co 4-5 cm, naramienniki 5-6 cm, boczny pas 8-10 cm łączący przód z tyłem, dół 3-4 cm nad paskiem, dekolt jedną gładką krzywą. Kołnierz, klapa i zamek kurtki schowane pod nią (maska trójkątów). Kontur tej samej grubości co na kurtce. Styl ze świata gry, bez napisów. Zmierz i pokaż też innych noszących kamizelkę i kurtkę Hebi: ich wygląd nie może się pogorszyć.
3. **Biust mniejszy** (użytkownik): miejscowe wysunięcie w `shape.py` (`BUST`) z 24,5 mm na ok. 10 mm, wcięcie żeber pod nim (`RIBS`) w tej samej proporcji, łagodna, okrągła krzywa bez stożka; punkt odniesienia to profil tułowia na `cialo.jpg`. Cień na kurtce i zaszewki dopasuj. Zwolnionego miejsca nie zostawiaj jako szczeliny między kurtką a koszulką. Pośladki, talia, szyja i nogi z rundy 6 zostają.
4. **Biodra:** obwód wraca do 104,7 cm; nogawka zwężona dopiero od wysokości dłoni w dół, najwyżej o 15 mm. Dłonie w spodniach najwyżej 17 i 45 mm.
5. Kropki na kurtce Hebi przy pachach: wyłącz obrys w pasie 2 cm wzdłuż szwu rękawa.
- **Bez zmian:** twarz, szyja z wszczepem, porty, kurtka kuriera poza dopasowaniem do punktu 3, spodnie, buty. Dorosła, naturalna postać w stroju roboczym, bez obcisłości.
- **Limity:** 20 000 trójkątów, plik do 2 MiB, przenikania nie więcej niż w rundzie 7. Mniej trójkątów na fryzurze jest dozwolone.
- **Arkusz `ark8.png`:** wzór, runda 6, runda 8: głowa z ośmiu stron w tej samej skali, tabela obrysów, kamizelka z przodu, 3/4, boku i tyłu, sylwetka z siedmiu stron obok wzoru, gra z 1 i 3 m w dzień i w nocy (przód, bok, 3/4 z tyłu, tył), trzy klatki biegu i chodu. Kadry pokazują postać w całości albo samą głowę i strój roboczy, bez kadrów skupionych na ciele. Pliki pomocnicze w `/root/wzor-seki/praca/r8/`, wzorów nie kopiujesz poza `/root/wzor-seki`.


## Runda 9 (tylko włosy). Zgoda użytkownika 31.12: „Robimy dziewiątą rundę Seki na włosy - dłuższe z tyłu, fajnie będą ukazywać szyję podczas ruchu”
Punkt wyjścia: 3d78cf6e5. Pełne uwagi z liczbami: /root/wzor-seki/praca/uwagi-runda9.md (punkty „WŁOSY”). Metoda jednej powłoki zostaje. Kamizelka, sylwetka, biust, biodra, twarz, wszczepy i strój są zamrożone: różnica poza włosami to błąd.
1. **Najpierw miara.** Tabela obrysów mierzy dziś tylko szerokości. Dopisz wysokość dolnej krawędzi w pięciu miejscach (środek karku, 2,5 i 5 cm od środka, przy uchu, koniec przedniego pasma) dla tyłu, profilu i 3/4 oraz szerokość masy za uchem. Wzór i model w tej samej skali głowy. Bez tej tabeli nie oddawaj.
2. Tył dłuższy o 2,5-3 cm: środek 0,82-0,85 wysokości głowy, przy uszach 0,92-0,94.
3. Dół z tyłu łukiem przechodzi w przednie pasma, uskok najwyżej 0,5 cm, pasmo zamknięte gładką ścianką, 1-2 szpice zamiast zębów. Kąt żuchwy zakryty.
4. Masa za uchem szersza o 2-2,5 cm, dalekie pasmo w 3/4 pełne, powłoka przy czujniku szersza o 0,8-1 cm (czujnik wystaje najwyżej 0,5 cm).
5. Całe ucho widoczne z konturem i płatkiem. Kosmyki szerokie u nasady zamiast drucików. Z tyłu 7-9 ciemnych klinów i nacięcia krawędzi.
6. Po wydłużeniu sprawdź na nowo obrót głowy o 40 stopni i pochylenie o 22 wobec kołnierza kurtki, kamizelki i kurtki Hebi: włosy leżą na kołnierzu, nie w nim.
7. **Włosy w ruchu odsłaniają szyję (życzenie użytkownika).** W spoczynku dłuższy tył zakrywa górę karku, a w biegu, przy zwrocie głowy i nagłym zatrzymaniu dół włosów odchodzi od karku i na chwilę pokazuje szyję z portami, potem spokojnie wraca. Łańcuchy `HairJoint` i `renderer/spring-bones.ts` już są: rozdziel dół powłoki na nie (tył osobno od boków), dobierz sztywność, tłumienie i wagi. Dół ma iść jako masa z kilkoma większymi pasmami, bez drucików, bez rozrywania powłoki i bez pokazywania jej wnętrza ani skóry głowy. Zmierz: odchylenie dolnej krawędzi od karku w staniu (do 0,5 cm), chodzie (ok. 1-2 cm), biegu (ok. 3-5 cm) i po zatrzymaniu (powrót do 0,6 s, najwyżej jedno wyraźne dobujanie); 0 wierzchołków w szyi, kołnierzu i portach głębiej niż 3 mm. To samo przy 30 i 60 klatkach. Ruch tylko włosów: kości ciała i klipy bez zmian.
8. **Film** 12-15 s, 30 kl./s, podpisy po polsku: chód, bieg, zwrot głowy, zatrzymanie, z tyłu i z 3/4 od tyłu, z odległości kamery gry i z 1,5 m. Zapisz /root/wzor-seki/praca/film9.mp4. Oceniaj ruch na filmie, nie na pojedynczych kadrach.
Kadr rozstrzygający: gra z 1, 2 i 3 m od tyłu i z 3/4 od tyłu, dzień i noc, obok wzoru. Drobiazgi kamizelki i kropki Hebi zostają na porcję wejścia do gry.

## Runda 10 (wąska). Zgoda użytkownika 31.12: „Tak, zrób dziesiątą rundę Seki. Zmniejsz jej trochę pośladki”
Pełne uwagi recenzenta: /root/wzor-seki/praca/uwagi-runda10.md. Punkt wyjścia: gałąź na ce8fdb40a, arkusz ark9.jpg, film9.mp4. Oceny rundy 9: tył 8, boki 5, przód 7, ruch 6. Robisz cztery rzeczy, w tej kolejności:
1. **Ucho z ukosa od tyłu (rozstrzyga).** Od 20 do 90 stopni od tyłu, co 10 stopni, po obu stronach: albo jeden ciągły łuk brzegu ucha szerokości 0,8-1,2 cm z konturem, albo ucho zakryte w całości. Zero odciętych skrawków skóry. Krawędź powłoki za uchem cofnij o 1-1,2 cm i zejdź nią przy małżowinie pod powierzchnię ucha. Zszyj przednią i tylną część powyżej czujnika (uskok do 2 mm, wspólne normalne), żeby nocne światło krawędziowe nie rysowało szwu od czubka do kołnierza. Haczykowatą kreskę za uchem w profilu usuń.
2. **Szyja w biegu, widok zza pleców (rozstrzyga, życzenie użytkownika).** W biegu i sprincie środek dolnej krawędzi tyłu unosi się o 1,5-2,5 cm ponad położenie w staniu, przy odchyleniu do tyłu 3-5 cm (sprint najwyżej 5,5), w chodzie 0,5-1 cm w rytmie kroku. Miara: widoczna wysokość szyi od tyłu w biegu co najmniej 1,2 raza większa niż w staniu, a porty widać. Powrót po zatrzymaniu do 0,6 s, jedno dobujanie, tak samo przy 30 i 60 klatkach.
3. **Pośladki trochę mniejsze (życzenie użytkownika).** `SEAT` w `shape.py`: wysunięcie z 26,5 mm na ok. 18 mm, `LOINS` i fałda pod pośladkiem w tej samej proporcji, szerokość bioder i talia bez zmian. Zostaje naturalny, okrągły kształt dorosłej, wysportowanej osoby, bez spłaszczenia. Spodnie, kieszenie, pas, kabura i dół kurtki leżą na nowym kształcie bez szczelin i przenikań; tkaninę i kości miękkie sprawdź w chodzie i kucnięciu. Pokaż profil i widok od tyłu przed i po w tej samej skali, z wymiarem w mm.
4. **Kształt włosów, tylko gdy starczy czasu:** środek tyłu 82-83 % (dziś 85), przy uchu 93-94 % (dziś 96), dolne 4-5 cm podwinięte do karku (masa na ustach 33-38 %, dziś 49), kosmyk za uchem wtopiony w powłokę. Trójkąt żuchwy z ukosa zakryty.
Reszta postaci zamrożona: twarz, wszczepy, biust, kamizelka, kurtka poza dolną krawędzią, dłonie, buty. Kołnierz Hebi przy skrajnym ruchu głowy do 3 mm.
Film /root/wzor-seki/praca/film10.mp4: chód, bieg i sprint prosto zza pleców z kamery gry i z 1,5 m, bieg z ukosa, zwrot samej głowy, zatrzymanie. Arkusz ark10.jpg: włosy jak w rundzie 9 i dodatkowo sylwetka przed i po (profil, tył, z ukosa). Kadry i liczby rób zgodnie z zasadami: postać w stroju roboczym, bez ujęć skupionych na ciele.
