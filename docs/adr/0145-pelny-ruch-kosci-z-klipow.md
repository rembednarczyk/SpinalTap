# ADR-0145: Pełny ruch kości z klipów Mixamo

- Status: przyjęty (29.12); u Seki włączony na stałe (#2211), u reszty dorosłych od 31.12 (#2232), zob. „Etapy”
- Data: 29.12
- Decyzje użytkownika: `docs/decyzje.md`, „Pełny ruch kości z animacji” i „Pełny ruch i lżejsza kreska” (29.12)
- Glitche: G-2252; zasięg ciosu zostaje w G-2116

## Kontekst
Klip (`body-clips.generated.ts`, ADR-0090) trzyma kierunki kończyn, a rig składa z nich najkrótszy obrót. Ginął więc obrót dłoni i przedramienia wokół własnej osi, a obojczyki, trzy kręgi, szyja, stopy i palce stóp nie brały z klipu nic. Wstający opierał się na czubkach prostych palców.

## Decyzja
Wzorzec: retargeting obrotów względem pozy wyjściowej i dosunięcie dłoni i stóp po nim, jak w Unity Humanoid (muscle space i IK Goals) i w UE IK Retargeter (FK chains, potem IK goals).

1. **Zapis.** `full-clips.generated.ts`: dla siedmiu grup ruchów (chód i bieg, dwa ciosy, przewrót, dwa wstawania) obroty 22 kości na klatkę, 4 bajty na obrót, do tego wysokość najniższego punktu stóp i udział ciężaru na dłoniach. Robi go import (`tools/animations/src/full.ts`) z plików FBX, których nie ma w repozytorium.
2. **Odtworzenie.** Kości, których rig nie ma, trzyma `clips/full-pose.ts`, a na model kładzie je `full-bones.ts`. Postać bez `CharacterRig.full` idzie tą samą drogą co dotąd, bit w bit.
3. **Dosunięcie** (`plantFull`, po wszystkich pozach klatki): stopy na wysokość z klipu, wyjście z przewrotu po ziemi, dłoń niosąca ciężar płasko, a ciało schodzi do niej tyle, ile trzeba. Oparta samotnie dłoń schodzi na palce i puszcza razem z ciężarem z klipu.
4. **Bieg.** Miednica idzie w górę i w dół jak w klipie, a różnicę długości nóg biorą kolana; same stopy dokładały jedno skinienie głowy na krok.
5. **Kto** (`full-reach.ts`). Seki zawsze, dorośli do 18 m od kamery (liczone jak z biodra, więc przez lunetę dalej), najwyżej czworo w ruchu naraz, najbliżsi pierwsi; wracają od 16,5 m, przejście 0,4 s i nigdy w środku przewrotu, ciosu ani upadku. Dzieci nie mają go wcale. Ciosy obsady zostają przy swoich klipach (G-2116).
6. **Inne ciała** (`fullClears` w `clips/full-share.ts`): głowa i wolne ręce trzymają się nad ziemią i nad udami, zgięty łokieć z pliku prostuje się na ziemi, wstający nie wbija w nią kolan ani łokci i nie wisi nad nią, a mężczyzna ma 2,2 cm miejsca nad spodniami, liczone z jego chodu.
7. **Długa spódnica** (`skirt-legs.ts`) idzie za nogami i zwęża się przy ich mijaniu: rąbek do 1,3 szerokości spoczynkowej przy stopach obok siebie, do 1,6 w pełnym wykroku.
8. **`?ruch=dawny`** pokazuje stary ruch do porównań (poza zatrzymaniem: łagodniejsze schodzenie pochylenia pleców, `SPRINT_GOES`, mają wszyscy, także dzieci); po obejrzeniu filmu przez użytkownika usuwa się `fullMotion` z `boot-params.ts`, `game-renderer.ts` i opcji renderera razem z tablicą `BEFORE` w `motion-others.test.ts`.

## Czego pilnują testy
| Test | Co |
|---|---|
| `tools/animations/test/wiernosc.test.ts` | kąt każdej kości do klipu, próg na ruch i kość najwyżej 2 stopnie nad zmierzonym |
| `tools/animations/test/wysokosci.test.ts` | głowa, miednica i stopy obok oryginału; dłoń do 15 stopni od gruntu i do 1,5 cm w ziemi |
| `tools/animations/test/ustawienie.test.ts` | stawy we wszystkich ruchach i przejściach, do 3 mm od obejrzanych |
| `packages/engine/test/full-motion.test.ts` | reszta ruchów Seki bit w bit; dorośli mają pełny ruch w chodzie, biegu i wstawaniu, stojąc nie; dziecko nigdy |
| `packages/engine/test/motion-others.test.ts` | Kaito i Mei w chodzie, biegu, ciosie i powaleniu do 2 mm od obejrzanych, a z `?ruch=dawny` od stanu sprzed zmiany |
| `packages/engine/test/full-reach.test.ts` | kto i z jak bliska ma pełny ruch: granice odległości, liczby osób i czasu przejścia z obu stron |
| `packages/engine/test/skirt-legs.test.ts` | długa spódnica nad kolanami, szerokość rąbka i jej kształt w czterech ruchach |
| `packages/engine/test/cast-moves.test.ts` | reszta obsady w przewrocie, wstawaniu, z pistoletem i lekko ranna do 2 mm od obejrzanych; zabity w chodzie pada z miejsca, w którym szedł |
| `packages/engine/test/full-motion-edges.test.ts` | wejście i zejście pełnego ruchu: chód, powalenie, auto, obrót między klatkami klipu |

## Etapy
| Etap | Zakres jednego PR-a | Zależy od |
|---|---|---|
| 1 (zrobione 30.12, #2211) | Seki | nic |
| 2 (zrobione 31.12, #2232) | reszta obsady, film u użytkownika (31.12); testy `full-motion` i `motion-others` przepisane | 1 |
| 3 | sprawdzenie, czy reguła dłoni nad ziemią (#2190, #2196) jest jeszcze potrzebna (decyzja 29.12), i zdjęcie pięciu wyjątków dłoni Moriego (G-2254): sprawdzone w etapie 2, wszystkie nadal potrzebne, bo dotyczą leżenia, śmierci i telefonu, które nie mają pełnego ruchu, więc zostaje prosty łokieć w pliku generatora | 2 |
| 2b | usunięcie `?ruch=dawny` i tablicy `BEFORE` (pkt 8), po pomiarze kosztu na telefonie, bo do tego czasu jest potrzebny do porównania | 2 |
| 4 | powrót do poprawek pojedynczych ruchów, które czekały na wynik: G-2054, G-2055, G-2174, G-2179 | 2 |
| 5a (zrobione 02.01, film przyjęty 02.01) | kucanie z `Pro Rifle Pack`: chód w ośmiu kierunkach zamiast skradania na boki i odbicia do tyłu, obrót o 90 stopni z krokami (G-2361); wysokość oczu i kuc symulacji bez zmian | klipy na Dysku (01.01) |
| 5b | upadki: strzał w głowę od tyłu na twarz (G-2360), strzał z boku w obie strony, śmierć w kucki; pełna droga bioder z klipu zamiast `DEATH_CARRY` (G-1153, ADR-0148 R1, decyzja 02.01) | 5a; nie razem z pracami nad ciałami leżących |
| 5c | nogi z długą bronią w ośmiu kierunkach w chodzie i biegu: najpierw policja i strażnicy, Seki po porównaniu na filmie | 5a |
| 5d | tułów i ręce w kucki: pochylenie i praca barków z klipów nóg, puste ręce ugięte i pracujące z krokiem, klęk bez broni z odpoczywającymi dłońmi, broń w ręku i celowanie jak dziś (użytkownik, 02.01.2027: „Tak, dodaj tułów i ręce w kucki zaraz po nogach”); film przed wejściem do gry | 5a, przed 5c |

ADR-0075 etap 3 (krótsze zabicie w chwycie) rusza te same dłonie, więc idzie po etapie 2.

**Etapy 5a–5c (użytkownik, 01.01.2027: „Tak, dopisz podmianę ruchów z tabeli do kolejki”).** Klipy, pomiary i to, co robi gra dziś, są w `docs/animacje-mixamo.md`, „Broń: przegląd paczek”. Każdy etap kończy się filmem dzisiejszego i nowego ruchu obok siebie, z którym użytkownik zgadza się przed wejściem do gry. Przyjęcie: stopa na ziemi nie przesuwa się więcej niż dziś, żaden staw nie skacze między klatkami przy zmianie kierunku, a wejście w kucki i wyjście z niego mają dzisiejszy czas.

**Etap 5a w kodzie (02.01.2027).** Klipy są w `crouch-legs.generated.ts` (manifest: sekcja `crouch`), bez tułowia i palców, bo paczka trzyma karabin.
- **Chód** (`crouch-walk.ts`, `crouch-feet.ts`, `crouch-tread.ts`, `leg-pose.ts`): dwa sąsiednie kierunki z ośmiu, rytm z przebytej drogi. Wysokość bioder, wysokość buta i jego przechylenie (pięta, palce) idą z klipu. Nowy kierunek odległy o ponad pół radiana zaczyna się od tej samej stopy na ziemi, a stopa w powietrzu leci dalej ze swoją prędkością. Powyżej 3 do 3,5 m/s zostają nogi sprzed zmiany, a przy wchodzeniu w przewrót buty nie dostają kroku.
- **Obrót w miejscu** (`crouch-turn.ts`): do 25 stopni stopy stoją, dalej kroki, których czas maleje z szybkością obrotu. Obrót przewijany samym kątem zostawiał stopę w powietrzu, gdy mysz stanęła.
- **Zatrzymanie** (`kneel-stop.ts`): biodra tylko opadają, najpierw staje stopa z powietrza, potem druga.
- **Jeden but na ziemi** (`settle` w `ground.ts`): ruszając z klęku i idąc, biodra schodzą, gdy niższy but wisi wyżej niż 1,2 cm albo niż w klipie. Przy zatrzymaniu schodzi sama stopa, która stoi. Kto rusza w trakcie obrotu, coraz mniej stawia tylny but na palcach: stopa chodu bywa wtedy daleko z przodu i przeskakiwała o 75 cm.
- **Kucnięcie i wstanie w kroku** (`uprightOf` i `turned` w `crouch-tread.ts`, `apartAt` w `leg-pose.ts`): poza chodu i poza kucania są liczone osobno, a biodra, kostki i strona kolana idą równo od jednej do drugiej, kolano zawsze przodem. Mieszane staw po stawie, kolano przeskakiwało na drugą stronę prawie prostej nogi. W kucki kolano zostaje po swojej stronie także wtedy, gdy biodra schodzą. But, który nie był przechylony krokiem w kucki (sprint, lot), zostaje w przejściu na swojej wysokości (`layCut` w `cut-blow.ts`): inaczej kucnięcie ze sprintu zrzucało biodra o 6 cm w klatce. Kucając, krok zaczyna się w miejscu pętli, w którym stopy są najbliżej obecnych; wstając, udział ośmiu kierunków nie maleje z prędkością.
- Symulacja, prędkości i wysokość oczu bez zmian; kto nie kuca, ma te same pozy co przedtem.

## Konsekwencje
- Nowy klip z pełnym ruchem: import, tabela wierności i film trzech kolumn (`tools/animations/src/porownaj/film/film.ts`), obejrzany klatka po klatce.
- Zmiana stałej w `clips/full-*.ts` zmienia `ustawienie.json`: `USTAWIENIE=1` zapisuje go od nowa po obejrzeniu filmu.
- W pełni utykająca, broń w ręku, osłona, auto i czynności zostają przy starym ruchu; lekko ranna ma mieszankę obu, tak jak miesza się jej utykanie.
