Okna nadbudów przy klinice mają głębię jak okna fasad, ich mury widać nocą, a w głębi deptaku wiszą gęste kurtyny neonów z wizji. Całość jest za `?look=elewacje` (i w `?look=full,elewacje`). Bez parametru gra się nie zmienia.

Mrok (P1b) jest już na main, gałąź ma go w sobie.

## Co widać
- **Okna nadbudów (G-2089):** szyba jest cofnięta o 16 cm. Widać jaśniejszą opaskę z kreską, jasny parapet, ościeże, ramę, szprosy z grubością i pokój za szybą. W każdej sali stoi jedna osoba blisko szyby.
- **Oranżeria:** pięć rzędów szyb do kalenicy, złote sterczyny, lampy w dwóch rzędach i kilka roślin zamiast gęstwiny.
- **Mury:** granat, śliwka, zgaszona zieleń i rdza z karty wizji, własna siła światła nadbudów w nocy. Widać gzymsy, słupki, szwy i nity. Mroku dla reszty miasta to nie zmienia.
- **Wodociąg i Jarzmo:** po dwa świecące wizjery w zbiorniku i trzy zapalone okna w wiszącym domu.
- **Neon Koi:** zewnętrzne łuki mają jaśniejszą opaskę, a światło sali wchodzi na całą grubość muru. Wcześniej było tam czarno.
- **Światło okien i lamp** leży na tarasach, cokołach i pod podestami, i jest ciepłe. Połowa tych plam była dotąd odwrócona tyłem do widza i nikt ich nie widział.
- **Kurtyny neonów (G-2086):** sześć stałych rzędów na deptaku, po trzy co 12-13 m, linka 9,4-9,8 m nad brukiem. Pręt co 0,45 m, krótki nad środkiem ulicy, długi przy ścianach, cztery czyste barwy wizji na przemian.
- Telefon ma tę samą głębię szyb. Kurtyn na telefonie nie ma, tak jak dotąd.

## Jak to działa
- `npr/toon-panes.ts`: osobna funkcja `superPane` w tym samym materiale, a nie gałąź w `facadeRoom`. Fasada liczy okno z siatki ściany, a nadbudowa ma je zapisane w rogach wielokąta. Uzasadnienie jest w ADR-0143.
- Wnęka, opaska, rama, szprosy i balustrada powstają w shaderze, bez nowych wierzchołków.
- `mapcity/neon-curtain.ts`: stałe rzędy `CURTAIN_ROWS` i losowe kurtyny poza deptakiem. Pręt nie jest węższy niż 2 piksele, z tym słabszym światłem. Odchyla się w stronę neonu dzielnicy o jedną czwartą, bez utraty jasności i nasycenia.
- Niskie patrole przelatują nad rzędami kurtyn: pas wznosi się do 5,7 m i wraca (`LEAP_SLOPE`, `PatrolLane.lifts`). Losowe kurtyny omijają jak dotąd. Z parametrem i bez niego jest 11 pasów w tych samych miejscach.

## Pomiary
| | przed | po |
|---|---|---|
| trójkąty nadbudów z bliska (limit 8500) | 8378 | 8350 |
| trójkąty nadbudów na telefonie | 931 | 956 |
| najniższy pręt kurtyny nad ulicą, całe miasto | 0,6 m | 3,40 m |
| szczyty Koi i Fali zasłonięte kurtyną, 20 i 50 m | do 11,1% | 0% |
| skaczące piksele, 50 m od zachodu, runda 2 i teraz | 1,82% | 1,75% |
| skaczące piksele, deptak na wschód, runda 2 i teraz | 2,11% | 2,09% |
| wywołania rysowania, Koi z ulicy i deptak | 186 i 221 | 186 i 221 |
| czas klatki, jakość high, bez karty graficznej: Koi z ulicy | 2,0 s | 1,9 s |
| czas klatki, jakość high, bez karty graficznej: deptak | 2,6 s | 2,4 s |
| mediana jasności muru nocą (0-255), Neon Koi | 6 | 29 |
| to samo, kapsuły hotelu | 5 | 26 |
| to samo, warsztat | 12 | 33 |
| to samo, Jarzmo | 8 | 23 |

- **Paralaksa:** przy przesunięciu oka o 0,5 m tylna ściana przesuwa się względem ramy tak jak na fasadzie, z dokładnością do 7% (test po obu stronach progu).
- **Bez parametru:** trzy kadry nocą przy zatrzymanym czasie shaderów. Neon Koi: 0 innych pikseli względem main. W dwóch pozostałych różnice są takie same jak między dwoma przebiegami samego main (najwyżej 94 piksele odstające o ponad 8 z 255, w rogu kadru).

## Świadomie zostawione
- Odbicie prętów na bruku (P1c), światło neonów na ścianach kamienic (P1d-2), kreska i malunek kamienic (P3a-3).

## Sprawdzone
- `pnpm gates`: padło 0 z 7.
- Dowód: testy szyb, światła i kurtyn padają bez zmiany i przechodzą z nią.
- Mutacje rundy 3: 91 wierszy w `docs/mutacje/adr0143-p3b2-r3.json`; siedem przeszło, dopisałem testy i teraz padają. Z listy 199 z wcześniejszych rund powtórzone 59 w zmienionych plikach, wszystkie padają. Znaczniki `ROD_SEED` i `LAMP_SEED` nie mają testu wartości, bo inna liczba działa tak samo.
- Migawka `nadbudowy-2077.png` jest nowa i obejrzana.
- Szeroki kadr od zachodu ma nieco więcej skaczących pikseli niż main (w poprzednim pomiarze 0,434%, po rundzie 2 0,538%), bo ma więcej krawędzi; przyjęte. Skala tabeli jest inna: liczę piksele odstające o ponad 32 z 255 od średniej sąsiednich przesunięć oka o 3 cm.
- Czas klatki: renderer programowy, różnice mieszczą się w szumie.
- Nie sprawdzone: prawdziwa karta graficzna i prawdziwy telefon.

Zdjęcia porównawcze (wzór, przed, po): `pm/p3b2/ark.png` i `pm/p3b2/kurtyny.png` w scratchpadzie sesji.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
