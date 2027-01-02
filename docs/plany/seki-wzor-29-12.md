# Seki: wzór wyglądu i stroju z 29.12 (ADR-0132 E8s)

Użytkownik, 29.12: „Przesyłam Ci nowe grafiki referencyjne jak zmienimy wygląd i strój Seki”. Dwa arkusze widoków: cała postać i głowa. Grafik nie ma w repozytorium (`/root/wzor-seki/` w kontenerze sesji, kopia w wiadomości użytkownika); tu jest ich opis i pomiar. Zastępują twarz „Blisko dziś” i dwa porty na karku z 22.12. Wiek (27 lat) i granice stroju z ADR-0132 zostają.

## Głowa (arkusz 2 rozstrzyga)
- Twarz dorosła, poważna: proste, zdecydowane brwi nachylone do środka, węższe oczy niż dziś, tęczówki **szare** (dziś pomarańczowobrązowe), wyraźny nos i żuchwa, usta w stonowanym różu.
- Włosy granatowoczarne, bob do żuchwy: postrzępiona grzywka, przednie pasma dłuższe, do szyi, końcówki na bokach lekko wywinięte, równy tył nad karkiem. Pomarańczowa spinka po lewej stronie głowy zostaje.
- Wszczepy, metal w chłodnej szarości: podłużny czujnik nad każdym uchem; cienka listwa na kości policzkowej przed uchem; płyta krtani od brody do mostka z segmentów; mały port po obu stronach szyi; na karku trzy pary okrągłych portów połączonych ścieżkami i płyta kręgosłupa pod nimi; cienkie szwy na obojczykach z okrągłym węzłem.

**Od początku gry (użytkownik, 29.12):** „Drugi od początku, to modyfikacje po wypadku na samym starcie”. Pełen zestaw z arkusza 2 jest na postaci od przebudzenia u Moriego: to on ją poskładał po wypadku (`m0.ink`, plan §fabuła). Jedna wersja głowy i szyi, bez wariantów. Wszczepy z fabuły są wyglądem i nie zajmują puli cyberware.

## Strój (arkusz 1)
Układ „Ostatniego kursu” bez zmian: fioletowa kurtka z pomarańczową podszewką klapy, pas skrosowany przez pierś, naramiennik po prawej, odblask na ramionach i plecach, znak paczki z nadpaleniem, prawy rękaw podwinięty, lewy długi. Różnice wobec naszego modelu:
- spodnie robocze luźniejsze, z fałdami, ściągnięte nad butem, kieszeń także na lewym udzie;
- ochraniacze kolan węższe i twardsze, z płytą, na dwóch paskach;
- buty wojskowe: wyższe, sznurowane, z grubszą podeszwą i bieżnikiem;
- kolory spokojniejsze, spodnie oliwkowobrązowe, kreska cienka i równa.

## Pomiar sylwetki (szerokości w % wzrostu, `podglad:postac --arkusze orto`)
| miejsce | wzór | nasz model | zmiana |
|---|---|---|---|
| szyja z boku, 18 % od góry | 8,1 | 6,3 | +29 % |
| barki z rękawami, 25 % | 26,8–27,7 | 24,6 | +9–13 % |
| kurtka z boku, 32 % | 13,8 | 12,2 | +13 % |
| talia, 37 % | 17,1 | 16,3 | +5 % |
| biodra, 46 % | 20,8 | 21,1 | runda 6 (31.12): podkreślone pośladki; 1.01 dopasowane do obrysu, zob. niżej |
| udo, 62 % | 8,9 | 7,8 | +14 % |
| łydka z nogawką, 78 % | 7,6 | 6,5 | +17 % |
| but z boku, 95 % | 10,5 | 8,8 | +19 % |

**Biodra (użytkownik, 1.01):** „spróbuj sam zmniejszyć Seki pośladki, a w zasadzie dopasować ją do grafiki referencyjnej. Zostaw wyakcentowane kształty”. Mierzone z boku od linii udo–lędźwie: wzór 4,3 cm, było 7,1, jest 5,1 razem z grubością spodni; pod pośladkiem, na 0,76 m: wzór 1,3 cm, było 3,1, jest 1,5. Szerokość bioder na 0,84 m z 36,9 na 36,0 cm (wzór 33), talia węższa o ok. 6 mm. Węższych bioder nie ma, bo `arm-room.ts` przestaje wtedy uznawać rąbek kurtki za odstający i ręce wiszą inaczej. Ręce wiszą o 0,6° bliżej w chodzie i do 1,2° bliżej w biegu, dłonie do 8 mm; obejrzane na klatkach chodu i biegu obok dawnego modelu. Liczby są w `shape.py` (`SEAT`, `UNDER`, `HIPS`, `WAIST`).

