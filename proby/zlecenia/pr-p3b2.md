Okna nadbudów przy klinice mają głębię jak okna fasad, ich mury widać nocą, a w głębi deptaku wiszą gęste kurtyny neonów z wizji. Całość jest za `?look=elewacje` (i w `?look=full,elewacje`). Bez parametru gra się nie zmienia.

Mrok (P1b) jest już na main, gałąź ma go w sobie.

## Co widać
- **Okna nadbudów (G-2089):** szyba jest cofnięta o 16 cm. Widać liliową opaskę z kreską, jasny parapet, ościeże, ramę, szprosy z grubością i pokój za szybą. Wszystkie szyby jednej sali pokazują tę samą salę: lampy i ludzie są w tym samym miejscu za każdą z nich, a w galerii r1156579 za środkiem każdego łuku wisi lampa.
- **Oranżeria:** jedna sala za pięcioma rzędami szyb. Donica stoi przy tylnej ścianie, dwie osoby stoją osobno i liście ich nie zasłaniają. Trzy lampy widać w całości z ulicy, z 9 m i z 12 m; patrząc mocno z ukosa albo przez szczyt, częściowo zachodzą na nie szprosy. Przez sam szczyt widać je za łukiem wachlarza, który częściowo na nie zachodzi. Szczyt jest łukiem z wachlarzem szprosów i świeci cały na złoto. Balustrada jest prawie czarna, z prętem co 0,24 m. Na dachu złote sterczyny. Dniem lampy są zgaszone.
- **Mury:** granat, śliwka, zgaszona zieleń i rdza z karty wizji, własna siła światła nadbudów w nocy. Gzymsy i opaski są chłodno liliowe, nocą dwa razy jaśniejsze od muru (zmierzone 2,07), dniem spokojniejsze. Rdza zbiorników jest mniej nasycona. Mroku dla reszty miasta to nie zmienia.
- **Wodociąg i Jarzmo:** po dwa świecące wizjery w zbiorniku i trzy zapalone okna w wiszącym domu.
- **Neon Koi:** zewnętrzne łuki mają opaskę, a światło sali wchodzi na całą grubość muru. Wcześniej było tam czarno. Lampy w sali wiszą w całości.
- **Światło okien i lamp** leży na tarasach, cokołach i pod podestami, i jest ciepłe. Połowa tych plam była dotąd odwrócona tyłem do widza i nikt ich nie widział.
- **Kurtyny neonów (G-2086):** sześć stałych rzędów na deptaku, po trzy co 12-13 m, linka 9,4-9,8 m nad brukiem. Pręt co 0,45 m, krótki nad środkiem ulicy, długi przy ścianach. Rzędy mają zestawy barw wzoru: cztery barwy, turkus z fioletem, fiolet z różem. Z bliska pręt ma biały rdzeń i miękką obwódkę. Pręty omijają szyldy na ścianach, a pierwszy zachodni rząd wisi przed kablami lampionów.
- Telefon ma tę samą głębię szyb. Kurtyn na telefonie nie ma, tak jak dotąd.

## Jak to działa
- `npr/toon-panes.ts`: osobna funkcja `superPane` w tym samym materiale, a nie gałąź w `facadeRoom`. Fasada liczy okno z siatki ściany, a nadbudowa ma je zapisane w rogach wielokąta. Uzasadnienie jest w ADR-0143.
- Wnęka, opaska, rama, szprosy i balustrada powstają w shaderze, bez nowych wierzchołków.
- `mapcity/neon-curtain.ts`: stałe rzędy `CURTAIN_ROWS` i losowe kurtyny poza deptakiem. Pręt nie jest węższy niż 2 piksele, z tym słabszym światłem. Odchyla się w stronę neonu dzielnicy o jedną czwartą, bez utraty jasności i nasycenia; zieleń nie odchyla się wcale.
- Niskie patrole przelatują nad rzędami kurtyn: pas wznosi się do 5,7 m i wraca (`LEAP_SLOPE`, `PatrolLane.lifts`). Losowe kurtyny omijają jak dotąd. Z parametrem i bez niego jest 11 pasów w tych samych miejscach.

## Pomiary
| | przed | po |
|---|---|---|
| trójkąty nadbudów z bliska (limit 8500) | 8378 | 8334 |
| trójkąty nadbudów na telefonie | 931 | 956 |
| najniższy pręt kurtyny nad ulicą, całe miasto | 0,6 m | 3,40 m |
| skaczące piksele, main i gałąź: 50 m od zachodu | 0,296% | 0,309% |
| skaczące piksele, main i gałąź: deptak na wschód | 0,328% | 0,351% |
| skaczące piksele, main i gałąź: wycinek kurtyn z 50 m | 0,42% | 0,57% |
| wywołania rysowania, Koi z ulicy i deptak (runda 3) | 186 i 221 | 186 i 221 |
| mediana jasności muru nocą (0-255), Neon Koi | 6 | 28 |
| to samo, kapsuły hotelu | 5 | 28 |
| to samo, Jarzmo | 8 | 23 |

