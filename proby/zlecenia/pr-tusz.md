Kreska i cień kontaktowy na jakości `high` czytają na karcie około jednej trzeciej mniej danych na piksel (Krakowskie 50,3 → 33,0), a obraz zostaje ten sam: 0 innych pikseli w 61 porównanych klatkach, także przy nieparzystym rozmiarze telefonu (ADR-0079). Na telefonie użytkownika te przebiegi trzymają klatkę: 4,5 ms na Rynku i 5,1 ms na Krakowskim (z drugim rysowaniem miasta). Ile ubędzie na telefonie, pokaże dopiero pomiar.

## Koszt przebiegów
Odczyty tekstur na piksel ekranu, 1833 × 789, dzisiejszy wygląd. Policzone licznikiem wstawionym do programów gry i main, na tych samych klatkach.

| Przebieg | Cel | Najczęstsza droga: przed → po | Najgorsza: przed → po | Średnio na Krakowskim: przed → po |
|---|---|---|---|---|
| cień kontaktowy | połowa rozdzielczości, RGBA8 → **R8** | 2 (ściana), bez zmian | 14 (podłoga), bez zmian | 1,4 → 1,4 (na piksel ekranu, czyli ćwierć) |
| rozmycie cienia | pełna, RGBA8 | **33 → 17** | 33, bez zmian | **31,0 → 17,4** |
| kreska | pełna, RGBA8 | **19 → 15** | 19, bez zmian | 17,9 → 14,2 |
| **razem** | 3 przełączenia celu, 0 kopii, 3 wywołania, bez zmian | | | **50,3 → 33,0 (-34%)** |

- Rynek 49,8 → 33,0 (-34%), dach 37,8 → 24,8 (-34%), klinika z postacią blisko 53,1 → 36,7 (-31%), jedenaście położeń na ulicy z kamerą nad chodnikiem -28% do -32%.
- Niebo: cień 1, rozmycie 1, kreska 2 odczyty, jak dotąd.
- Żaden odczyt nie zależy od wyniku innego odczytu (współrzędne liczą się z pozycji piksela), ani przed, ani po.
- Najdroższe jest rozmycie: idzie w pełnej rozdzielczości, a większość pikseli nie ma pod próbkami żadnego cienia (Krakowskie i Rynek 82-85%, położenia na ulicy 69-83%, klinika 80%, dach 64%, bo tam 30% obrazu to niebo z własnym wyjściem).
- `medium` ma samą kreskę (11 odczytów), `low` nie ma żadnego z tych przebiegów. Bez zmian.
- `?look=full`: ta sama oszczędność w rozmyciu, kreska próbna bez zmian, razem -12% do -17%.

## Co wzięte
1. **Rozmycie czyta najpierw szesnaście udziałów cienia, a głębokości tylko wtedy, gdy któryś jest niezerowy.** Gdy wszystkie są zerem, wynik też jest zerem, bez względu na głębokości. Udziały idą tym samym zwykłym odczytem, z tych samych miejsc i z wejścia bez filtra jak na main, więc teksel przy granicy dalej wybiera karta.
2. **Kreska nie waży cienia głębokościami, gdy żaden z czterech rogów nie sięga twardego stopnia.** Ich średnia też go nie sięga.
3. **Udział cienia w jednym bajcie zamiast czterech.** Shader i tak używa jednego kanału; zapis na przebieg spada do ćwierci.
4. Głębokość za warunkiem czyta się z podanym poziomem tekstury (`depthTexel`). Zwykły odczyt ma tam wartość nieokreśloną.

## Ten sam obraz
W tej samej klatce i na tym samym cieniu: rozmycie i kreska programami z main (na cieniu przepisanym do RGBA8, jak tam) oraz programami z gałęzi, bajty wyniku porównane. Obok main narysowany dwa razy, jako miara szumu.

| Wygląd | Klatki | Inne piksele, gałąź wobec main | Ponad próg 0,2 | Main wobec main |
|---|---|---|---|---|
| dziś, `high`, 1833 × 789 | 32 | **0** | **0** | 0 |
| dziś, `high`, 1283 × 553 | 19 | **0** | **0** | 0 |
| dziś, `high`, 1280 × 720 | 10 | **0** | **0** | 0 |
| `medium`, 1833 × 789 | 8 | **0** | **0** | 0 |
| `?look=full`, 1833 × 789 i 1280 × 720 | 14 | 0-39 | 6 w jednej klatce, w reszcie 0 | 0-39, w tej samej klatce też 6 |
| `?look=full,farba`, 1833 × 789 | 4 | 3-26 | 1 w jednej klatce, w reszcie 0 | 7-26, w tej samej klatce też 1 |
| `low` | przebiegów nie ma | | | |

