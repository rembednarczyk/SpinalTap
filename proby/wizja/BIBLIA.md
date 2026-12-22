# Lublin 2077: biblia artystyczna wycinka „po wyjściu z kliniki Moriego”

## Zadanie od użytkownika (dosłownie)
„Mam dla Ciebie wyzwanie graficzne. Zaprojektuj nową szatę graficzną na malutkim wycinku gry - ignoruj wszelkie ograniczenia zdefiniowane w projekcie jako docelową firmę - chcę poznać Twoją wizję tego świata Lubina w przyszłości cyberpunkowej. Proponuję fragment centrum po wyjściu z kliniki Moriego. Możesz podać kilka wariantów”
„Weź lepsze ujęcie na budynki zdobienia i megabudowle”
Wniosek: bohaterem kadru są BUDYNKI, ICH ZDOBIENIA I MEGABUDOWLE. Styl, budżet i zasady NPR z repozytorium nie obowiązują.

## Teza
Lublin nie potrzebuje pożyczonego Tokio. Technologia obrosła kamienice jak następna warstwa tynku, a nad kalenicami wyrosło drugie miasto. Cztery warstwy, od dołu:
1. parter 2077: szyldy, rury, wejścia, ludzie;
2. prawdziwa kamienica: pilastry, gzymsy, opaski okien, konsole, balkony, tynk, spod którego wychodzi cegła;
3. nadbudowa ponad gzymsem: attyki, dobudówki, maszty, tarasy;
4. megabudowla na osi za Bramą Krakowską i nad dachami: 300-900 m, w mgle, z czytelną skalą (okna, tramwaje linowe, ptaki).

## Wspólny język form: renesans lubelski
Sklepienia lubelskich i okolicznych kościołów z XVI i XVII w. mają sieć stiukowych listew: gwiazdy, serca, koła, kwadraty, rozety na skrzyżowaniach. U nas ta sieć jest wszędzie w trzech skalach: ornament przy oknie (cm), krata i attyka (m), egzoszkielet megabudowli (setki metrów). Dołóż: koziołka i winorośl z herbu miasta, attyki, kartusze, kute balkony. To ma być znak rozpoznawczy tego świata. Żadnych generycznych szklanych wieżowców.

## Zakazy
- Dominująca magenta z cyjanem, fioletowa noc, losowe kanji, siatka „hologramu”, szachownica świecących okien, glitch, czarny kontur na wszystkim.
- Kopiowanie konkretnych dzieł (plakatów, fresków). Bierzemy technikę i ducha, rysunek jest własny.
- Wizerunki Chrystusa, Matki Boskiej i rozpoznawalnych świętych. Postacie z polichromii są wymyślone: patroni rzemiosł roku 2077.
- Tekst z błędami. Polskie znaki muszą być poprawne.

