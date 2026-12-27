Kreska i cień kontaktowy na jakości `high` czytają na karcie około połowy mniej danych na piksel, a obraz zostaje ten sam (ADR-0079). Na telefonie użytkownika te przebiegi trzymają klatkę: 4,5 ms na Rynku i 5,1 ms na Krakowskim (z drugim rysowaniem miasta). Ile ubędzie na telefonie, pokaże dopiero pomiar.

## Koszt przebiegów
Odczyty tekstur na piksel ekranu, 1833 × 789, dzisiejszy wygląd. Udziały dróg policzone z klatek (cztery miejsca, 13:00 i 22:00).

| Przebieg | Cel | Najczęstsza droga: przed → po | Najgorsza: przed → po | Średnio na Krakowskim: przed → po |
|---|---|---|---|---|
| cień kontaktowy | połowa rozdzielczości, RGBA8 → **R8** | 2 (ściana), bez zmian | 14 (podłoga), bez zmian | 1,4 → 1,4 (na piksel ekranu, czyli ćwierć) |
| rozmycie cienia | pełna, RGBA8 | **33 → 5** | 33 → 37 | **31,0 → 7,6** |
| kreska | pełna, RGBA8 | **19 → 15** | 19, bez zmian | 17,9 → 14,2 |
| **razem** | 3 przełączenia celu, 0 kopii, 3 wywołania, bez zmian | | | **50,3 → 23,1 (-54%)** |

- Rynek 49,8 → 23,5 (-53%), dach 37,8 → 17,4 (-54%), klinika z postacią blisko 53,1 → 27,9 (-47%).
- Niebo: cień 1, rozmycie 1, kreska 2 odczyty, jak dotąd.
- Żaden odczyt nie zależy od wyniku innego odczytu (współrzędne liczą się z pozycji piksela), ani przed, ani po.
- Najdroższe było rozmycie: idzie w pełnej rozdzielczości, a 80-85% pikseli nie ma pod próbkami żadnego cienia.
- `medium` ma samą kreskę (11 odczytów), `low` nie ma żadnego z tych przebiegów. Bez zmian.
- `?look=full`: ta sama oszczędność w rozmyciu, kreska próbna bez zmian.

## Co wzięte
1. **Rozmycie pyta najpierw, czy jest co rozmywać.** Cztery odczyty z filtrem między tekselami obejmują wszystkie szesnaście próbek. Gdy suma jest zerem, wynik też jest zerem, bez względu na głębokości.
2. **Kreska nie waży cienia głębokościami, gdy żaden z czterech rogów nie sięga twardego stopnia.** Ich średnia też go nie sięga.
3. **Udział cienia w jednym bajcie zamiast czterech.** Shader i tak używa jednego kanału; zapis na przebieg spada do ćwierci.
4. Głębokość za warunkiem czyta się z podanym poziomem tekstury (`depthTexel`). Zwykły odczyt ma tam wartość nieokreśloną.

## Ten sam obraz
Każdy przebieg narysowany na tych samych wejściach programem z main i programem z gałęzi, bajty wyniku porównane; do tego cały łańcuch od cienia do kreski na własnych celach. Rynek, Krakowskie, dach, klinika; 13:00 i 22:00; 1280 × 720 i 1833 × 789.

| Wygląd | Kreska na tych samych wejściach | Cały łańcuch: piksele inne w ogóle | Ponad próg 0,2 |
|---|---|---|---|
| dziś, `high` (16 klatek) | 0 | 0-8 z 1,45 mln, najwyżej o 5/255 | **0** |
| `medium` (16 klatek) | 0 | 0 | **0** |
| `?look=full` i `full,farba`, 1833 × 789 (16 klatek po 6 par) | 0-7, tyle samo co program z main dwa razy (0-7, do 3/255) | nie mierzone po ostatniej poprawce | **0** (kreska) |
| `low` | przebiegów nie ma | | |

- **Skąd te kilka pikseli dziś:** na nieparzystej szerokości próbka rozmycia trafia dokładnie w granicę tekseli i dwa sposoby odczytu zaokrąglają inaczej (590-2133 piksele rozmycia, do 27/255, prawie wszystkie pod twardym stopniem). Do tego cień kontaktowy z main sam daje między dwoma rysunkami tej samej klatki do 12 innych pikseli.
- W `full` program kreski jest ten sam co na main. Na wejściu zmienia się tylko rozmycie, tym samym programem co w dzisiejszym wyglądzie i z tym samym twardym stopniem za sobą. W 1280 × 720 klatki `full` porównano przed ostatnią poprawką (jeszcze ze skrótem w kresce próbnej).
- Karta, która filtruje z małą dokładnością, mogłaby zgubić udział cienia rzędu 1/255. Stopień zaczyna się od 0,15, więc na obrazie tego nie widać.

## Czas na maszynie bez karty
SwiftShader na GitHubie, program z main i z gałęzi na przemian, mediana z pięciu par, dwa przebiegi (13:00 i 22:00). **Na telefonie to domysł**: karta liczy odczyty i pamięć inaczej niż procesor.

| | Trzy przebiegi razem, po / przed | Rozmycie | Kreska |
|---|---|---|---|
| dziś, 1833 × 789 | 0,53-0,57 | 157 → 36 ms (Krakowskie) | 133 → 105 ms |
| dziś, 1280 × 720 | 0,57-0,63 | 148 → 38 ms | 131 → 111 ms |
| `medium` | 1,00 (0,92-1,06) | nie ma | bez zmian |
| `?look=full` | ok. 0,92-0,94 | 231 → 60 ms (1833 × 789) | bez zmian |

W `?look=full` kreska próbna kosztuje w SwiftShader ok. 10 razy tyle co dzisiejsza (1,4 s wobec 0,13 s przy 1280 × 720), więc tam rozmycie to mała część.

`?koszt=karta` mówi dalej prawdę: „bufor geometrii stoi, kreska rysuje” i „bez kreski i bufora geometrii” włączają i zdejmują te same przebiegi w tej samej kolejności. Liczba wywołań i przełączeń się nie zmieniła.

## Co odrzucone
| Droga | Dlaczego nie |
|---|---|
| rozmycie w połowie rozdzielczości (ćwierć pikseli, 5 → ok. 1,3 odczytu) | 82-49 560 innych pikseli, w klinice do 64 ponad próg |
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
- `ink-reads.test.ts`: oba programy na procesorze, z policzonymi odczytami. Rozmycie z pytaniem i bez niego piksel w piksel, na parzystych i nieparzystych rozmiarach i przy brzegach; udział 1/255 pod każdą z szesnastu próbek i tuż obok; stopień po obu stronach progu; kreska próbna z kompletem odczytów.
- Mutacje: 27 z 27 pada (`docs/mutacje/adr0079-tusz.json`, https://github.com/rembednarczyk/SpinalTap/actions/runs/52050631616).
- Bramki: `pnpm gates` zielone na `3aa2a5183` (pełne testy pakietów w CI).

## Czego nie sprawdzono
- Telefonu ani żadnej prawdziwej karty: `?koszt=karta` na Rynku i `?koszt=karta,ulica` na Krakowskim, przed i po.
- Ruchu kamery jako serii klatek (porównane są pojedyncze klatki, każda na tych samych wejściach).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