- Miejsca: Krakowskie, Rynek z ulicy i z góry, dach, klinika oraz seria z ulicy (dziesięć kolejnych położeń kamery co 0,9 m i 0,25 rad, razem z okiem (292,7; 2,4; -82,3), w którym poprzednia wersja miała 14 pikseli ponad próg). 13:00 i 22:00; w `full` i `full,farba` część miejsc.
- W `full` kreska próbna z main sama nie rysuje dwa razy tego samego. Różnica gałęzi wobec main jest tej samej wielkości.
- Samo rozmycie różni się w pojedynczych kadrach (dachy, Rynek z góry, niebo) w 1-25 pikselach, do 13/255, mimo tego samego wejścia; po twardym stopniu kreski nie zostaje z tego nic. Przyczyną jest nieokreślony odczyt głębokości z main (punkt 4): rozmycie z main z samą tą podmianą daje wynik gałęzi bajt w bajt.
- Niezależna kontrola dołożyła 19 innych klatek (dachy, mega, sylwetka od dołu, obrót kamery, deszcz, rozmiary od 507 × 901 do 1833 × 789, zmiana okna i utrata kontekstu): 0 innych pikseli po kresce.
- Porównanie szło na `49e0e0256`; shadery i przebieg są od tamtej pory te same.
- Cień kontaktowy ma ten sam program co na main. Sam daje na niektórych klatkach do 13 innych pikseli między dwoma rysunkami, dlatego porównanie bierze jeden cień dla obu wersji.

## Czas na maszynie bez karty
SwiftShader na GitHubie, program z main i z gałęzi na przemian, mediana z trzech par na klatkę. **Na telefonie to domysł**: karta liczy odczyty i pamięć inaczej niż procesor.

| | Trzy przebiegi razem, po / przed: mediana (rozrzut) | Rozmycie, Krakowskie 13:00 | Kreska, tamże |
|---|---|---|---|
| dziś, 1833 × 789 | 0,59 (0,54-0,66) | 205 → 55 ms | 178 → 168 ms |
| dziś, 1280 × 720 | 0,59 (0,56-0,64) | 126 → 37 ms | 107 → 104 ms |
| `medium` | 1,00 (0,97-1,00) | nie ma | bez zmian |
| `?look=full` i `full,farba` | 0,92 (0,89-0,96) | 208 → 57 ms (1833 × 789) | bez zmian |

W `?look=full` kreska próbna kosztuje w SwiftShader ok. 9 razy tyle co dzisiejsza (1,6 s wobec 0,18 s przy 1833 × 789), więc tam rozmycie to mała część.

`?koszt=karta` mówi dalej prawdę: „bufor geometrii stoi, kreska rysuje” i „bez kreski i bufora geometrii” włączają i zdejmują te same przebiegi w tej samej kolejności. Liczba wywołań i przełączeń się nie zmieniła. Kontrola przełączyła oba okna w grze: `still` zostawia każdy przebieg po razie na klatkę, `ink` zdejmuje wszystkie trzy, potem wracają. Całego pomiaru z czasem karty nie puszczano.

## Co odrzucone
Liczby pikseli z prób na wcześniejszych wersjach tej gałęzi.