Głowa z włosami ma podobną wielkość (różnica do 7 %). **Runda 8 (użytkownik, 31.12):** biust mniejszy niż w rundzie 6, wysunięcie ok. 1 cm. **Runda 6 (użytkownik, 31.12):** wydatniejszy biust i podkreślone pośladki w granicach z 22.12, a wszczep szyi ma być zintegrowany z ciałem, bez nagłego ucięcia; pozostałe wszczepy bez zmian. Sylwetka jest bardziej wysportowana: szersze barki, mocniejsza szyja i ramiona, więcej materiału w nogawkach. Pomiar z grafiki 1344 × 756, dokładność ok. 0,3 punktu.

## Ciało pod strojem (E14a, 02.01)
- Jedna siatka: tors, ramiona, dłonie, nogi i stopy, otwarta przy szyi, na której leży jej własna szyja z wszczepem. Obrys według tabel `TRUNK` i `LEG` w `wholebody.py`, w spoczynku prawie cały pod dzisiejszym strojem; miejsca, które wychodzą, są w `docs/plany/warstwy-ubran.md`, „Pomiar E14a”. Gra jej jeszcze nie rysuje.
- Warstwa podstawowa, kolejność 0, pod każdym ubraniem. Krój w `baselayer.py` jako linie na siatce, kolory: góra granatowa z czarną taśmą, dół z przodu śliwkowy, z tyłu granatowy, czarny pas. Brzegi odchodzą od linii kroju najwyżej o 1,3 mm.
- Kolana bez kreski: piksel skóry ma tam ok. 4 mm, więc krótkie łuki wychodziły rozmyte.

## Strój dopasowany do ciała (użytkownik, 02.01)
Zlecenie: „dopasował ubranie Seki do tej sylwetki w bieliźnie”, „Jeszcze chyba w barkach”; wynik: „Nowa wersja tej Seki jest super”. Krok `closer.py`, zaraz po zbudowaniu ciała, przybliża do niego spodnie, kieszenie na udach, ochraniacze, kurtkę, pas i szarfę. Ciało zostaje bez zmian, nic się nie poszerza, fałdy zachowują wysokość.

| miejsce, luz nad ciałem | było | jest |
|---|---|---|
| bark (16 cm od środka) | 21 mm, pod naramiennikiem 30 | 9 mm, pod naramiennikiem 15 |
| rękaw od góry | 20–22 mm | 8–12 mm |
| dół kurtki z boku (1,0 m) | 23–25 mm | 13–14 mm |
| biodra z boku (0,85–0,90 m) | 11–14 mm | 8 mm |

- Luz jest w tabelach `LEG_ROOM`, `HIP_ROOM`, `JACKET_ROOM`, `ARM_ROOM` i `PLATE`. Gdzie materiał po przybliżeniu wszedłby w ciało, unosi się szeroką, płytką falą (najwyżej 1 cm).
- Ręce gra liczy z ubrania, więc przy węższym stroju wiszą bliżej: w chodzie 5,2° zamiast 5,7°, w biegu 2,9° zamiast 5,7°.
- Koszulka pod kurtką leży na ramieniu 7,7 mm nad skórą zamiast 9,9.

**Kołnierz (użytkownik, 02.01):** „kołnierz kurtki wcina się w ciało podczas celowania - rozważmy dodanie stojącego? lub inaczej zaprojektowanego kołnierza”. Przyczyny były trzy:
- gra ugina tkaninę pod przedramionami (`cloth-room.ts`), a kołnierz miał luz do skóry, więc przy celowaniu wchodził w kark. Teraz tkanina do 11,5 cm od osi szyi się nie ugina, pełny luz wraca od 15 cm i niżej niż 10 cm pod stawem szyi. Reguła dotyczy wszystkich postaci;
- w kołnierzu było 40 % wag barków i 34 % szyi, więc ramiona i głowa ciągnęły go w różne strony. Teraz stoi na samej klatce, razem ze skórą i metalem pod jego brzegiem (`jacket.settled`);
- z tyłu tkanina kurtki kończyła się 4 cm niżej niż po bokach i kołnierz opadał w ostre V. Karczek jest podniesiony, a stójka (`standcollar.py`) ma z tyłu równy brzeg jak na wzorze, więcej miejsca od karku i gładki dolny szew leżący na tkaninie. Górne porty karku dalej widać nad nią.

Pozy do oglądania: `pnpm podglad:postac <plik> --arkusze kolnierz` (celowanie z czterech stron, chód, bieg, postój). Test: `test_closer.py Collar`, `cloth-room.test.ts`.

## Uwagi do budowy
- Własna postać: Seki rozpoznaje się po spince, znaku kuriera, asymetrii rękawów i fiolecie. Wszczepy rysujemy po swojemu, bez kopiowania istniejących postaci.
- Kamera gry pokazuje głównie plecy i kark: najpierw porty na karku, tył kurtki, nogawki i buty.
- Kołnierz musi odsłaniać kark; hełm, kaptur i plecak trzeba sprawdzić z czujnikami nad uszami i płytą kręgosłupa.
- Widoki z góry i z dołu w arkuszu `orto` dojdą razem z tą pracą, żeby porównywać wszystkie siedem.
