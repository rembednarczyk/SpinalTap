# ADR-0116: Hovercar Tessenu: lewitujący radiowóz z pościgiem

Status: Przyjęty (4.12, decyzja użytkownika: „Przyjmuję całość” z wszystkimi dziewięcioma rekomendacjami). Etapy 1–8d2 są na main (tabela „Etapy zrobione”). Zostało domknięcie pościgu: etapy 6i–6p i G-1894 („Dane do budowy (22.12)”, poprawione 31.12). Potem ADR idzie do archiwum. Dotyczy ADR-0029 (heat, świadkowie, wsparcie), ADR-0058 (wyglądy aut), ADR-0063 (licencja CC-BY-SA), ADR-0082 (obława po W-3), ADR-0089 (żetony ataku), ADR-0091 (tablica przestępstw), ADR-0097 (prowadzenie aut), ADR-0114 i ADR-0115 (kafle), ADR-0133 (syreny w ruchu), ADR-0136 (radiowóz a Seki pieszo), ADR-0139 (Przepisowa ucieczka). Stan kodu: `origin/main` b7e719bf, ścieżki od `packages/`, chyba że podano inaczej.

22.12 plik skrócono: plany zastąpione późniejszymi i dzienniki „Wykonanie” są w historii gita (`git show 299ca3cc:docs/adr/0116-hovercar-tessen-radiowoz.md`). Numery sekcji §1–§8, punkty w §3 i §5 oraz nazwy etapów zostały, bo powołują się na nie komentarze w kodzie.

## Kontekst
Użytkownik 4.12: „Zrób hovercara lewitującym - fizykę możesz pobrać z naszego repo PodRcr i dopasować. Hovercar będzie samochodem policyjnym w naszej grze, a jednostkami policji będą tessen”. Do tego trzy odpowiedzi: zawis nisko nad jezdnią i kolizje jak auto, pościg od razu, gracz może przejąć radiowóz z karą u Tessen.

## Wzorce
- **Pojazd promieniowy** (Bullet `btRaycastVehicle`): bryła sztywna i cztery promienie w dół. Różnica: na końcu promienia jest repulsor, bez koła i opony.
- **Regulator zawisu PD z kompensacją ciężaru** (`HoverModel` z PodRcr, WipEout, F-Zero). Różnica: siła na każdą gondolę osobno, grawitacja 9,81.
- **Steering Behaviors** (Reynolds, GDC 1999): pursuit, offset pursuit, separacja. **Pure pursuit** (Coulter 1992) i **A\*** na grafie pasów. **Model Gippsa** (1981) za poprzednikiem.
- **Poziomy poszukiwania** jak w GTA V, Cyberpunku 2077 2.0 i Watch Dogs. Różnica: trzy poziomy zamiast pięciu, szukanie z istniejącego heat (ADR-0029).
- **PIT** (manewr policji USA, ok. 55–65 km/h).
- **State, Command, Type Object** (Nystrom): stany jednostki, kierowca komputerowy przez `DriveInput`, `HoverSpec` jako dane.
- **LOD symulacji**: pełna fizyka przy graczce, dalej punkt na trasie.

## Jak działa policja dziś

### 1. Model
Radiowóz to Merc Hovercar (Karol Miklas, CC-BY-SA 4.0), bez gwiazd marki i tablicy „ROCK ON”. Bryła `tessen-hover`: 4,60 × 2,24 × 1,88 m. Drugi model z Dysku, Cyberpunk Hovercar, jest rzadkim cywilnym pojazdem `cyber-hover` (4,70 × 2,14 × 2,13 m, trzy pierścienie, zawis 0,35 m).

### 2. Kontrakty w `core`
- `BodySpec` jest wspólną częścią bryły, `VehicleSpec` dodaje koła, `HoverSpec` repulsory (`core/src/world/hover-spec.ts`). `propulsionOf(model)` wybiera napęd.
- `DriveInput` jest ten sam co w aucie: gaz to ciąg, hamulec to ciąg wsteczny, skręt to odchylenie, ręczny to hamulec powietrzny.
- Zdarzenia tylko do prezentacji: `PoliceSiren`, `PoliceJoined`, `PoliceWarning`.
- Zapis: przejęty radiowóz w `cars` (v55), jednostki w akcji w `police` (v59, załoga i drzwi v60, pościg v61). Stany krótkie to flagi w `domain.flags`, bez zmiany schematu.