| Droga | Dlaczego nie |
|---|---|
| pytanie o cień czterema odczytami z filtrem (na Krakowskim 23,1 zamiast 33,0 odczytu) | wejście musi wtedy mieć filtr, a teksel wybiera shader. Na nieparzystym rozmiarze próbka leży na granicy dwóch tekseli i shader bierze inny niż karta: do 1625 innych pikseli dziś, do 14 ponad próg 0,2 (1833 × 789, Krakowskie), do 26 przy 1283 × 553. Stałe przesunięcie nie pomaga |
| rozmycie w połowie rozdzielczości (ćwierć pikseli) | 82-49 560 innych pikseli, w klinice do 64 ponad próg |
| cień kontaktowy z podanym poziomem głębokości | 68-58 477 innych pikseli, ponad próg 0 dziś i do 4 w `full`; usuwa wartość nieokreśloną z main, więc warto pokazać użytkownikowi osobno |
| wyjście z kreski i cienia za ich zasięgiem (70 m) | próba zmieniała 150 pikseli kreski i 1187 cienia (Krakowskie, 640 × 360), a do tej drogi należy 1-3% obrazu |
| skrót stopnia w kresce próbnej | przesuwał do 9 pikseli ponad próg (1833 × 789, Rynek), bo jej odczyty stoją za własnymi warunkami |
| wspólny przebieg kreski i cienia | cień liczy się w połowie rozdzielczości; w pełnej kosztowałby cztery razy tyle |
| `invalidateFramebuffer` dla głębokości celów obrazu i bufora | obraz bez zmian, ale Babylon 9.32 tego nie robi, trzeba wejść w zmianę celu; zysk tylko na karcie kafelkowej, tu nie do zmierzenia. Szacunek z rozmiarów: do ok. 17 MB zapisu na klatkę przy 1833 × 789 (2 próbki obrazu i jedna bufora po 4 B). Dobra następna próba za `?koszt=` |

## Drugie rysowanie miasta (K1), notatka
- Odpadły: bufor z próbek obrazu, normalne z głębokości, bufor do 70 albo 75 m. Każda zmienia obraz.
- Zostaje **to samo drugie rysowanie, tylko taniej**: te same trójkąty i kolejność, więc te same piksele.
- (a) Osobny wąski strumień wierzchołków (pozycja i normalna) dla nieruchomych bloków. Karta czyta wtedy ok. 24 B zamiast całego wierzchołka. Ok. 150 linii i dodatkowa pamięć na kopię.
- (b) Mniej wywołań w samym buforze: bloki bez wycinanych tekstur złączone na komórkę. Na Krakowskim to okno zdejmuje 209 wywołań, przy ok. 14 µs na wywołanie to do 2,9 z 3,4 ms, więc koszt może siedzieć w procesorze, a nie w karcie. Ok. 250 linii, z przebudową przy strumieniu kafli.
- Ryzyko dla obrazu: kolejność przy równej głębokości (b) i zaokrąglenie pozycji po przeliczeniu do wspólnego układu (b). W (a) żadne, gdy liczby są te same.
- Najpierw pomiar: przy `still` rozdzielić procesor i kartę. Bez niego nie wiadomo, czy brać (a), czy (b).
- Wszystkie liczby kosztu w tej notatce to szacunek.

## Testy
- `ink-reads.test.ts`: oba programy na procesorze, z policzonymi odczytami. Rozmycie wobec dawnego programu piksel w piksel na parzystych i nieparzystych rozmiarach i przy brzegach, oraz **te same miejsca odczytu udziałów**: tekstura w teście nie pokaże wyboru karty na granicy tekseli, więc test pilnuje, że shader sam teksela nie wybiera. Do tego udział 1/255 pod każdą z szesnastu próbek i tuż obok, stopień po obu stronach progu, kreska próbna z kompletem odczytów, wejście bez filtra i jego format oraz komplet uniformów i samplerów przebiegu.
- Nieparzysta wysokość na prawdziwym WebGL (SwiftShader) sprawdzona raz, skryptem spoza repozytorium: tabela wyżej, https://github.com/rembednarczyk/SpinalTap/actions/runs/52057484562. Stałego testu w przeglądarce nie dokładam.
- Mutacje: 32 z 32 pada (`docs/mutacje/adr0079-tusz.json`, https://github.com/rembednarczyk/SpinalTap/actions/runs/52057555785), 33. (odczyt głębokości bez WebGL2) sprawdzona osobno lokalnie.
- Bramki: `pnpm gates` zielone na `6ba2dbd45` (pełne testy pakietów w CI).

## Czego nie sprawdzono
- Telefonu ani żadnej prawdziwej karty: `?koszt=karta` na Rynku i `?koszt=karta,ulica` na Krakowskim, przed i po.
- `full,farba` o 22:00 i w 1280 × 720 oraz `medium` w 1280 × 720 po ostatniej zmianie. Seria 1283 × 553 o 22:00 skończyła się na ósmym z jedenastu położeń (limit czasu).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