- **Skaczące piksele** to te, które przy przesunięciu oka o 3 cm odstają od obu sąsiednich klatek o ponad 40 z 255. Gałąź ma ich trochę więcej niż main, bo ma więcej cienkich prętów. Przed ostatnią poprawką było 0,325%, 0,359% i 0,69%.
- **Korony zasłonięte prętami** (udział wierzchołków, pręt co najmniej 2 piksele). Z 20 m Koi i Fala: 0%. Z 50 m Fala: 0%, Akwedukt nad Neon Koi 4,0% od zachodu i 0% od wschodu. Najwięcej traci gołębnik (w67499274): 14,3% z 50 m od zachodu (przed ostatnią poprawką 17,2%). Warsztat (w67499276) traci 6,8% z 50 m od zachodu; przed przesunięciem prętów było to 0%. Reszta najwyżej 6,9%.
- **Paralaksa:** przy przesunięciu oka o 0,5 m tylna ściana przesuwa się względem ramy tak jak na fasadzie, z dokładnością do 7% (test po obu stronach progu).
- **Bez parametru:** dwa kadry nocą przy zatrzymanym czasie shaderów, powtórzone po ostatnich poprawkach. Neon Koi w górę: 0 innych pikseli względem main. Strona północna: 0 innych pikseli poza poświatą szyldu PACHINKO na parterze, a ta zmienia się też między przebiegami samego main. Kadr z 50 m od zachodu sprawdzony przed ostatnimi poprawkami: tyle samo różnic co między dwoma przebiegami main.
- **Ostatnie poprawki a migotanie:** przy klinice z ulicy, oko co 3 cm, skacze 1,32% pikseli, przed nimi 1,30%.

## Ocena obrazu
Czwarta ocena, przed ostatnimi poprawkami (skala do 10). Po poprawkach kontrola obejrzała kadry i przyjęła zmianę, ale nie dawała nowych ocen liczbowych.

| | ocena |
|---|---|
| głębia okien nadbudów | 8 |
| głębia i sylwetka | 7 |
| okno nadbudowy obok okna fasady | 8 |
| ściany i konstrukcja | 7 |
| kurtyny neonów | 8 |
| czytelność koron | 8 |
| dzień | 7,5 |
| zgodność ze wzorem | 6,5 |

Ostatnie poprawki dotyczą oranżerii, opasek, balustrad, rdzy i lamp w salach. Zgodność ze wzorem obniżają głównie rzeczy spoza tego etapu.

## Zostaje na później
- **P3a-3 (bryły i sale):** Jarzmo, zbiorniki, kapsuły i Nawis z większą liczbą części; puste górne połowy wysokich łuków Neon Koi; różnica między cienkim a grubym szprosem oranżerii; skośny ton na szybach i odbicie nieba w dzień.
- **P1c (bruk i powietrze):** odbicie prętów na bruku, mgła i jaśniejsze niebo, na którym będzie widać linkę kurtyny.
- **P1d-2 (światło neonów):** neony na ścianach kamienic, kreska i malunek kamienic, jaśniejszy rdzeń prętów z 20 m.
- Gęstsze sznury lampionów między kurtynami to osobne zlecenie.

## Sprawdzone
- `pnpm gates`: padło 0 z 7.
- Dowód: w rundzie 4 testy szyb, światła i kurtyn padały bez zmiany i przechodziły z nią. Dla ostatnich poprawek dowodem są mutacje.
- Niezależna kontrola ostatnich poprawek: PRZYJĘTE. Własne kadry (9), sonda lamp w dziewięciu domach, 20 własnych mutacji, 18 pada. Dwie przechodzą: lampa za ścianą końcową przy patrzeniu wzdłuż frontu i bliższa osoba widziana stromo z góry.
- Dniem opaski są nadal liliowe: nadmiar błękitu spadł o jedną trzecią, celem była połowa.
- Mutacje: 59 wierszy ostatnich poprawek w `docs/mutacje/adr0143-p3b2-r5.json`, wszystkie padają. W `adr0143-p3b2-r4.json` zostały wiersze poprzedniej rundy, po zmianie ich tekstów nie puszczałem ich ponownie.
- Przy tych testach wyszło dzielenie przez zero w liściach oranżerii (szyba bez barwy na jednej wysokości). Naprawione, z testem.
- Migawka `nadbudowy-2077.png` jest nowa i obejrzana. Jej test uruchamia grę w `beforeAll`, jak sąsiednie sceny: na CI sam start zajmował 52-63 s z limitu 90 s. Limit i próg porównania bez zmian.
- Nie sprawdzone: prawdziwa karta graficzna i prawdziwy telefon.

Zdjęcia porównawcze (wzór, przed ostatnią poprawką, po): `pm/p3b2/ark5.png` i `pm/p3b2/kurtyny4.png` w scratchpadzie sesji.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