### 3. Fizyka zawisu w `sim`
Liczby z `HoverSpec`, kod w `sim/src/world/vehicle/hover.ts`.
1. **Repulsor** (cztery): `F = m·g/4 + k·(h₀ − t) + c·ẋ`, tylko pcha, najwyżej 2,5 g. Masa 1600 kg, częstość 1,2 Hz, tłumienie 0,6 krytycznego.
2. **Zawis** 0,6 m od spodu gondoli, zasięg 1,8 m ponad to. Wyżej radiowóz leci po paraboli.
3. **Twarde dobicie:** spód nie niżej niż 0,12 m, uderzenie idzie do `VehicleHit` jak w aucie.
4. **Ciąg:** 6,5 m/s², moc 260 kW, hamowanie ciągiem do 9 m/s², wsteczny 4 m/s² do 12 m/s.
5. **Siła boczna:** tłumienie 3,2/s, granica 8,5 m/s², w locie 25%, nad wodą 60%.
6. **Odchylenie:** do 1,5 rad/s, 35% skuteczności na postoju, pełna od 12 m/s. Asystent trzyma 0,85 granicy bocznej.
7. **Hamulec powietrzny:** opór × 3, przyczepność tyłu × 0,4.
8. **Postój:** bez kierowcy schodzi do 0,23 m i zasypia jak auto.
9. **Grunt** z `driveHeightAt`, więc rampy, tarasy i P-1 działają jak dla auta.
10. **Kolizje** jak auto. Pole pod nadwoziem liczy się do bryły, więc słupki deptaków zatrzymują radiowóz.
11. **Zderzenia dwóch aut z fizyką** (`car-pair.ts`): rozsunięcie odwrotnie do masy, sprężystość 0,35, tarcie 0,3, impuls w punkcie styku.
12. **Determinizm:** bez `Math.random`, decyzje z `deriveRandom`, auta w kolejności id. Kołysanie ±3 cm jest tylko w rendererze.
13. **Koszt:** najwyżej 3 radiowozy z pełną fizyką naraz.