## Miejsce (współrzędne gry, metry)
Oś x na wschód, y w górę, z na PÓŁNOC (gra ma układ lewoskrętny). three.js jest prawoskrętny: przy eksporcie z → −z, inaczej miasto wyjdzie w lustrzanym odbiciu. Sprawdź: stojąc twarzą na wschód (ku Bramie Krakowskiej) klinika jest po LEWEJ, Neon Koi po PRAWEJ.
- Klinika Moriego: północna pierzeja, elewacja z = −72,5, drzwi (321,4; −73,6). Kamienica w67499277.
- Neon Koi: południowa pierzeja, elewacja z = −94, drzwi (315; −92,9). Kamienica w66330644.
- Deptak z płyt granitowych szeroki ok. 21 m, y ok. −0,5. Obok RAMEN, PACHINKO, KUSURI, CHLEB POWSZEDNI.
- Na wschodzie Plac Łokietka (412; −100) i Brama Krakowska (472; −91), prawdziwa bryła: ceglana wieża z ośmiobokiem i barokowym hełmem. Na zachodzie Plac Litewski (85; −23).
- Rekwizyty: właz z parą (312; −83), Ume z miotłą (328,5; −76,8), ławki, donice, drzewa.
Dane: obrysy i wysokości w /home/user/SpinalTap/packages/app/public/map/*.json i data/osm, data/gugik. Karta miejsca: docs/lokacje/deptak-krakowskie.md, brama: docs/lokacje/brama-krakowska.md.

## Kadry (id: nazwa)
- `mega` (główny): kamera nisko (0,5-1,5 m), szeroki kąt, przy północnej pierzei, na wschód i w górę: z boku z bliska zdobiona elewacja, w głębi Brama Krakowska, nad nią i nad dachami megabudowla wypełniająca dużą część nieba.
- `zdobienia`: elewacja kamienicy kliniki z bliska, z dołu w górę: portal, okna, gzyms, attyka.
- `prog`: pierwszy krok z kliniki, Seki tyłem w kadrze (sylwetka albo model), przed nią deptak i Neon Koi, w górze nadbudowa.
- `dachy`: znad kalenicy, drugie miasto i megabudowla w całości, deptak jako szczelina w dole.
Każdy kadr działa w poziomie (16:9) i w pionie (9:16): pion wydobywa wysokość. Wariant może poprawić kamerę kadru, jeśli kompozycja zyska.

## Wariant 1: POLICHROMIA („Miasto maluje swoich patronów”)
Punkt wyjścia: Kaplica Trójcy Świętej na lubelskim Zamku, gotycka budowla z bizantyńsko-ruskimi freskami z 1418 r. Takiego spotkania nie ma nigdzie indziej.
Świat: reklama stała się malowidłem. Pigment pamięta i sam się przemalowuje, korporacje zamawiają patronów swoich usług na całe elewacje.
Pora: niebieska godzina tuż po deszczu. Niebo jest sklepieniem: lapis z równo rozłożonymi złotymi gwiazdami, spięte świetlnymi żebrami, które wyrastają z gzymsów po obu stronach i robią z deptaka nawę.
Paleta: lapis #16294f, malachit #2f6b5a, ochra #c08a3a, cynober #a8371f, kość #e8d9bc, umbra #3a2418, złoto płatkowe jako jedyne „światło”.
Technika: tynk i tempera. Żadnego czarnego konturu, rysunek linią umbry o zmiennej grubości, światła kładzione białym kreskowaniem, spękania, ubytki odsłaniające cegłę i miedziane przewody. Złoto reaguje na kąt patrzenia i zapala się przy ruchu kamery.
Megabudowla: IKONOSTAS, ściana miasto za Bramą Krakowską, wysoka na 600 m, w rzędach nisz wielkości kamienic. W niszach postacie patronów (chirurżka z chromowaną dłonią, kurier z anteną, piekarka z cebularzem jak słońce), między rzędami pas ulic i ogrodów. Szkielet z lubelskiej sieci stiukowej, złocony.
Zdobienia: nad drzwiami kliniki patronka chirurgii 2077, elewacja Neon Koi z karpiem, który płynie przez całą fasadę w złocie i cynobrze, nimby wokół głów przechodniów mówią o frakcji i stanie wszczepów (kształt i kolor nimbu to informacja dla gracza).

## Wariant 2: PLAKAT („Miasto wycięte nożyczkami”)
Punkt wyjścia: polska szkoła plakatu, litografia i wycinanka. Własny rysunek, humor i lekka groza.
Świat: rząd i firmy mówią do ludzi obrazkiem, bo ekranom nikt nie wierzy. Miasto jest z papieru, farby i gniewu.
Pora: jasny, chłodny DZIEŃ po deszczu, niebo koloru papieru. Cyberpunk w pełnym świetle.
Paleta: papier #efe5cf, tusz #17130f, cynober #df3d1e, musztarda #e5b02a, zieleń butelkowa #1e4a3a, blady błękit #a9c4c9. Najwyżej pięć farb w kadrze, nadruk farby na farbę daje kolory pośrednie.
Technika: płaskie płaszczyzny z krawędzią nożyczek i cieniem kartki, przesunięty pasowany kolor, ziarno kamienia litograficznego, pociągnięcia pędzla, rysunek „oddycha” na 8 klatkach na sekundę. Perspektywa prawdziwa, faktura papierowa. Okna to wycięte, każde inne. Litery malowane pędzlem na całe piętra.
Megabudowla: KOZIOŁEK, budynek w kształcie kozła z herbu Lublina, 700 m, wspina się na winorośl z arkologii; grona to kapsuły mieszkalne, w oku siedzi ktoś, kto patrzy na deptak i wodzi za kamerą. Ma być zabawny i niepokojący naraz. Na szyi i grzbiecie wzór lubelskiej sieci z papierowych listew.
Zdobienia: elewacje z rytmem wycinanki i wielkich liter, KOI jako ryba złożona z trzech liter, klinika z dłonią, której palce są narzędziami. Drony Tessenu to papierowe ptaki z jednym okiem.

## Wariant 3: LINOSKOCZKOWIE („Miasto wisi na linach”)
Punkt wyjścia: lubelscy sztukmistrze i chodzenie po linie między kamienicami, sieć trakcyjna trolejbusów, światło żarówki w mokrym granicie i nokturny Czechowicza.
Świat: grunt się skończył, więc miasto powiesiło się na linach. Prąd, wiadomości i ludzie chodzą górą.
Pora: głęboka noc po ulewie, przejaśnienie, pełnia. Srebrny księżyc na dachach, ciepło tylko w szkle lamp.
Paleta: noc #0c1512 do #1d2f2c, srebro #b9c6c4, bursztyn żarnika #ffb765, mleczne szkło #ffe9c8, karmin trolejbusu #b3202a jako jeden akcent.
Technika: kinowy realizm. PBR, mgła z objętością wokół lamp, mokry granit z prawdziwym odbiciem, głębia ostrości, ziarno filmu, żadnego konturu. Światło ma źródło, reszta zostaje w cieniu.
Megabudowla: ŻYRANDOL, dzielnica zawieszona na linach między trzema masztami po 900 m stojącymi wokół Starego Miasta. Obręcze z lubelskiej sieci, od nich zwisają kamienice, ogrody i tysiące lamp jak kryształy. Trolejbusy wjeżdżają po linach w górę z karminowymi światłami. Światło żyrandola kładzie się na dachach.
Zdobienia: stiuki i kute balkony w bocznym świetle, między gzymsami setki lin z lampami z mlecznego szkła, płótna z drukiem (żagle, które łapią światło), linoskoczek z latarnią przechodzący nad deptakiem dokładnie w kadrze `mega`.

## Poprzeczka
Oceniamy zrzut, a nie opis. Każdy wariant ma wyglądać jak kadr koncepcyjny z dobrego studia i ma być rozpoznawalny po miniaturze 200 px. Najpierw kompozycja i wartości (jasne/ciemne w trzech planach), potem kolor, na końcu detal. Bliski plan musi mieć prawdziwy detal, daleki ma mieć skalę. Jeśli coś wygląda jak klocek z teksturą, to jest niedokończone.

## Wariant 4: PEŁNA MOC („Ta sama gra, bez hamulców”), dopisany 22.12 na prośbę użytkownika
Słowa użytkownika: „Czy wizje graficzne dostaną również podkręconą wersję obecnego setupu? Zdjęte ograniczenia technologiczne, natomiast klimat pozostaje”.
id: `pelna-moc`, nazwa na stronie: „Pełna moc”. Gracz ma od razu powiedzieć: „to jest nasza gra, tylko tak, jak ją sobie wyobrażałem”.
**Co zostaje bez dyskusji:** rysunek jak w kinowym anime z lat 90. (referencja projektu: Ghost in the Shell), dwa twarde pasma światła, czarna kreska, noc na deptaku, fioletoworóżowa mgła Krakowskiego Przedmieścia, ciepłe okna, latarnie pastorały, japońskie szyldy obok polskich, rzędy świetlnych sznurów nad deptakiem, drzewa, ogródki z parasolami, mokre płyty, dalekie miasto z hologramami, postacie Seki, Moriego i Ume w swoich kolorach. Źródła: packages/engine/src/npr (toon-shader.ts, presets.ts, district-palette.ts, grading.ts, lighting.ts), renderer/far-city.ts, docs/lokacje/deptak-krakowskie.md i zrzuty z gry w shots/dzis/.
**Co znika:** limit wywołań rysowania i trójkątów, płaskie ściany bez głębi, pikselowe odbicia, prostokątne okna bez wnętrz, uproszczone sylwetki, jednakowa grubość kreski, puste niebo.
**Kierunek:** tło malowane gwaszem jak plansza filmowa (pociągnięcia, przejścia, plamy koloru w cieniu, zacieki), a na nim czysty rysunek na celuloidzie: kreska o zmiennej grubości z charakterem ręki, mocna na sylwetce, cienka w detalu, zanikająca w mgle. Światło neonów naprawdę kładzie się na tynku i stiukach, w mokrym granicie jest prawdziwe rozmyte odbicie z pasmami, mgła ma objętość i warstwy, deszcz i para łapią kolor szyldu, wnętrza za oknami mają głębię i ludzi, każda kamienica ma cztery warstwy z Tezy. Szyldy nakładają się w głąb ulicy jak w Hongkongu, z polskimi nazwami z gry.
**Megabudowla:** dzisiejsze dalekie miasto z gry podniesione do pełnej skali: za Bramą Krakowską stoi arkologia Tessenu z lubelskim rodowodem (attyki i sieć stiukowa jako żebra), oklejona dobudówkami, kablami i ekranami, z ruchem powietrznym i światłami ostrzegawczymi. Własna sylwetka, inna niż Ikonostas, Koziołek i Żyrandol, bo ma należeć do tej gry, a nie do nowej wizji.
**Zakazy BIBLII w tym wariancie:** magenta z cyjanem, fioletowa noc, kontur i japońskie znaki są DOZWOLONE, bo to klimat gry. Znaki muszą być prawdziwymi słowami pasującymi do lokalu (np. 居酒屋, 薬局, ラーメン), nigdy losowe. Kolor ma mieć hierarchię: jedna dominanta i akcenty, około 60% cienia, 30% światła, 10% neonu (docs/zasady-lokacji.md §13).
**Porównanie:** przy tym wariancie strona pokazuje też „Dziś w grze”, czyli zrzut z obecnej wersji z tego samego miejsca.
