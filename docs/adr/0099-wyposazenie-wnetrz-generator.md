# ADR-0099: Wyposażenie wnętrz z katalogu i generatora: kotwice, skupiska, strefy wolne

Status: Przyjęty (22.11, propozycja użytkownika: najpierw zaprojektować wszystkie zaplanowane assety z wykazu kart, potem rozmieścić je na mapie deterministycznym generatorem). Etapy 1–3 w main, 4–6 częściowo: zostają modele części pokoi, połysk (§15) i sześć sklepów z bałaganem ponad normę. Szczegóły w „Dane do budowy (22.12)”.

## Kontekst
Do 22.11 wyposażenie wnętrz (ADR-0098) powstawało pokój po pokoju: model w Blenderze, ręcznie liczone współrzędne w pliku `*-detail.ts`, osobny wypiek i osobny PR. Kolejka zasad z 22.11 (`docs/zasady-lokacji.md` §12–§17) dotyka 17 kart i 52 sklepów, a duża część potrzeb powtarza się w wielu miejscach: śmieci, kable, kartony, kubki i papiery, znaki wyjścia, tablice ostrzegawcze, gaśnice, kratki, plamy i kałuże. Do tego rejestr kształtów (`ROOM_DETAIL_SHAPES`) przyjmuje nowe kształty tylko na końcu, więc PR-y kolejnych pokoi stoją jeden na drugim (#918, #920, #921).

## Źródła i wzorce
- **ADR-0094** (meble uliczne): strefy, kotwice, strefy wolne, stała kolejność i klucz `fnv` zamiast losowania, kontrola w skanie glitchy. Ten sam mechanizm przenosimy do wnętrz.
- **Level dressing w grach:**
  - modułowe zestawy i drobiazg (Bethesda, praktyka „kit” i „clutter” w Fallout 4 i Skyrim);
  - rzecz główna i drobiazg wokół niej („hero prop” i „supporting clutter” w set dressingu).
- **Rozstawianie regułami po powierzchniach z maskami wykluczeń:** Unreal Engine PCG, scatter w Houdini.
- **Relacje między przedmiotami** (na blacie, przy ścianie, w zasięgu ręki) i odstępy od przejść:
  - Yu i in., „Make It Home” (SIGGRAPH 2011);
  - Fisher i in., „Example-based Synthesis of 3D Object Arrangements” (SIGGRAPH Asia 2012).

Różnice: bez optymalizacji stochastycznej i bez uczenia z przykładów. Stawiamy regułami w ustalonej kolejności, z kluczem `fnv`. Wynik to czyste dane w symulacji, sprawdzane testami.

## Decyzja

### 1. Katalog
Każdy kształt rejestru dostaje opis rozstawienia (`room-kits.ts` w `core`):
- **kotwica:**
  - `floor-wall`: na podłodze tyłem do ściany;
  - `floor-corner`;
  - `counter-top`, `table-top`, `shelf`;
  - `wall`: na ścianie, na wysokości;
  - `ceiling`;
  - `door-side`: przy drzwiach, poza strefą wolną;
  - `floor-free`: na podłodze, poza przejściami;
- **wymiary** (z wypieku);
- **rola** (główna, wspierająca, drobiazg) i liczba drobiazgów (`clutter`, §14);
- **znaczniki:** połysk albo mokro (§15), źródło dźwięku (§17).

Zestawy łączą kształty według rodzaju pomieszczenia: kuchnia, sklep według branży, peron, korytarz techniczny, biuro korporacji, hala przemysłowa, skrytka ulicy, mieszkanie. Gęstość zestawu wynika z frakcji miejsca (§16: ulica gęsto, korporacja rzadko).

Wykaz potrzeb ze wszystkich kart i z kolejki jest w `docs/pomieszczenia/katalog.md`. Z niego powstają modele.

### 2. Kotwice z geometrii symulacji
- **Ściany:** krawędzie prostokątów `InteriorRoom` bez otworów drzwi.
- **Blaty, stoły i biurka:** bryły według rodzaju (lada, stół, biurko, regał), ich wierzch i krawędź od strony klienta.
- **Drzwi:** strefa wolna przed drzwiami i za nimi, szerokość drzwi plus 0,6 m z każdej strony, 1,5 m w głąb.
- **Przejścia:** pas 0,7 m od krawędzi grafu nawigacji pokoju zostaje wolny (§12: przejścia czytelne).

### 3. Kolejność
1. Rzeczy fabularne, stawiane ręcznie (sprzęt Hebi, szafka 14, lady postaci). Zostają w `*-detail.ts` i zajmują swoje miejsce przed generatorem.
2. Rzeczy główne zestawu.
3. Rzeczy wspierające.
4. Drobiazg w skupiskach: 3–6 rzeczy w promieniu 1,2 m wokół rzeczy głównej albo na blacie.
5. Ślady: plamy, kałuże przy źródle wody, niedopałki przy drzwiach.

W obrębie kroku kolejność wyznacza `fnv(id pomieszczenia + zestaw + numer)`. Nie ma losowania, a ten sam kod daje ten sam pokój.

### 4. Budżet
- Trójkąty na pomieszczenie, osobno dla desktopu i telefonu (drobiazg `fine` znika na telefonie).
- Gęstość drobiazgu na m² według frakcji.
- Bloki rekwizytów nie rosną poza budżet z dopiskiem w `docs/backlog.md` (6,9 mln trójkątów na Krakowskim to dług).

### 5. Rejestr kształtów
Nowe kształty wchodzą rodzinami (jedna partia na rodzinę), a nie pokojami, więc PR-y przestają stać na stosie.

### 6. Kontrola
- Test na każde pomieszczenie:
  - wszystko w pokoju, nic w strefach wolnych drzwi i w pasach przejść, nic w bryłach;
  - pomiary kart w normie: luzem do 25% (§14);
  - budżet trójkątów.
- Skan glitchy dostaje rodzaj `room-prop-blocks-door`.

## Dane do budowy (22.12)

### 1. Stan na main (352110a1)
- Katalog (#924), generator (#925), partia 1 (#926), część partii 2 (#934), rozstawienie (#927, #928, #930, #931, #932), dźwięk ze źródła (#942, `room-sound-map.ts`).
- Przejęte z ADR-0098 ([archiwum](archiwum/0098-karty-pomieszczen-blender.md)) są etapy W1, W6 i W7.
- Osiem zestawów w `packages/core/src/world/room-kits.ts`: peron, korytarz techniczny, biuro, sklep, sklep techniczny, schron, garaż, hala montażowa. Bez zestawu, ustawione ręcznie: klinika, Koi, kapsuła (W10), Trasa, piwnica W-3, food hall, galeria, garaż P-2.
- Bałagan ponad normę §14 ma dziś 6 z 52 sklepów (pomiar z kart, `pnpm rooms:write`): bez drobiazgu `p0-w4`, `p1-e2`, `p1-s3`, `p2-s2`; luzem 31% `p1-n3` i 40% `l2-s2`. Wcześniejsze „ok. 30 sklepów” jest nieaktualne.
- Połysk: gałąź `feat/polysk-wilgoc` zmieniała tylko odblask lampy i efektu prawie nie było widać. Przyczyna w kodzie: smugi lamp (`lampStreaks` w `npr/toon-shader.ts`) rysują się tylko na wodzie mapy, a znacznik „mokre” (alfa 0,5) gaśnie przy suchej pogodzie. Znacznik „szkło” (alfa 0,66) świeci zawsze.

### 2. Etapy, które zostały

| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| W1 | Karty 52 sklepów: skreślić dźwięk z długu §17 (jest od #942), ruch sprzedawcy odesłać do ADR-0101 | S | nic | `docs/pomieszczenia/alchemia-shop-*.md` |
| W2 | Drobiazg w 6 sklepach z listy wyżej, w skupiskach | S | nic | `room-dressing-shops.ts`, `room-kits.ts`, 6 kart |
| W3 | Próba połysku w klinice: 2–4 płaskie plamy „szkło” przy umywalce i pod lampą Moriego, narysowana smuga w barwie lampy, w tej samej siatce | S | nic | `clinic-detail.ts`, `tools/blender/rooms/clinic.py`, plik `.glb` kliniki |
| W4 | Połysk w pokojach z wodą i w sklepach (gabloty, witryny) | M | W3 z wynikiem powyżej progu | zestawy, pliki `*-detail.ts`, karty |
| W5 | Modele bez brył: kafle, plakat i ramki kliniki, naklejki Koi, znaki wyjścia w klinice, garażu P-2 i na peronach | M | nic | `tools/blender/rooms`, `room-detail.ts`, `*-detail.ts` |
| W6 | Sklepy: szafki nad ladą, terminal i kubek | M | W2 | jak W5 i `room-dressing-shops.ts` |
| W7 | Food hall: kuchnie i lampiony; wózek yatai | M | nic | jak W5 i `alchemia/foodhall-*.ts` |
| W8 | Rzeczy z bryłą, które zatrzymują Seki: biurko z monitorami i sejf kliniki, boksy Koi, gabloty Trasy, wózek serwisowy P-2, fontanna atrium; jeden pokój na PR | M każdy | H7 z ADR-0031 (zgoda 23.12) | `interiors.ts`, sceny Alchemii i Trasy |
| W9 | „Pokoje, które pamiętają” (przyjęte 23.12): ślady po czynach gracza w klinice i Koi; projekt `docs/plany/pomysly-23-12/pokoje.md` | 3 PR-y: S, S, M | W8; trzeci PR po H1 K4 i H6 z ADR-0031 | nowy `room-memory.ts`, `room-detail.ts`, karty |
| W10 | Kapsuła na Jezuickiej jako dom Seki (przyjęte 23.12); projekt `docs/plany/pomysly-23-12/kapsula.md` | 4 PR-y: M, S, M, S | W9 | `capsule-detail.ts`, `wait-controller.ts`, ink |

Kolejność: W1, W2, W3, potem W5–W7, W4 po wyniku W3, na końcu W8, W9 i W10. Kapsuły nie ubiera się wcześniej generatorem, bo cudze rzeczy znikają z niej po pierwszej nocy.

### 3. Wartości

| Wartość | Liczba | Źródło |
|---|---|---|
| Drobiazg luzem | do 25% | `zasady-lokacji.md` §14 |
| Skupisko | co najmniej 3 rzeczy w promieniu 1,2 m | `tools/rooms/src/measures.ts` |
| Strefa wolna drzwi | szerokość + 0,6 m z każdej strony, 1,5 m w głąb | decyzja, pkt 2 |
| Pas przejścia | 0,7 m od krawędzi grafu | decyzja, pkt 2 |
| Zapalone lampy pokoju | 4 | `ROOM_LAMPS_ON`, `room-lights.ts:23` |
| Największy model | 16 tys. trójkątów, plik do 768 KiB | `room-detail-props.test.ts:42` |
| Budżet trójkątów pokoju | najcięższy dzisiejszy pokój + 10%, osobno dla `low` | propozycja bez pomiaru; dziś limitu nie ma, a zapas 10% mieści jeden nowy model |
| Próg próby połysku | zmiana 0,5–3% pikseli zrzutu | propozycja bez pomiaru: mniej ginie w kadrze, więcej zmienia nastrój pokoju |
| Koszt połysku | 0 nowych materiałów, 0 wywołań rysowania | plamy wchodzą do siatki modelu |

### 4. Test przyjęcia
- **W1:** test kart (`tools/rooms/test/cards.test.ts`) zielony; grep „muzyka, lodówka, maszynka” w kartach sklepów daje 0 (dziś 52).
- **W2:** drobiazg w każdym z 6 sklepów co najmniej 3 rzeczy i najwyżej 25% luzem. Dziś 6 pada. Bez ziaren: rozstawienie liczy się z klucza `fnv`.
- **W3:** dwa zrzuty z `tools/shots/room-spots.json` (`clinic`), przy pogodzie suchej i w deszczu. Zmiana pikseli 0,5–3%, `pnpm shots:palette` w normie 60-30-10, wywołania bez zmian. Poniżej 0,5% skreślamy §15 dla sklepów i zamykamy W4.
- **W4–W7:** test pokoju (nic w strefach drzwi, przejściach i bryłach), nowy test budżetu trójkątów, zrzut każdej karty przed i po.
- **W8:** jak wyżej, do tego test drogi od drzwi do każdej postaci pokoju (ziarna 1, 2, 3) i strzał zza nowej bryły.

### 5. Przypadki brzegowe
- Wczytanie zapisu ze środka pokoju, w którym W8 postawi bryłę: gracz nie może stać w środku mebla. Test wczytuje zapis z miejsca przyszłego biurka i sprawdza, że Seki wychodzi o własnych siłach.
- Jakość `low`: drobiazg `fine` znika, więc plamy połysku mają zostać czytelne bez niego.
- Migotanie: płaska plama leży co najmniej 0,02 m nad podłogą (propozycja; wartość sprawdza zrzut z 6 m).

### 6. Zapis i złoty hash
Zapis bez zmian. W1–W7 nie dodają brył, więc hash nie powinien drgnąć (podłoga złotego hasha leży poza miastem; niesprawdzone przebiegiem). W8 zmienia bryły świata i id rekwizytów. Zgoda jest od 23.12 (`docs/decyzje.md`, „Zgody na zmiany zachowania gry”, pkt 1 i 4): hash zmienia się ręcznie, po PRZYJĘTE weryfikatora, z opisem w commicie.

### 7. Czego nie wiadomo
- Czy połysk widać na telefonie: rozstrzyga W3, a potem oko użytkownika.
- Ile trójkątów ma najcięższy pokój: pomiar na początku W5.

## Konsekwencje
- Mniej PR-ów i bez stosów. Jedna reguła dla wszystkich pokoi, więc łatwiej utrzymać zasady.
- Ryzyko jednakowego wyglądu. Zabezpieczenia:
  - rzeczy fabularne stawiane ręcznie;
  - warianty kształtów w rodzinie;
  - klucz zależny od pokoju;
  - przegląd zrzutami.
- Rozstawienia ręczne z #918, #920 i #921 zostają. Generator dokłada wokół nich i ich nie przesuwa.