### 4. Patrol i wezwania
- **Patrol** jedzie pasem według rozkładu (czysta funkcja ziarna i zegara), o każdej porze i przy każdej gęstości ruchu. Sześć tras: Staszica, Bajkowskiego, Plac Zamkowy, Słowikowskiego, Turystyczna, Grafa.
- **Wzrok załogi:** stożek strażnika Tessen, 40 m, oczy 1,6 m, kucnięcie skraca zasięg, przebranie Tessen chowa. Mgła i smog mnożą zasięg (najwyżej −50% i −30%, najmniej 0,4).
- **Stany jednostki:** `respond` → `arrive` → `dismount` → `engage` → `remount` → `return`. Najwyżej 3 jednostki naraz (`MAX_UNITS`).
- **Skąd przyjeżdża:** najbliższy patrol z drogą do 400 m, inaczej nowa jednostka 120–260 m drogi od miejsca, poza kadrem.
- **Po udaremnieniu przestępstwa** zabezpiecza miejsce 60 s i odjeżdża. Nigdy nie zabiera nagrody.
- **Załoga** to dwóch strażników. Wsiadają i wysiadają klipami drzwi, spóźnionego auto czeka 30 s.
- **Syrena** słyszalna do 150 m, tempo 1,4 × prędkość pasa, ruch zjeżdża na bok.
- **Wrak i porzucone auto** (decyzja użytkownika 27.12, #2132, `world/police-one-way.ts`): radiowóz objeżdża je tylko tam, gdzie nikt nie jeździ z przeciwka, i tylko gdy lewy pas jest wolny aż do powrotu na swój. Na ulicy dwukierunkowej czeka.

### 5. Pościg
**Co go uruchamia:**
1. zgłoszenie przestępstwa (świadek, kamera, patrol);
2. Tessen „wrogo” (reputacja ≤ −50), gdy załoga ją zobaczy: heat 1 bez przestępstwa. Przy −11..−49 patrol tylko jedzie za nią 10 s, potem 60 s przerwy;
3. obława po głośnej drodze W-3: oddział przyjeżdża radiowozem i szuka pieszo, bez heat;
4. przejęcie radiowozu (§6);
5. strzał w radiowóz albo w promieniu 30 m od niego (broń z tłumikiem tylko w jej zasięgu słyszalności). Trafienie auta z załogą to dodatkowo napaść.

Tessen jest ochroną we wszystkich dzielnicach (`securityAt`). Gangi odpowiadają same i nie wzywają policji.

**Poziomy:**

| Heat | Radiowozy | Co robią | Szukanie |
|---|---|---|---|
| 1 | 1 | jadą kolumną za jej autem albo wysiadają przy pieszej | 20 s |
| 2 | 2 | dodatkowo pasażer strzela z okna, jeśli ona wcześniej strzelała | 30 s |
| 3 | 3 | dodatkowo PIT, blokada i dwa drony | 40 s |

- **Kolumna:** pierwszy radiowóz 9 m za nią, odstęp między radiowozami 6 m, bokiem 5 m, nowa droga co 1 s, wyprzedzenie celu do 3 s.
- **Dołączanie:** patrol, który ją zobaczy w czasie pościgu, dołącza ponad liczbę z poziomu, do 3 razem.
- **Strzały z okna:** co 1,5 s, pistolet `unity9`, z żetonem ataku, nigdy przez swoich i cywilów.
- **PIT (poziom 3):** ona jedzie 8–18 m/s, zderzak 0,5–1,5 m od jej burty i do 0,5 m od tylnej osi, 30 m wolnej prostej. Skręt 0,6 s, potem 20 s przerwy na jednostkę. Podjazd obok niej z 40 m, z czytaniem ruchu z naprzeciwka na 4 s. Pieszej Seki radiowozy nie taranują: hamują przed nią i załoga wysiada.
- **Blokada (poziom 3):** trzeci według id radiowóz staje w poprzek jej pasa na skrzyżowaniu 120–250 m przed nią, poza jej wzrokiem. Załoga stoi za nim jak za osłoną. Gdy Seki skręci albo go minie, blokada znika.
- **Drony (poziom 3):** dwa, przylatują z 250 m z prędkością 25 m/s, widzą do 50 m, spadają po 3 trafieniach albo po zwarciu, następny po 60 s.
- **Zgubienie:** brak kontaktu włącza szukanie. Każdy koniec odliczania obniża heat o 1, więc od poziomu 3 trwa to 40 + 30 + 20 = 90 s. Radiowozy jadą do `lastKnown` i tam stoją (luka, etap 6k). Minimapa pokazuje krąg 150 m.
- **Koniec:** heat 0, załogi wsiadają, radiowozy wracają na trasy. Aresztowania nie ma.

**Czyny widziane przez policję (heat):** kradzież auta 1, strzały z auta 2, potrącenie 1, taranowanie radiowozu lub strażnika 2 (od 4 m/s), niebezpieczna jazda 1 (chodnik albo pod prąd od 4 m/s na 5 m; najpierw 8 s na zatrzymanie), broń w ręku 1 (po 4 s ostrzeżenia), ucieczka przed kontrolą 1, niszczenie mienia 1, włamanie do auta 1, zabójstwo 2.

### 6. Przejęcie radiowozu
- Tylko pusty radiowóz. Stały czeka przy McDonald's, Turystyczna 1A (`POLICE_CAR_PLACE`).
- Kara: zawsze −5 u Tessen. Świadek daje heat 1, własna załoga heat 2. Lokalizator podaje jej miejsce przez 30 s.
- Quickhack „Kasuj lokalizator” z fotela kierowcy: 4 RAM, 2 s.
- Klakson włącza syrenę, ruch zjeżdża bez kary.

### 7. Wygląd, efekty i dźwięk
Granat Tessenu `#2f4a6b`, czerwony LED w progach, belka czerwono-cyjanowa migająca co 0,9 s, napis TESSEN. Wersje: bliska, `-lite`, `-far` i zbliżenie `-hi`. Buczenie repulsorów i syrena z nagrań CC0. Kurzu i bryzg spod gondoli z pierwszego planu nie ma w kodzie (`renderer/vehicle-hover-fx.ts` ma tylko kołysanie i belkę).

### 8. Testy i pliki
- **Reguły:** `core/src/crime/{rules,patrol}.ts`, `core/src/hacking/quickhacks.ts`.
- **Systemy:** `sim/src/systems/police-*.ts`, `crime-system.ts`, `crime-report.ts`, `scout-drone-system.ts`, `tessen-hunt-system.ts`, `ai/window-gunner.ts`.
- **Świat:** `sim/src/world/police-*.ts`, `reckless.ts`, `scout-drones.ts`, `tessen-squad.ts`, `vehicle/{hover,car-pair,police-car,police-ram}.ts`.
- **Testy:** `sim/test/police-*`, `tessen-hunt-*`, `scout-drone*`, `car-pair*`, `determinism-cars`; `app/test/police-*`; `engine/test/vehicle-hover-*`, `hover-hum`. Testy z progami liczą medianę trzech ziaren.

## Etapy zrobione

| Etap | Co | PR |
|---|---|---|
| 1 | fizyka zawisu, `HoverSpec` | #1373 |
| 2 | wygląd, zbliżenie, buczenie | #1378 |
| 3 | przejęcie, kara, lokalizator, zapis v55 | #1440 |
| 4 | patrole, reguła „Tessen wrogo” | #1444, #1457 |
| 5a | wezwania, graf pasów, A\*, kierowca | #1477 |
| 5b | zapis jednostek (v59), załoga | #1709 |
| 5b2 | klipy wsiadania, drzwi pasażera | #1717 |
| 5c | syrena, tempo 1,4, ustępowanie ruchu | #1733 |
| 6a | strzał w radiowóz uruchamia pościg (w kodzie „stage 6”) | #1737 |
| 6b | radiowozy według poziomu | #1742 |
| securityAt | Tessen we wszystkich dzielnicach; kamera i tolerancja gangu | #1755, #1758 |
| 6b2 | obława W-3 radiowozem, także w Starym Mieście | #1762 |
| 6c | pościg z przewidywaniem i kolumną | #1766 |
| 6c2 | strzały z okna | #1850 |
| 6c3 | strona okna, dyscyplina ognia, tempo na łukach (G-1530, G-1531, G-1588) | #1897 |
| 6d | krąg szukania na minimapie | #1845 |
| 6e | zderzenia dwóch aut z fizyką i PIT | #1952 |
| 6f | podjazd na pozycję PIT | #1960 |
| 6g | blokada | #1963, #1981, #1986 |
| 6h | oddział obławy w załogach 2 i 1 | #1993 |
| 7a | cywilny hovercar | #1794 |
| 7b | drony zwiadowcze | #1798 |
| 7c | quickhacki na drony | #1798 |
| 7d | quickhack na lokalizator | #1803 |
| 8a | kradzież auta przy policji | #1804 |
| 8b | patrol dołącza do pościgu | #1804 |
| 8c | strzały z auta, potrącenie | #1804 |
| 8c2 | taranowanie, niebezpieczna jazda i zatrzymanie | #1804 |
| 8d1 | broń w ręku, ucieczka przed kontrolą | #1804 |
| 8d2 | niszczenie mienia, włamanie bez kradzieży | #1814 |

## Rozstrzygnięte pytania
Użytkownik 4.12 przyjął wszystkie rekomendacje.

| Nr | Pytanie | Decyzja |
|---|---|---|
| 1 | drugi model | rzadki cywilny hovercar (7a) |
| 2 | wysokość zawisu | 0,6 m |
| 3 | kto ściga w mieście | Tessen we wszystkich dzielnicach (13.12) |
| 4 | kara za przejęcie | zawsze −5 u Tessen i 30 s lokalizatora |
| 5 | radiowóz z załogą | nie da się przejąć, załoga wysiada i walczy |
| 6 | nagroda z tablicy | radiowóz jej nie zabiera |
| 7 | Bystrzyca | unosi się nad wodą z mniejszą przyczepnością |
| 8 | barwy | granat Tessenu |
| 9 | osiągi | radiowóz wolniejszy od auta sportowego. Od 22.12 obowiązuje „Szybciej zawsze” (G-1839): na prostej radiowóz trzyma tempo Seki (etap 6i), więc ucieczka przez samą prędkość odpada |

## Złoty hash
- Obowiązuje zgoda ogólna z 23.12 (`docs/decyzje.md`, „Zgody na zmiany zachowania gry”, pkt 1): hash wolno zmienić bez pytania, gdy wynika z zachowania przyjętego przez użytkownika albo z naprawy błędu z rejestru. Obejmuje to wszystkie etapy 6i–6o i G-1894. Nowy pomysł na rozgrywkę wraca do użytkownika.
- Zawsze: po PRZYJĘTE weryfikatora, wartość wpisana ręcznie (`vitest -u`), przyczyna w commicie.

## Konsekwencje
- Kierowca komputerowy na fizyce jest droższy od ruchu po rozkładzie, stąd limit 3 jednostek.
- Na prostej nie ucieka się już autem o zwykłej prędkości. Drogą ucieczki są skręty, przerwany wzrok, a potem ADR-0139.

## Dane do budowy (22.12)
### Stan na main
Pościg działa od zgłoszenia do powrotu na trasę. Brakuje sześciu rzeczy: tempa, mgły, przeczesywania, pościgu z obławy, wzroku nad dachem i śliskiej jezdni. Dowody w kodzie:
- tempo: `min(granica łuków, prędkość pasa × 1,4)` w `systems/police-stages.ts:132` i `:170` oraz `systems/police-call-system.ts:39`, mnożnik w `world/police-siren.ts:13`;
- szukanie: `afterHerCar` kończy się przy `heat.searching` (`world/police-pursuit.ts:126`), więc radiowozy stoją przy `lastKnown`;
- wzrok: promień tylko do klatki piersiowej, 1,25 m (`systems/police-sight.ts:34`);
- deszcz: `driveCar` ma parametr `grip` (`world/vehicle/step.ts:121`), którego nikt nie podaje, a `wetness` nie ma czytelnika w `sim`.

Paczka „załoga w środku” (G-1391) jest w main od 22.12 (#2023): `crewInside` w `world/police-seats.ts`, zapis v70. Podział wezwań policji (H4, #2038) też.
### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików (`sim/src`) |
|---|---|---|---|---|
| G-1894 | zegar szukania i posiłków idzie czasem świata, więc skaner nie skraca pościgu | S | nic | `systems/crime-system.ts` (`tickHeat`, `runReinforcements`) i pozostałe miejsca z wpisu w rejestrze |
| 6i | tempo (G-1839), zwalnianie we mgle, dojazd blokady w zwolnionym czasie (G-2099) | M | nic | nowy `world/police-tempo.ts`, `systems/police-stages.ts`, `systems/police-call-system.ts`, `world/police-block.ts` (`beforeHer`) |
| 6j | mgła: bez strzałów z okna | S | 6i | `systems/ai/window-gunner.ts` |
| 6k | przeczesywanie ulic | M | nic | nowy `world/police-sweep.ts`, `world/police-pursuit.ts`, `systems/police-stages.ts` |
| 6l | obława W-3: pościg, gdy załoga widzi ją w aucie (G-1869) | M | nic | `systems/tessen-hunt-system.ts`, `world/police-crew.ts`, `core/src/crime/patrol.ts` |
| 6m | wzrok nad dachem auta (G-1390) | S | nic | `systems/police-sight.ts` |
| 6n | śliska jezdnia (G-1939) | S | nic | `systems/vehicle-system.ts`, nowy `world/vehicle/wet-road.ts` |
| 6o | drobne błędy pościgu: G-1856, G-1692 i reszta G-1803 (w pościgu bryła nadal może pojawić się w aucie ruchu, na wezwaniu już nie, #2139) | M | 6i | `world/police-driver.ts`, `world/police-block.ts`, `systems/police-unit-body.ts` (to samo miejsce zmienia ADR-0136 etap 9) |
| 6p | pomiar balansu (G-1395) i strojenie stałych | M | 6i–6o | nowy `test/audit/police-escape.audit.ts`, stałe |

Od razu mogą iść G-1894, 6i, 6k, 6l, 6m i 6n. ADR-0139 czeka na G-1894, 6i i 6k, dlatego G-1894 idzie osobno, przed resztą 6o.
### Wartości
| Co | Wartość | Źródło |
|---|---|---|
| Tempo jednostki z kontaktem, gdy Seki prowadzi | `max(pas × 1,4, v_Seki + min(5, 0,25 × (odległość − 9 m)))` | decyzja „Szybciej zawsze”; wzór to propozycja bez pomiaru: 9 m to dzisiejszy odstęp kolumny, 5 m/s zbliżania starcza, by nadrobić 30 m w kilkanaście sekund |
| Sufit tempa | 36 m/s (130 km/h) | propozycja bez pomiaru: planowane hamowanie 4 m/s² daje już 162 m drogi (obliczone) |
| Bez zmian zostają | łuki 3,5 m/s², hamowanie 4 m/s², odstępy; dojazd na wezwanie, szukanie, zatrzymanie 8c2, Seki pieszo | kod: `world/police-driver.ts:25-40`; zakres przyjęty 22.12 w przeglądzie |
| Tempo we mgle i smogu | całe tempo × udział wzroku, najmniej 0,6 | decyzja 19.12 („zwalnia we mgle”); 0,6 to propozycja bez pomiaru: wolniej radiowóz stałby się przeszkodą dla ruchu |
| Bez strzałów z okna | od gęstości mgły 0,5 | decyzja 19.12 („nie strzela”); próg to propozycja bez pomiaru: połowa skali, zasięg wzroku spada tam do 30 m |
| Punkt przeczesywania | pas 40–150 m od `lastKnown`, co najmniej 60 m od punktów innych jednostek, 8 prób | przyjęte 22.12; 150 m to krąg z minimapy (kod: `HEAT_SEARCH_RADIUS`), reszta bez pomiaru |
| Losowanie i jazda | `deriveRandom(seed, "sweep:<id>:<krok wyboru>")`, prędkość pasa, bez syreny | jazda przyjęta 22.12; krok wyboru to propozycja, bo jest znany także po wczytaniu |
| Obława | po 0,5 s patrzenia z najwyżej 40 m: heat 1 bez przestępstwa i reputacji, po zgubieniu 20 s szukania | decyzja „Pościg, gdy ją widzą”; kod: `wantedSighting`, `HEAT_SEARCH_SECONDS`; 0,5 s to propozycja bez pomiaru: mignięcie na skrzyżowaniu to za mało |
| Wzrok nad dachem | najpierw klatka (1,25 m), potem oczy: 1,50 m stojąc, 1,13 m w kucnięciu | decyzja „Widzą głowę nad dachem”; kod: `world/hitscan.ts:135-139` |
| Co ją zasłania stojącą | taksówka 1,60 m, van 1,95 m, dostawczy 2,45 m; nie zasłania sedan 1,45 m, hatchback 1,40 m, Datsun 1,375 m | kod: `VEHICLE_SIZE`. Dotyczy aut zaparkowanych, bo jadące nie są w promieniu wzroku |
| Przyczepność na mokrym | `1 − 0,15 × min(1, wetness / 0,3)` | decyzja „10–20% mniej”; wzór to propozycja. Ulice są mokre w 55% godzin, a mediana `wetness` wynosi wtedy 0,44 (obliczone z `weatherAt`, 50 ziaren po 7 dni). Samo `0,15 × wetness` z przeglądu dałoby więc zwykle 7% |
| Gdzie sucho | P-1, P-2, wnętrze W-3 | przyjęte 22.12 |
| Cele czasu zgubienia, od ostatniego kontaktu do heat 0 (mediana) | poziom 1: 20–45 s, poziom 2: 50–80 s, poziom 3: 90–120 s | dolna granica to samo szukanie (kod), górna to propozycja bez pomiaru: przeczesywanie ma czasem odnowić kontakt |

Dawny cel „poziom 1 zgubiony autem w 60 s na prostej” jest skreślony, bo przeczy decyzji o tempie.
### Test przyjęcia
Ziarna 3, 5 i 9, mediana, jeśli nie napisano inaczej. Każdy próg z obu stron.
- **G-1894:** czas szukania i przyjazd posiłków przy skanerze trwają w czasie świata tyle, co bez niego.
- **6i:** al. Solidarności (na mapie ok. 1050 m od końca do końca), ruch wyłączony, bezchmurnie, Seki 20 i 30 m/s: odstęp na końcu najwyżej o 5 m większy niż po 10 s. Dziś pada, bo najszybszy pas daje 18,9 m/s. Ulica z pasem 8 m/s, Seki 12,8 m/s: tak samo (dziś 11,2 m/s). Al. Tysiąclecia z przeglądu jest za krótka: ok. 670 m, czyli 22 s przy 30 m/s. Z ruchem: zderzeń radiowozu na przejazd Grafą nie więcej niż przed zmianą; punkt odniesienia zmierzyć od nowa, bo od 27.12 radiowóz jeździ inaczej (#2125, #2132, #2139 i późniejsze). We mgle 1,0 radiowóz jedzie 0,6 tempa. Blokada przy skali czasu 0,6 i 0,3: wybrana jednostka dojeżdża przed Seki (G-2099).
- **6j:** ta sama scena co `police-window`: przy mgle 0,45 strzela, przy 0,55 zero strzałów.
- **6k:** dwie jednostki z załogą w środku, 15 s po zgubieniu: co najmniej 40 m od siebie i obie w kręgu 150 m. Dziś obie stoją przy `lastKnown`. Zapis w trakcie i wczytanie: ten sam przebieg przez 360 kroków.
- **6l:** obława, Seki mija radiowóz autem w 25 m: heat 1 po 0,5 s, załoga zostaje w środku. Przejazd widoczny przez 0,4 s: nic. Druga jednostka, która jej nie widzi, szuka pieszo. Dziś załoga wysiada.
- **6m:** 20 m od radiowozu, za rzędem sedanów: stojąc jest zgłoszenie, w kucnięciu nie ma, za vanem nie ma w obu pozycjach. Dziś pierwszy przypadek pada.
- **6n:** hamowanie ze 100 km/h przy `wetness` 1 dłuższe o 10–22%; zmiana pasa przy 60 km/h z pełnym asystentem bez obrotu; w P-1 i radiowozem bez różnicy.
- **6o:** po jednym teście na błąd: przejazd przez blokadę nie rani załogi, dwa radiowozy na skrzyżowaniu ruszają w 5 s, w pościgu bryła nie pojawia się w aucie ruchu.
- **6p:** trzy trasy (al. Solidarności, Grafa, Kapucyńska), poziomy 1–3. Prosta bez skrętu: 0 zgubień. Dwa skręty z przerwanym wzrokiem: szukanie zaczyna się w 15 s. Czasy zgubienia w celach z tabeli.
### Przypadki brzegowe
- **Zwolniony czas:** radiowóz z fizyką zwalnia ze światem od 25.12 (G-1863, ADR-0136 etap 4a), skręt PIT też. Szybszy pościg bez tego byłby jeszcze mocniejszy, stąd kolejność.
- **Wczytanie w przeczesywaniu:** droga jednostki jest w zapisie, a cel trzyma flaga `tessen-sweep:<id>`, jak `tessen-joined:`. Flaga znika, gdy wraca kontakt, kończy się heat albo jednostka zjeżdża na trasę.
- **Brak pasa spełniającego warunki:** po 8 próbach jednostka zostaje na miejscu i próbuje znowu po 5 s.
- **Załoga pieszo w chwili zgubienia:** szuka pieszo jak dziś, jej radiowóz nie przeczesuje.
- **Obława, gdy załoga już wysiadła:** idzie pieszo, nie wraca biegiem do auta. Gdy Seki wysiądzie do 60 m od radiowozu, załoga wysiada za nią (istniejące `crewToHer`).
- **Przebranie Tessen:** 6l i 6m go nie omijają.
- **Mgła w scenach testów:** ziarno 3 o 10:00 ma mgłę 1,0 i suchą jezdnię (obliczone z `weatherAt`). W tej scenie stoją `police-pit*`, `police-chase` i `determinism-cars`, więc 6i i 6j zmienią ich warunki. Autor podaje pogodę w teście wprost.
- **Pad i dotyk:** 6n nie zmienia wejść. Asystent `off` na mokrym sprawdzić na dotyku.
### Zapis i złoty hash
- Zapis: bez zmiany schematu w 6i–6p i w G-1894.
- `determinism` (podłoga bez aut): bez zmian w 6i–6p.
- `determinism-cars` (Grafa, ziarno 3, 10:00): 6i może go zmienić, tempo i zwalnianie we mgle idą w jednym PR-ze (decyzja 22.12). 6n go nie zmieni, bo `wetness` wynosi tam 0. Zmiana od pozostałych etapów mieści się w zgodzie ogólnej z sekcji „Złoty hash”.
### Czego nie wiadomo
- Czy 36 m/s nie podnosi liczby zderzeń i kosztu czytania przeszkód (rośnie z kwadratem prędkości). Rozstrzyga pomiar w 6i.
- Czy przeczesywanie znajduje Seki za często. Rozstrzyga 6p.
- Jak pościg wygląda i działa na telefonie: ocenia użytkownik w grze po 6p. Kurz i bryzgi spod gondoli idą do backlogu przy zamykaniu ADR-u.
