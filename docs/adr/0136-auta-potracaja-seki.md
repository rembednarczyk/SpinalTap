# ADR-0136: Auta z kierowcą potrącają Seki, gdy idzie pieszo

Status: Przyjęty (22.12, decyzja użytkownika: „Tak, radiowóz i rozpędzone auto mają ją potrącać”, a potem cztery odpowiedzi „zgodnie z rekomendacjami”, `docs/decyzje.md`). Liczby z dopiskiem „przyjęte” potwierdza pomiar etapu 0. Rozszerza ADR-0118. Zmienia ADR-0050 (kolizja z graczem, strzały) i jeden wiersz tabeli ADR-0133. Dotyczy też ADR-0116 (radiowóz), ADR-0031 (limity plików), ADR-0066 (trudność), ADR-0089 (żetony ataku), ADR-0097 (wysiadanie), ADR-0130 (energia zderzenia). Projekt i obie recenzje: `docs/plany/projekt-auta-potracaja-seki-22-12.md`; gdzie projekt i recenzja się różnią, obowiązuje recenzja. Etapy 0–4b są na main (#2052, #2079, #2081, #2085), następny jest etap 5. W grze: Seki nie przechodzi przez stojące i wolne auta, a auta zwalniają razem ze światem. Potrąceń jeszcze nie ma. 22.12 użytkownik przyjął skrót etapu 9: radiowóz zawsze hamuje, a §7 ma tylko jedną regułę. Stan kodu w regułach: `origin/main` 3addd562, ścieżki od `packages/`. Od H5 (#2044) ruch z `traffic-system.ts` jest w `systems/traffic-{drive,push,yield,spawn}.ts`, a od H4 (#2038) wezwania w `systems/police-{dispatch,stages,unit-body}.ts`. Reguły powstały z czytania kodu; zmierzone jest tylko to, co podaje tabela etapu 0.

## Kontekst
- **Auto z fizyką** (radiowóz na wezwaniu, auto Seki) pomija ją całkiem: `sim/src/world/vehicle/world-car.ts:330`. Seki przez nie przechodzi (G-1088).
- **Ruch uliczny i patrole na trasie** są kinematyczne. Hamują przed nią, a `pushOut` wyjmuje ją z obrysu bez obrażeń (`sim/src/systems/traffic-system.ts:421-441`, wywołanie `:787`). Dla niej jednej nie ma tam sprawdzenia wysokości (`:424`).
- **Rzut, tor, ragdoll i wstawanie** są gotowe dla pieszych (ADR-0118, `strike.ts`, `strike-run.ts`). Zabity rzut ma `up: null` (`strike.ts:238`), więc uratowana Drugim Sercem leżałaby bez końca.
- **Spłoszone auto** ucieka z 1,7 prędkości pasa, liczoną już po limicie 50 km/h (`traffic-system.ts:55`, `:706`, `:714`): do 83 km/h na głównej ulicy, droga zatrzymania 29 m (obliczone).
- **Zwolniony czas:** auto ruchu ma prędkość własną `st.v` bez zwolnienia, a naprawdę jedzie wolniej (`traffic-system.ts:757`, `:780`). Po końcu zwolnienia nadrabia zegar i jedzie 1,3 raza szybciej niż `st.v`, do 13 s (`:497-501`, `BEHIND_MAX` 4 s, obliczone). Radiowozy z fizyką nie zwalniały wcale (G-1863, naprawione w etapie 4a).

## Wzorce
- **Zapowiedź przed ciosem** (telegraph) i **karencja po ciosie** (mercy invincibility): stały zwyczaj gier akcji. Różnica: karencja chroni tylko przed autami i ma widoczny skutek, auto staje.
- **Potknięcie i rzut jako dwa stopnie reakcji** (hit reaction tiers). Potknięcie to istniejący `stagger` z odrzutem (`world/stagger.ts`, `world/knockback.ts`), rzut to ADR-0118.
- **Krzywa ryzyka Tefta (2011)** z ADR-0118. Różnica: dla niej daje tylko obrażenia, bez losu śmierci. Kostka pasuje do tłumu, a gracz ma móc się nauczyć, ile kosztuje błąd.
- **Hamowanie z obserwacji** (defensive driving): spłoszony kierowca, który ma pieszego przed sobą, staje.
- **Stan nadrzędny** (hierarchiczna maszyna stanów, „State” z „Game Programming Patterns”): `struck` jest stanem, a każdy system sam sprząta swój ruch. `strikePlayer` nikogo nie woła i nie tworzy cykli importu.
- **Przełącznik funkcji** (feature toggle) według `fleeDescent` (`sim/src/simulation.ts:149`, `:164`).

## Decyzja

### 1. Kto i kiedy potrąca
1. Potrąca tylko auto **z kierowcą**: ruch uliczny, patrol na trasie, radiowóz jadący na wezwanie albo z niego. Auto bez kierowcy, śpiące i wrak jest dla niej przeszkodą. Za kierownicą, przy wsiadaniu i w klipie wysiadania nic jej nie potrąca.
2. Radiowóz **zawsze przed nią hamuje** i nie celuje w nią (odpowiedź 2). Celowe taranowanie wymaga osobnego ADR-u.
3. **Prędkość uderzenia** to mniejsza z dwóch: prędkość zbliżania i prędkość auta w stronę pchnięcia. Obie liczy się z **widocznego ruchu**, czyli przesunięcia w kroku podzielonego przez `ctx.dt`, ale **nigdy ponad prędkość własną auta** (`st.v`, dla auta z fizyką `car.vel`). Ruch uliczny ma już takie `v.velocity`, a auto z fizyką po naprawie G-1863 ma `realVelocity` (`world/vehicle/car-pace.ts`, `car.vel × worldTimeScale`, jej auto samo `car.vel`). Dzięki limitowi auto nadrabiające zegar uderza jak przy 50 km/h, nie jak przy 65 (26 zamiast 39 HP, obliczone). Z prędkości uderzenia liczy się strata prędkości auta i tor rzutu, a głębokość styku z §1.7 z widocznego ruchu bez limitu.
4. **Skaner nie jest tarczą.** O tym, czy jest potknięcie, czy rzut, decyduje ta sama mniejsza z dwóch prędkości, ale policzona z prędkością **własną** auta zamiast widocznej. Zwolniony czas zmniejsza tylko obrażenia, a rzut zabiera zawsze co najmniej 19 punktów, tyle co przy 30 km/h. Auto jadące 50 km/h przy skanerze (widoczne 30 km/h) rzuca ją i zabiera 16 zamiast 26 HP (obliczone). Przy przyspieszeniu widać 15 km/h, poniżej progu, więc auto tylko staje: ta zdolność trwa 4 s i odnawia się 16 s (`core/src/abilities/abilities.ts:19-20`).
5. **Progi:** poniżej 5 m/s (18 km/h) prędkości uderzenia nie ma obrażeń. Powyżej jest potknięcie, a od 30 km/h, liczonych jak w §1.4, rzut (przyjęte). Pozostali piesi zostają przy 4 m/s (`strike.ts:24`).
6. Uderza **tylko przód albo tył**. Bok ją odsuwa.
7. Styk musi iść **przez zderzak**: zachodzenie nie głębsze niż jeden krok zbliżania plus 0,15 m (przyjęte). Głębsze oznacza teleport, wczytanie albo auto postawione na niej: wychodzi w tym samym kroku najbliższą krawędzią obrysu, za którą nie ma ściany ani innego auta, bez obrażeń, i dostaje karencję (wyjścia pilnuje `sim/test/traffic.test.ts:417-429`).
8. **Wysokość:** Seki i auto muszą być na tym samym poziomie, z różnicą poniżej wysokości ciała. Dotyczy to też samego wypychania.
9. **Auto ruchu** potrąca dopiero po 1,5 s nieprzerwanej jazdy w świecie (przyjęte). Pojawienie i skok na rozkład zerują ten czas. Radiowóz z fizyką nie ma takiego licznika, bo zabezpieczają go §1.7 i §7.
10. **Auto popchnięte nie potrąca.** Radiowóz, w który uderzyło inne auto szybciej niż 1 m/s, przez 1 s tylko staje na niej (przyjęte). Zapamiętuje to flaga `tessen-shoved:<id>@<krok>` w `domain.flags`, wzorem `tessen-pit:` (`world/police-pit.ts:52-62`), więc zapis ją niesie bez zmiany schematu. Ruch uliczny jest kinematyczny i nic go nie popycha.

### 2. Styk bez potrącenia: auto staje na niej jak na ścianie
Obowiązuje w karencji, podczas `struck`, poniżej progu, przy aucie bez kierowcy i przy popchniętym. Przy wyłączonym `playerStrikes` auto z fizyką i kierowcą jadące od 5 m/s przechodzi przez nią jak dziś (`world-car.ts:330`), a ruch uliczny dalej używa `pushOut`.
1. Styk przodem albo tyłem: auto **traci całą prędkość w jej stronę**, cofa się o swój ruch w tym kroku i nie ponosi szkody. Ona nie jest niesiona na masce. Jeśli to ona weszła w stojące auto, zatrzymuje się na nim jak na ścianie.
2. Styk bokiem: odsuwa się o zachodzenie w bok, **zawsze na swoją stronę i nigdy na drugą stronę auta**. Gdy jest tam ściana albo inne auto, cofa się jej własny ruch z tego kroku, a jeśli obrysy dalej zachodzą, staje auto i cofa swój. Nic jej nie zgniata ani nie wrzuca na sąsiedni pas.
3. **Podczas `struck` nic jej nie przesuwa.** Miejsce daje wyłącznie tor rzutu. Auto, które ją rzuciło, hamuje pełną siłą, a od jej lądowania też jest zatrzymywane.
4. Gdy leży i wstaje, ruch i radiowozy stoją za nią i nie zaczynają objazdu. Koła jej nie ranią.

### 3. Karencja i wysiadanie
1. **Karencja trwa 2 s** jej czasu (`ctx.dt`, przyjęte) i ma cztery początki: chwila wysiadania na jezdnię, potknięcie, wstanie po rzucie, wyjście z obrysu z §1.7. Działa tylko na auta. Trzyma ją flaga `car-grace:<początek>@<krok>` w `domain.flags`, więc zapis ją niesie.
2. Od początku klipu wysiadania (3,2 s klipu w tempie 1,4, czyli 2,3 s, obliczone z `car-act.ts:17`) miejsce przy drzwiach po lewej liczy się dla ruchu i radiowozów jak stojący pieszy, więc hamują wcześniej.
3. **Stronę wybiera się raz, na początku.** `exitSide` (`vehicle-system.ts:256`) woli wtedy stronę, na którą przez 3 s (klip i 0,7 s zapasu, przyjęte) nie wjedzie żadne auto. Gdy wjedzie na obie, wysiada po lewej i chroni ją karencja. Klip jest tylko dla lewej strony, więc na jego końcu (`endAct`, `:318-324`) nadjeżdżających aut już się nie czyta: wychodzi po lewej, chyba że stoi tam ściana albo auto. Dopiero wtedy, tak jak przy obu stronach zastawionych od początku, próbuje kolejno drugiej strony, przodu, tyłu i miejsca za sąsiednim autem, więc nie utknie w środku.

### 4. Spłoszone auta
Auto ucieka przed strzałem tylko wtedy, gdy Seki na piechotę nie ma na jego drodze: do 45 m wzdłuż pasa i do 5 m od jego osi (przyjęte, z zapasem ponad obliczone 29 m). W przeciwnym razie wybiera postój. Warunek działa w każdym kroku, więc auto już uciekające zatrzymuje się, gdy ona znajdzie się w tym obszarze. Dotyczy to też strzałów wrogów.

### 5. Unik i ostrzeżenie
1. **Unikiem jest każdy ruch w bok.** Auto ją tylko odsuwa, jeśli przy styku oddala się od osi auta, a w obrysie jest najwyżej 0,5 m jej szerokości. Wystarcza 1 m/s w bok albo połowa prędkości, na jaką pozwala jej w tej chwili stan (rany, celowanie, kucanie, ciało na ramieniu), jeśli to mniej (przyjęte). Stałego progu biegu nie ma, bo ranna zwalnia do 0,7, a przy 15% zdrowia nie sprintuje (`core/src/combat/wounds.ts:8-26`). Przewrót, zryw i skok nie mają osobnych praw, a gra nie poleca przewrotu przed autem.
2. **Ostrzeżenie** powstaje, gdy auto z kierowcą dotrze do niej w ciągu 1,5 s widocznego ruchu i do zatrzymania potrzebuje ponad 4 m/s² (przyjęte). Klakson brzmi od razu, najwyżej co 3,5 s (wspólna stała `HORN_EVERY`; od ADR-0133 P5 co 6 s, decyzja 19.12), przez istniejące `VehicleHorned`. Nie ma kierunku, bo `AudioPort.play` nie zna położenia (`core/src/ports/audio-port.ts:8`). Kierunek daje HUD: strzałka na krawędzi ekranu, gdy auto jest poza kadrem. Czas zejścia ze środka auta do granicy uniku (obliczone, sedan / radiowóz / trolejbus): sprint 0,13 / 0,17 / 0,19 s, bieg przy 15% zdrowia 0,32 / 0,41 / 0,47 s, taki bieg z ciałem na ramieniu 0,54 / 0,68 / 0,79 s. Na reakcję zostaje co najmniej 0,7 s. Zachwianie po ciosie (0,35 prędkości) nie jest tym objęte.
3. Kto wejdzie pod auto bliżej, niż ono zdąży stanąć, zostanie potrącony. Obliczone: 50 km/h i 9 m/s²: wejście 2 m przed autem daje 45 km/h, 6 m daje 33 km/h, od 10,7 m auto staje. Radiowóz 65 km/h, 6 m: 53 km/h przy 9 m/s² i 60 km/h przy planowanych 4 m/s².

### 6. Obrażenia i śmierć
1. **Punkty** są stałą funkcją prędkości uderzenia, bez losu: od 5 (18 km/h) prosto do 19 (30 km/h), dalej `100 × harmShare(ryzyko)` z ADR-0118. Rzut daje co najmniej 19 (§1.4). Uderzenie w ścianę po locie podnosi ryzyko przez `either`. Pierwszy rzut strumienia dalej się losuje, ale dla niej niczego nie rozstrzyga.
2. **Kolejność:** zaokrąglone punkty, pancerz tułowia (`mitigate`), trudność (`damageTaken`), limit. Ubranie tułowia zużywa się raz (odpowiedź 3).
3. **Limit: jedno potrącenie zabiera najwyżej 80% maksymalnego zdrowia** (przyjęte), po trudności i po ścianie, także przy własnym poziomie trudności do 3 (`core/src/difficulty/difficulty.ts:49`). Limit stoi w `strikePlayer`. „Zdrowa” znaczy: ma ponad 80% zdrowia, i wtedy jedno auto jej nie zabija (odpowiedź 1).
4. Potknięcie zostawia co najmniej 1 HP. Rzut zabija, gdy obrażenia po limicie sięgają zdrowia, które zostało. Wynik zapada przy styku, śmierć następuje w miejscu spoczynku. Leczenie w locie nic nie zmienia i nie jest możliwe (§9).
5. **Drugie Serce:** gdy ją uratuje, rzut przestaje być śmiertelny i Seki wstaje 0,8 s później.
6. Przyczyna to `struck`, a `lastHitBy` to id auta. Nie ma przestępstwa, poszukiwania ani zmiany reputacji.

HP zabrane przy 100 HP maksimum (obliczone; opowieść / normalny / trudny / własny ×3):

| Prędkość | Pancerz 3 (początkowy) | Pancerz 8 (limit) |
|---|---|---|
| 24 km/h (potknięcie) | 5 / 9 / 13 / 27 | 2 / 4 / 6 / 12 |
| 30 km/h | 8 / 16 / 22 / 48 | 6 / 11 / 15 / 33 |
| 50 km/h | 13 / 26 / 36 / 78 | 11 / 21 / 29 / 63 |
| 65 km/h | 20 / 39 / 55 / 80 (bez limitu 117) | 17 / 34 / 48 / 80 (bez limitu 102) |
| 80 km/h | 29 / 57 / 80 / 80 (bez limitu 171) | 26 / 52 / 73 / 80 (bez limitu 156) |

### 7. Radiowóz dostaje bryłę
1. **Bryła, która powstaje, może stanąć przed nią.** Gdy Seki jest przed radiowozem i do 5,5 m od jego trasy (`LINE_SIDE`, `world/police-row.ts:62`), dostaje on bryłę z prędkością najwyżej √(2 · 9 · (odstęp od zderzaka − 10 m)), a bliżej niż 10 m z zerową (przyjęte). Przy 65 km/h limit działa poniżej 28 m (obliczone). Ta sama funkcja liczy prędkość w obu gałęziach `takeCall` (`sim/src/systems/police-dispatch.ts:60`) i w `stepBody` (`police-unit-body.ts`). Żywa podmiana działa zawsze: patrol, który już jedzie ulicą, nie może zniknąć jej sprzed oczu. Bryła nie powstaje na niej, na innym człowieku ani na aucie: wtedy bierze najbliższy wolny punkt trasy. Część już działa (#2139): na wezwaniu bryła nie powstaje w aucie ruchu, tylko czeka na miejsce (`comesOnAt`). Zostają Seki, inni ludzie i pościg.
2. **Poza tym bryła przychodzi i znika jak dziś:** poza jej wzrokiem, a radiowóz bez bryły przez 5 s `ghost` mija ją bez styku. Dawne punkty §7.2–7.6 (granica 51 m, cofanie, czekanie 3 s, pojawienie na widoku, syrena przed bryłą) skreślone 22.12: chroniły przed zdarzeniem, którego w pomiarze prawie nie ma.

### 8. Wrogowie w czasie rzutu
1. Od styku do chwili, gdy stanie, nikt nie zaczyna strzału ani ciosu, a cios w zamachu nie trafia (`land` w `melee-system.ts:118` pomija ją w `struck`). Wstrzymanie dotyczy czterech wejść: `attack` i `punchBareHanded` (`ai/ganger-fight.ts:84`, `:61`), snajpera (`ai/sniper-ai-system.ts:164`) i strzelca z okna (`ai/window-gunner.ts:116`). Wybuchy ranią jak zwykle.
2. Walczący wręcz trzymają się w tym czasie co najmniej 2,5 m od niej.
3. Po wstaniu napastnik czeka 0,5 s plus 0,35 s razy jego miejsce w kolejce według id, **bez górnej granicy**, a potem ma zwykły zamach (przyjęte). Miejsca liczy się od zera, więc ośmiu rusza między 0,5 a 2,95 s (obliczone), każdy w innym kroku. Czas liczy się w krokach jej czasu (`ctx.dt`) od flagi wstania z §3.1, więc skaner go nie wydłuża i nie ma osobnych liczników.
4. **Potknięcie nie wstrzymuje ognia**, więc wolna taksówka nie jest tarczą. To 0,6 s istniejącego `stagger` i odrzut.
5. W czasie `struck` stoją odnowienia i regeneracja: zdrowie (`body-system.ts:18-30`), RAM (`scanner-system.ts:438`), wytrzymałość, zryw, zdolność, Drugie Serce. Działające zdolności i wzmocnienia wygasają normalnie.

### 9. Co może, gdy leci i leży
1. `struck` wchodzi do `playerHeld` (`sim/src/world/takedown.ts:13`) i ma własne sprawdzenie w interakcji i wsiadaniu (`useCar` w `world/vehicle/car-boarding.ts`). Skaner się wyłącza.
2. Komendy ekwipunku, leczenia, handlu i podróży są odrzucane w `applyCommand` (`sim/src/world/command-table.ts:82`) z jednej tabeli `HELD_WHILE_STRUCK`. Aplikacja nie otwiera menu postaci, telefonu, czekania ani mapy podróży: warunek wchodzi do wspólnego `free` (`app/src/controllers/compose.ts:185`). Pauza i opcje działają.
3. Każdy system sprząta po sobie, gdy widzi `struck`: ruch kasuje `mantle`, `fall` i `airPeak`, drabina puszcza (`letGo`), a przewrót, krok w bok i zryw zerują liczniki. Po wstaniu żaden stary ruch nie wraca. Rzut nie daje obrażeń od upadku.
4. Niesione ciało odkłada `carrySystem` w miejscu styku, a gdy nie ma miejsca, zostaje ono na ramieniu. Trwające obalenie się urywa.
5. Rozmowa i sklep kończą się przez nowe `endTalk` z powodem `struck` i własnym tekstem. `threaten` zostaje dla walki. Auto nie ustawia `lastThreat`, więc jej własny strzał po potrąceniu dalej jest przestępstwem.
6. Leży co najmniej 0,4 s po zatrzymaniu. Potem wstaje na ruch albo skok, najpóźniej po 1,2 s, a wstawanie trwa 1,1 s (`strike-run.ts:18`). Inni ludzie leżą 0,8–4 s, jak dotąd.
7. Wstaje w miejscu spoczynku. Gdy nie da się tam stać (woda, bryła, skraj mapy, niewczytany chunk), wraca do ostatniego dobrego punktu toru, a bez niego do miejsca styku.

### 10. Obraz
1. **Pierwsza osoba: poziomy obraz dla wszystkich** (odpowiedź 4). Oko jedzie ze środkiem ciała z toru, opada do wysokości leżenia i podnosi się. Pochylenie wraca do zera, przechyłu nie ma, kierunek zostaje z chwili styku, a obrót nie przekracza 60°/s (przyjęte). Głowa ragdolla niczym nie steruje. `wakeEye` (`engine/src/camera/camera-rig.ts:60-67`) się nie nadaje, bo bierze pełny kierunek głowy. Broni nie widać. Przełącznika z widokiem z głowy nie ma.
2. **Trzecia osoba:** kamera idzie za środkiem ciała, a rozglądać się można od chwili zatrzymania.
3. Ragdoll Seki nigdy nie jest tym zamrażanym ponad budżet.

### 11. Zapis
1. Schemat się nie zmienia, wersja zostaje taka, jaka jest na main. Karencja, wstanie i popchnięcie radiowozu to flagi z numerem kroku. Znikają, gdy ich czas minie albo radiowóz wróci do ruchu.
2. **Zapis czeka tylko w `struck`.** Warunek dochodzi do bramki `airborne` (`app/src/controllers/compose.ts:219-222`): ręczny zapis odmawia z własnym komunikatem, automatyczny czeka. W karencji i w kolejce wrogów zapis działa zwyczajnie, także ostatni zapis przy chowaniu aplikacji na telefonie (`autosave-controller.ts:122-131`), więc wysiadanie i wyjście z gry niczego nie traci. W środku rzutu czeka jak dziś w locie.
3. Czas życia auta ruchu nie wchodzi do zapisu, tak jak cały ruch (wyjątek z ADR-0050).

### 12. Przełącznik
`playerStrikes` ma stałą domyślną `PLAYER_STRIKES = false` oraz parametr w `Simulation.create`, `fromSnapshot` i `runReplay` (`sim/src/replay/replay.ts:15`). Aplikacja we wszystkich trzech miejscach (`app/src/game-session.ts:80`, `session-flow.ts:64`, `:112`) bierze stałą, a testy włączają pole wprost, jak `sim.fleeDescent`. Etapy 6–13 uruchamiają swoje testy z włączonym przełącznikiem. **Włączenie to osobny PR**, który zmienia tylko stałą, oczekiwania testów i `changelog.d/`.

## Kontrakty (`core`, właściciel Architekt)
- `DialogueInterruptReason` dostaje `"struck"` (`core/src/events/domain-events.ts:324`).
- `PlayerDied` dostaje opcjonalne `cause?: CorpseCause` (`:31`), dla napisu na ekranie śmierci.
- Nowe zdarzenie: `VehicleBumped { vehicleId, victim, speed, at }` (potknięcie). Klakson ostrzegawczy to istniejące `VehicleHorned` (`:152`), którego słucha już `app/src/presenters/world.ts:70`. Port audio się nie zmienia. Rzut dalej daje `VehicleRanOver`.
- Strzałka HUD: symulacja trzyma `session.carWarning`, `app/src/controllers/hud-sync.ts` zamienia je na kąt i czas w modelu widoku UI. UI nie czyta `sim`.

## Co zmienia się w innych ADR-ach
- **ADR-0118 §2 (Styk), §3, §4:** dla Seki próg 5 m/s, potknięcie do 30 km/h, stałe punkty bez losu, limit 80%, karencja, czas leżenia, zakaz ciosów kołem. „Auto bez kierowcy potrąca tak samo” zostaje dla innych, dla niej nie.
- **ADR-0118 §6, „Ruch uliczny nie potrąca”:** przestaje obowiązywać dla Seki. Innych pieszych ruch uliczny dalej nie potrąca. Kontrakt `Transform.struck` bez zmian.
- **ADR-0050, „Kolizja z graczem”** (`docs/adr/archiwum/0050-zywe-ulice-meble-tlum-ruch.md:40`): zdania o wypychaniu i o tym, że pojazd nikogo nie rani, zastępują §1 i §2. **„Strzały”** (`:39`): ucieczka tylko bez Seki na drodze (§4).
- **ADR-0116 §5**, „Pieszej Seki radiowozy nie taranują: hamują przed nią i załoga wysiada”: zostaje. Dochodzi, że radiowóz, który nie zdążył wyhamować, potrąca, oraz reguła bryły z §7.
- **ADR-0133, tabela odstępstw:** wiersz o panice dostaje warunek z §4. Klakson ostrzegawczy przy bezpośrednim niebezpieczeństwie jest zgodny z art. 29 ust. 2 pkt 2.
- **Decyzja G-1828 z 21.12** (skręt PIT w czasie fizyki aut) obowiązuje do naprawy G-1863, więc kończy ją etap 4a.

## Etapy (każdy osobny PR)

Etapy 2 i 3 nie zmieniają zachowania, więc pilnują ich istniejące testy. Etap 5 zmienia tylko zwolniony czas (lot pieszego, G-2102). W pozostałych etapach z kodem nowy test pada bez zmiany. Od etapu 6 reguły uderzenia działają za przełącznikiem. Wyjątkiem są ucieczka spłoszonych aut (etap 10) i hamowanie przed drzwiami z ostrzeżeniem (etap 11), które działają od razu.

| Etap | Właściciel i pliki | Test | Co widzi gracz |
|---|---|---|---|
| **0. Pomiar i bramka** | QA: `sim/test/audit/player-strike.audit.ts`, ten ADR, wiersz w `docs/adr/README.md` | sonda i bramka niżej | nic |
| **1. Wypychanie z aut** (G-1088) | Simulation: najpierw `pushOut` do nowego `systems/traffic-push.ts` (`traffic-system.ts` ma 499 z 500 liczonych linii, zmierzone), potem `world-car.ts`, `roomFor` i `exitSide` w `vehicle-system.ts`. Styk z §2 dla aut z fizyką bez kierowcy i wolniejszych niż 5 m/s | `vehicle-push-player`: nie przechodzi przez własne auto, przyparta do ściany nie trafia na drugą stronę auta, radiowóz od 5 m/s zachowuje się jak dziś, auto piętro wyżej jej nie rusza, przy ścianie nie kończy w bryle, wysiada zastawiona z obu stron; `police-call`, `police-shots`, `police-chase`, `police-round-parked`; oba hashe bez zmian | nie przechodzi przez stojące i wolne auta |
| **2. Kontrakty** | Architekt: `core/src/events/domain-events.ts` | typecheck, i18n | nic |
| **3. Przeniesienia bez zmiany zachowania** | Simulation: `playerStatsOf` z pamięcią i `withPlayerMaxHp` do `world/player-stats.ts`; `defenderOf`, `landedDamage`, `wearPlayerClothes` do `world/player-defence.ts`; `stagger` do `world/stagger.ts`; `endTalk` wydzielone z `threaten` do `world/end-talk.ts` | istniejące testy bez zmian, `depcheck` bez cyklu | nic |
| **4. Zwolniony czas aut** (G-1863, dwa PR-y) | Simulation: `vehicle-system.ts`, wspólne `realVelocity`. 4a: auta bez niej za kierownicą jadą w czasie świata, jej auto dalej w jej czasie, a skręt PIT (`police-pit.ts:77-78`, `:204`) przechodzi na czas świata w tym samym PR-ze. 4b: zderzenia (`car-pair.ts`, `collideTraffic`) liczą zbliżanie z widocznych prędkości, a zmianę oddają w czasie danego auta | radiowóz i auto ruchu przy skanerze i przyspieszeniu: ta sama skala drogi i `realVelocity`; `police-pit*` także przy skanerze, obrót radiowozu 26–30° jak bez niego; jej auto dogania zwolniony radiowóz: zbliżanie równe widocznemu | radiowozy zwalniają przy skanerze |
| **5. `Striker`** | Simulation: `strike.ts` dzieli się na plan i mały opis uderzającego (id, model, prędkość, hamowanie, kierowca, strata prędkości, szkoda), dla auta z fizyką i kinematycznego. Do tego lot pieszego w czasie świata i G-2102 (auto rzucone w zwolnieniu mocniej rani leżącego; luki w testach wymienia rejestr) | testy ADR-0118 bez zmian; testy na luki z G-2102 | nic |
| **6. `strikePlayer`** | Simulation: nowy `world/vehicle/strike-player.ts`, `strike-run.ts`, `death-system.ts` (przyczyna w `PlayerDied`, `:156`) | `strike-player`: tabela HP co do punktu, rzut przy widocznych 20 km/h daje 19 punktów, limit przy ×3 i ścianie, 24 km/h przy 5 HP zostawia 1 HP, śmierć w spoczynku z `cause: "struck"`, Drugie Serce wstaje, ten sam tor z ziarna, wstanie po rzucie do wody i w bryłę | nic (wyłączone) |
| **7. Czynności i komendy** (dwa PR-y) | Simulation: `takedown.ts`, `movement-`, `ladder-`, `perk-`, `ability-`, `carry-`, `interaction-`, `body-`, `scanner-`, `melee-system.ts`, `world/vehicle/car-boarding.ts`, `command-table.ts`. Infra: `compose.ts` (`free`) | `struck-held`: po jednym przypadku na podciąganie, drabinę, zryw, przewrót, niesione ciało, rozmowę, leczenie, zmianę ubrania, wsiadanie, regenerację zdrowia i RAM oraz cios będący w zamachu w chwili styku (0 HP); `lastThreat` bez zmian; w `app` cztery okna się nie otwierają | nic (wyłączone) |
| **8. Wrogowie czekają** | AI / NPC: `ai/ganger-fight.ts`, `ganger-tokens.ts`, `sniper-ai-system.ts`, `window-gunner.ts` | ośmiu wrogów, w tym sześciu wręcz, także przy skanerze: 0 obrażeń od strzałów i ciosów do wstania, po wstaniu pierwszy atak każdego w innym kroku, żaden przed upływem 0,5 s; przy potknięciu ogień trwa | nic (wyłączone) |
| **9. Radiowozy z fizyką** | Simulation: `world-car.ts` (uderzenie i styk), `police-unit-body.ts` (`comeOn`, `embody`, `stepBody`) i `police-dispatch.ts` (`takeCall`) z prędkością bryły z §7.1, `vehicle-system.ts` (popchnięcie) | wejście 6 m przed 65 km/h: jedno potrącenie; widziana z 60 m: zero; sprint w stojący radiowóz: 0 HP; dwa radiowozy w rzędzie, tylny wbija się w stojący przed nią: 0 HP; bryła powstająca 30 m i 8 m od niej staje przed nią; utknął za nią i mija ją bez bryły: 0 HP; `police-save` w karencji i po popchnięciu: gra wczytana jak grana po 120 i 600 krokach; żywa podmiana przy niej zostaje; to samo przy skanerze | nic (wyłączone) |
| **10. Ruch uliczny i spłoszone auta** | Simulation: nowy `systems/traffic-strike.ts` (uderzenie i styk z §2), zaczep w `traffic-drive.ts` (ucieczka: `FLEE`, `:36`) i `traffic-push.ts`, `police-driver.ts` (bez objazdu leżącej) | 4 m przed 50 km/h: 35–45 km/h; 12 m: auto staje; drugie auto 6 m od lądowania staje na niej bez ruchu ciała; auto uciekające przed strzałem staje przed nią; przy skanerze 50 km/h rzuca; w 13 s po skanerze uderza najwyżej z własną prędkością; przy ścianie obok trolejbusu i z autem z przeciwka nie zmienia strony i traci 0 HP | auta nie uciekają prosto na nią |
| **11. Wysiadanie i ostrzeżenie** | Simulation: `vehicle-system.ts`, `world/vehicle/car-seat.ts`, nowy `world/vehicle/car-warning.ts` (`VehicleHorned`, `session.carWarning`) | wysiadanie 8 m przed sedanem, trolejbusem i radiowozem z przeciwka: 0 HP; auto nadjeżdżające w ostatniej sekundzie klipu nie zmienia strony; ostrzeżenie przed uderzeniem, gdy była na pasie 0,5 s; zejście 0,5 s po ostrzeżeniu wystarcza zdrowej w sprincie, a przy 10% zdrowia, w celowaniu i z ciałem na ramieniu w biegu | ruch hamuje przed jej drzwiami, słychać klakson ostrzegawczy |
| **12. Ragdoll i kamera** (dwa PR-y) | Rendering: `renderer/ragdoll/`, `character-views.ts`; Physics & Controller: nowy plik w `engine/src/camera/` | pełny budżet: jej ragdoll żyje; oko do 0,3 m od toru z poprawką wysokości, obrót do 60°/s, zero przechyłu, nigdy pod ziemią; zrzuty przy 30, 50 i 65 km/h obejrzane przed commitem | nic (wyłączone) |
| **13. Zapis, dźwięk, HUD** (dwa PR-y) | Infra i UI: `compose.ts`, `presenters/world.ts`, `haptics.ts`, `hud-sync.ts`, `ui/src/hud/`, `death-screen.tsx`, `i18n/{en,pl}` | zapis w `struck` odmówiony, automatyczny czeka; w karencji zapis ręczny i przy schowaniu strony przechodzi, a po wczytaniu karencja trwa dalej; ekran śmierci nazywa przyczynę; jedno potrącenie to jeden dźwięk auta; strzałka tylko dla auta poza kadrem | nic (wyłączone) |
| **14. Włączenie** | Infra: stała `PLAYER_STRIKES`, `changelog.d/` | pełny zestaw w CI z wartością domyślną, w tym `police-*`, `traffic-*`, `alchemia-ramp-pass`, `determinism*` | auta ją potrącają |
| **15. Strojenie** | Simulation: tylko stałe i tabela w tym ADR-ze | sonda etapu 0 z włączoną funkcją, cele niżej | drobne zmiany liczb |

Testy zagrożone, uruchamiane z włączonym przełącznikiem od etapu 9: `police-call`, `police-shots`, `police-chase`, `police-round-parked`, `police-save`, `police-takeover`, `police-pit*`, `police-ram*`, `alchemia-ramp-pass` (w `app`), `traffic`, `traffic-panic`, `traffic-pedestrian`, `traffic-pass-room`.

### Bramka etapu 0
Sonda niczego nie zmienia w grze: odczytuje prędkość w chwili zachodzenia obrysów, bo radiowozy dziś przez nią przejeżdżają. Ziarna 3, 5 i 9, mediana. Raport podaje:
1. **Widoczna z daleka:** stoi na pasie od pełnej drogi zatrzymania, 100 prób na ruch i na radiowóz. Bramka: 0 uderzeń od 5 m/s.
2. **Wejście pod auto:** 100 przejść przez Grafa i al. Tysiąclecia przy odstępach 2–25 m, osobno dla ruchu i radiowozu. Bramka: przy odstępie do 6 m od auta jadącego co najmniej 45 km/h co najmniej 80 na 100 wejść daje 5 m/s lub więcej.
3. **Jak często radiowozy naprawdę ją trafiają:** 10 minut pościgu pieszo ulicą, liczba uderzeń i ich prędkości. Zmierzone 22.12, mediana 0. Użytkownik przyjął, że radiowóz mimo to zawsze hamuje.
4. **Strzelanina na ulicy:** 10 minut, uderzenia aut spłoszonych i pozostałych. To punkt odniesienia dla §4.
5. **Skaner i przyspieszenie:** punkt 2 powtórzony w zwolnionym czasie, z tym samym odstępem w chwili wejścia na pas. Bramka dla skanera (użytkownik, 22.12): gdy Seki staje na pasie, co najmniej 90 na 100 wejść, które bez niego kończą się rzutem, dalej kończy się rzutem, a mediana HP to co najmniej połowa mediany bez skanera. Gdy przechodzi, raport podaje samą liczbę, bo skaner ma jej pozwalać częściej zejść. Do tego punkt 1 w 15 s po skanerze: 0 uderzeń. Dla przyspieszenia raport podaje samą liczbę.

Wynik poza bramką 1, 2 albo 5 zatrzymuje etapy od 6. Etapy 1, 3 i 4 mogą iść wcześniej, bo naprawiają dzisiejsze błędy i niczego nie włączają.

**Cele etapu 15** (mediana trzech ziaren): 0 potrąceń w 10 minut spaceru chodnikami, 0 przy czekaniu na odstęp 25 m, 0 od spłoszonych aut w strzelaninie, bramka 5 dalej spełniona, 0 bez klaksonu, syreny albo widocznego auta w ostatniej sekundzie, chyba że weszła w drogę zatrzymania.

Uwagi obu rund recenzji są wpisane w reguły §1–§12; tabela „uwaga → reguła” jest w historii gita (299ca3cc) i w `docs/plany/projekt-auta-potracaja-seki-22-12.md`.

## Determinizm i złoty hash
Losowanie tylko ze strumienia `strike:<id>:<krok>:impact`, kolejka wrogów według id. Obu złotych hashy nic nie powinno ruszyć: podłoga testowa nie ma aut, a w `determinism-cars` Seki siedzi za kierownicą. Zmiana hasha w dowolnym etapie jest błędem do wyjaśnienia, zanim ktoś go zaktualizuje. Gdy wynika z przyjętych reguł, obejmuje ją zgoda ogólna z 23.12 (`docs/decyzje.md`, „Zgody na zmiany zachowania gry”, pkt 1).

## Konsekwencje
- Ulica jest groźna, a koszt błędu da się przewidzieć: 50 km/h zabiera na normalnym poziomie 26 HP. Osłabiona może zginąć.
- Auto, które się na niej zatrzymuje w karencji, staje w miejscu bez drogi hamowania. Wygląda to twardo, ale jest czytelne.
- W strzelaninie więcej aut stoi, więc ulica się korkuje, dopóki trwa ogień.
- Radiowozy potrącają bardzo rzadko (mediana 0 na 10 minut pościgu). Groźny jest ruch uliczny.
- Skaner zmniejsza obrażenia od auta i daje więcej czasu na zejście z pasa. Kto na pasie zostaje, tego auto rzuca tak samo, także na śmierć.
- Koszt: około 20 PR-ów, większość małych i niewidocznych do etapu 14.

## Ryzyka i sprawy otwarte
- **Hamowanie po otrzymaniu bryły** z §7.1 zakłada 9 m/s², a kierowca radiowozu planuje 4 m/s² i mocniej hamuje dopiero, gdy jedzie za szybko (`police-driver.ts:25`, `:44`). W prostym rachunku (obliczone, bez fizyki auta) z każdego odstępu 12–60 m zwalnia poniżej 5 m/s przed nią, resztę sprawdza test etapu 9.
- **Model Seki pod ragdollem** (strój, włosy, broń) nie był oglądany. Etap 12 może się podzielić. Do sprawdzenia przy budowie: jeśli nowa Seki (ADR-0132) wejdzie do gry po etapie 12, zrzuty trzeba powtórzyć na niej.
- **Nietypowe miejsca lądowania:** basen W-3, pomost, niewczytany chunk, drzwi do wnętrza. Reguła §9.7 je obejmuje, każde dostaje przypadek w teście etapu 6, żadnego nie sprawdzono w kodzie.
- **Czas bez kontroli:** przy 50 km/h rzut ma ok. 15 m (model ADR-0118), a całość do wstania szacujemy na 3,5–4,5 s. Jeśli to za długo, etap 15 skraca poślizg tylko dla niej.

## Dane do budowy (22.12)
### Stan na main
- Etapy 0–4b są na main, opisy niżej. Nie ma jeszcze `playerStrikes` i `strikePlayer`.
- Warunki wstępne spełnione: `dealDamage` (#2010) i rzut pieszych (ADR-0118).

**Wyniki etapu 0** (22.12, komplet):

Sonda: `sim/test/audit/player-strike.audit.ts` (komendy i czasy w nagłówku), ziarna 3, 5 i 9, od 10:00, bez tłumu, Grafa i al. Tysiąclecia. „Przed” to gra z `origin/main` 0e241c0f, „po” z 12bc0e99, czyli z #2016 (ADR-0133 P2b2), który zmienia jazdę ruchu ulicznego. Po nim powtórzono punkty 2, 4 i 5 dla ruchu, reszta jest z „przed”. Wszystkie liczby zmierzone: mediana, w nawiasie zakres po ziarnach. HP przy poziomie normalnym i pancerzu 3. Sprawdzian sondy: auto dokładnie 50 km/h daje jeden rzut przy 50 km/h i 26 HP, przejazd 0,1 m obok niej nic.

| Punkt | Przed #2016 | Po #2016 | Prób na ziarno | Bramka |
|---|---|---|---|---|
| **1. Widoczna z daleka** | ruch 0 uderzeń (0–0), radiowóz 0 (0–0) | nie powtarzano | 100 i 100 | **Spełniona** |
| **2. Ruch**, wejście 2–6 m przed auto jadące od 45 km/h, przechodzi | 92% (92–95), 33 km/h | 92% (91–92), 33 km/h | 92–100 | **Spełniona** |
| 2. Ruch, to samo, ale staje na pasie | 100% (99–100), 33 km/h | 98% (98–99), 33 km/h | 92–100 | spełniona |
| **2. Radiowóz** na sygnale, przechodzi | 95% (93–96), 38 km/h | nie powtarzano | 100 | **Spełniona** |
| 2. Radiowóz, staje na pasie | 97% (95–98), 37 km/h | nie powtarzano | 100 | spełniona |
| 2. Przechodzi z dalszego odstępu, ruch | 6,5 m i dalej: 0% (0–0) | 0% (0–0) | 91–97 | bez progu |
| 2. Przechodzi z dalszego odstępu, radiowóz | 6,5–10 m: 25% (11–33), dalej 0% (0–0) | nie powtarzano | 96–97 | bez progu |
| **3. Pościg pieszo, 10 min**, uderzenia radiowozów: środkiem pasa / zygzakiem przez całą ulicę / zygzakiem na 80 m | 0 (0–0) / 0 (0–1) / 0 (0–0) | nie powtarzano | 1 przebieg na sposób biegu | Mediana 0; użytkownik przyjął, że radiowóz mimo to zawsze hamuje. W 90 minutach jedno uderzenie: 19 km/h, 3 HP |
| 3. Te same przebiegi, auta ruchu | 1 (1–1) / 6 (4–9) / 1 (1–4); 18–45 km/h, 2–22 HP | nie powtarzano | jak wyżej | bez progu |
| **4. Strzelanina, 10 min**, auta spłoszone, w tej samej kolejności | 0 (0–1) / 2 (0–2) / 2 (2–3); 21–43 km/h | 0 (0–2) / 2 (1–3) / 3 (2–4); 22–46 km/h | 1 przebieg na sposób ruchu | bez progu, punkt odniesienia dla §4 |
| 4. Auta pozostałe | 0 (0–1) / 1 (0–2) / 1 (1–1); 19–41 km/h | 0 (0–0) / 0 (0–1) / 1 (0–2); 20–33 km/h | jak wyżej | bez progu |
| **5. Skaner, ruch, przechodzi** | rzutem zostaje 66% (65–68), HP 16 wobec 17 | 66% (63–67), HP 16 wobec 17 | 67–74 rzutów bez skanera | bez progu od 22.12 (decyzja użytkownika) |
| 5. Skaner, ruch, staje na pasie | 100% (100–100), HP 16 wobec 17 | 100% (100–100), HP 16 wobec 17 | 67–74 | **Spełniona** |
| 5. Skaner, radiowóz (przed etapem 4a) | 100% (100–100), HP 21 wobec 21 | nie powtarzano | 66–69 | Niczego nie dowodziło: radiowozy nie zwalniały (G-1863) |
| **5. Skaner, radiowóz, staje na pasie** (po etapie 4a, 25.12) | – | 100% (100–100), HP 16 wobec 21 | 66–69 | **Spełniona** (HP 76%) |
| 5. Skaner, radiowóz, przechodzi (po etapie 4a, 25.12) | – | 96% (95–98), HP 16 wobec 21 | 66–69 | sama liczba |
| 5. Przyspieszenie, radiowóz, staje i przechodzi (po etapie 4a, 25.12) | – | rzutem zostaje 0% (0–0), widoczne poniżej 5 m/s | 66–69 | sama liczba |
| 5. Do 15 s po skanerze, punkt 1, ruch | 0 uderzeń (0–0) | 0 (0–0) | 100 | **Spełniona** |
| 5. Przyspieszenie, ruch, przechodzi | rzutem zostaje 0% (0–0) | 0% (0–0) | 67–74 | sama liczba |

Uwagi do pomiaru:
- **Skaner, gdy Seki przechodzi:** Seki idzie w skanerze zwykłym tempem, a auto jedzie wolniej, więc zdąży zejść. Po #2016 z rzutów bez skanera 13% (6–16) mija ją bez styku, a reszta utraconych to styk bez szkody (unik z §5.1, bok albo poniżej 5 m/s), ani razu potknięcie. Gdy staje na pasie, prędkość własna auta wystarcza do rzutu zawsze.
- **Pościg:** Tessen przez cały czas zna jej miejsce, zdrowie jest uzupełniane, poziom poszukiwania to po 1/3 czasu 1, 2 i 3. Radiowóz jadący od 5 m/s był do 30 m od niej przez 45, 47 i 16 s z 600 (mediany trzech sposobów biegu). W śladzie przebiegu radiowozy jadą tam, gdzie była, stają kilkadziesiąt metrów od niej i wysadzają załogę.
- **Prędkość aut:** ruch na tych ulicach jedzie zwykle 39–44 km/h, a 45 i więcej tylko przy nadrabianiu rozkładu, dlatego punkt 2 mierzono tam, gdzie to robi. Radiowozy jechały 45–63 km/h (mediana 52). Ich 100 prób pochodzi z ok. 28 przejazdów tymi samymi trasami, więc ziarna mało się różnią.
- **Droga zatrzymania w punkcie 1** to droga, na jaką planuje kierowca: ruch z reakcją 1 s i 6 m/s², radiowóz z 4 m/s² i miejscem, które zostawia przed człowiekiem.
- **Uderzenie jest słabsze niż w §5.3** (z 2 m przy 50 km/h 41 zamiast 45 km/h), bo kierowca hamuje już, gdy Seki jest 0,35 m obok jego toru.

**Bramka 5 rozstrzygnięta (22.12).** Użytkownik: „Tak, zgadzam się, niech skaner pozwala jej częściej zejść”. Próg 90% dotyczy tylko stania na pasie (zmierzone 100%, 16 HP wobec 17), a przechodzenie podaje się jako liczbę (66%). Bramki 1, 2 i 5 są spełnione, więc etapy od 6 mogą iść w kolejności niżej. Radiowozy powtórzone po etapie 4a (25.12): stoi na pasie, 100% rzutów, HP 16 wobec 21, bramka spełniona.
**Etap 1 zrobiony (23.12).** Styk z §2 dla aut z fizyką: `sim/src/world/vehicle/push-player.ts`. Wysiadanie z §3.3 (lewa, prawa, przód, tył, za sąsiednim autem do 4 m) i wsiadanie z miejsca z wolną drogą: `beside-car.ts`. `pushOut` ruchu sprawdza dla niej wysokość i ścianę. W klinie węższym niż jej ciało (auto i ściana albo dwa auta) wychodzi wzdłuż boku, dopóki jej środek jest poza autem; z zewnątrz w taki luz nie wchodzi (`wedged`). Wsiadanie w ciasnej zatoce: drzwi kierowcy z klipem, potem prawe od razu za kierownicę, a przy obu zastawionych z miejsca, w którym stoi (z miejsca 453 z 2039 prób na 712 autach z parkingów, zmierzone). Podpowiedź wysiadania dalej nie pyta o miejsce.

**Etap 4a zrobiony (25.12, G-1863).** `sim/src/world/vehicle/car-pace.ts`: `carPace` (jej auto 1, każde inne auto z fizyką `worldTimeScale`), `realVelocity` (prędkość widoczna) i `inWorldTime` (widoczna przeliczona na sekundy kierowców świata). `car.vel` zostaje prędkością własną auta. Przy skali 1 krok jest ten sam co do bitu.

| Co | Przed 4a | Po 4a | Powód |
|---|---|---|---|
| `driveCar`: napęd, opony, tarcie, opór, zawieszenie, dmuchawy, postój i zaśnięcie, obrót na koła | czas gracza | czas auta | to samo auto liczone krótszym krokiem |
| Drzwi auta i drzwi załogi | czas gracza | czas auta | klipy załogi już szły czasem świata |
| Odcinek koła przy najeżdżaniu na leżącego | czas gracza | czas auta | prędkość × krok ma dać drogę koła |
| Kierowca: utknięcie, objazd, etapy wezwania, wysiadanie i wsiadanie załogi | czas świata | bez zmian | teraz zgodne z ruchem auta |
| Kierowca: droga hamowania, wolna prędkość za autem (`v²/2a`) | prędkość własna | bez zmian | droga hamowania nie zależy od tempa zegara |
| Kierowca: gdzie za 0,5–4 s będzie Seki albo jej auto | prędkość w czasie gracza | w czasie świata | inaczej przy skanerze zauważa ją za późno |
| Podjazd do PIT: auto z przeciwka w 4 s | prędkość własna, 4 s gracza | widoczna, 4 s świata | podjazd trwa dłużej |
| Podjazd do PIT: prędkość, do której dąży | prędkość jej auta | bez zmian | jak ruch za nią: przy zwolnieniu zostaje w tyle, a po nim jedzie równo z nią i nie wjeżdża jej w tył |
| Skręt PIT 0,6 s | kroki (obejście z G-1828) | czas świata, strona skrętu z jego początku | radiowóz obraca się tak samo |
| `velocity` encji i `ownSpeed` dla renderera | prędkość własna | widoczna i własna obok | światła stopu nie biorą zwolnienia świata za hamowanie |
| Plan drogi co 1 s, blokada ulicy, punkt przed nią | czas gracza | bez zmian | liczone co sekundę od nowa; tempo pościgu to ADR-0116 6i |
| Syrena co 2,4 s, lokalizator zabranego radiowozu | czas gracza | bez zmian | dźwięk nagrany ma swoją długość; lokalizator to limit gry, nie ruch auta |
| Rzut potrąconego pieszego i wyrzucony kierowca | czas gracza | bez zmian | to nie auta; rzut dostaje zegar uderzającego w etapie 5 |

Skręt PIT, zmierzone (Grafa, 12 m/s, zderzak 0,3 m za jej tylną osią, przy niej i 0,3 m przed nią): obrót radiowozu 27,2–27,5° bez zwolnienia, 27,8° przy skanerze i przy przyspieszeniu, w 36, 60 i 120 krokach. W zwolnieniu jej auto, dalej w swoim czasie, odjeżdża przed stykiem, więc skręt jej nie obraca.

Odstępstwo: strona skrętu PIT jest wybierana raz, na początku. Czytana co krok przy 0,3 wracała (18° zamiast 27°).

**Etap 4b zrobiony (25.12).** Zderzenie jej auta liczy się z prędkości widocznych, więc przy skanerze i przyspieszeniu obrażenia, odbicie i liczba uderzeń są te same co bez zwolnienia. Przy skali 1 wynik jest ten sam co do bitu.

| Co | Przed 4b | Po 4b | Powód |
|---|---|---|---|
| Jej auto z radiowozem albo porzuconym autem (`car-pair.ts`) | prędkości własne: 15 za 15 m/s to 0 zamiast 6, czołowo 30 zamiast 24 | impuls, tarcie i obrót w prędkościach widocznych, zmiana oddana każdemu w jego czasie | tak wygląda zderzenie dla gracza |
| Dwa auta świata, `speed` i `energy` | prędkości własne | bez zmian | oba w czasie świata: ta sama stłuczka oglądana wolniej; skaner Seki nie zmienia szkód w zderzeniu, w którym nie bierze udziału |
| Auto, które jej auto uderzyło w zwolnieniu, z następnym autem, ścianą, zaparkowanym autem, ruchem, pieszym i leżącym pod kołami (`rammed.ts`) | prędkości własne | widoczne, do końca zwolnienia | to dalszy ciąg jej zderzenia; z własnych uderzone z 25 m/s przy 0,3 wpadałoby w ścianę albo w pieszego z 51 m/s zamiast 15 |
| Jej auto z ruchem (`collideTraffic`), `own` i `rammedPolice` | prędkość ruchu w czasie świata, jej w jej czasie | ruch razy tempo świata | jeden układ: zbliżanie, czyn i staranowanie z tej samej prędkości |
| Radiowóz z ruchem | oba w czasie świata | bez zmian | jeden układ |
| Jej auto z pieszym (`contactOf`) | pieszy w czasie świata | pieszy razy tempo świata | próg 4 m/s przy 0,3 wypadał o 2,1 m/s za wysoko, gdy pieszy szedł 3 m/s od auta |
| `strike.ts`, `run-over.ts` | prędkość uderzającego auta | bez zmian, poza autem z wiersza o `rammed.ts`: rzut, cios koła i próg toczenia (0,3 m/s) z widocznej, pęd oddany pieszemu odjęty w czasie auta | leżący stoi; czas rzutu pieszego to etap 5 |
| `parked-crash.ts` | prędkość uderzającego auta | bez zmian, poza autem z wiersza wyżej | zaparkowane stoi |
| `police-ram.ts`, `crash-deeds.ts` | czytają `own` i `speed` styku | bez zmian | układ poprawia `collideTraffic` |
| Podjazd do PIT: pieszy na pasie obok | prędkość w czasie świata | widoczna | reszta tego rachunku jest widoczna |
| Ruch za jej autem (`traffic-player-cars.ts`) | prędkość własna | bez zmian, z testem | liczy z niej tylko drogę hamowania, a ta nie zależy od tempa zegara; nie przewiduje, gdzie jej auto będzie. Zmierzone: gdy hamuje przed autem ruchu (5–12 m/s, odstęp 10–16 m, trzy tempa), najmniejszy odstęp to 2,00 m w obu wariantach |

**Reguła na koniec zwolnienia (`CarMarks.rammed`), odstępstwo od pomysłu z ryzyka.** Auto świata uderzone jej autem jedzie po zwolnieniu dalej z prędkością, z jaką było widać. Bez tego skakało do prędkości własnej: uderzone z 25 m/s z 15,2 na 25,4 m/s po 0,2 s skanera i z 15,4 na 51,3 po przyspieszeniu. Samo ograniczenie oddanej zmiany do tej ze skali 1 odpadło: auta nie rozchodziłyby się w prędkościach widocznych (obliczone dla równych mas, 25 m/s przy 0,3: jej auto 8,1 m/s, radiowóz 5,1) i pęd by się nie zgadzał. Auto, którego nie dotknęła, przyspiesza po zwolnieniu jak cała ulica.

Zmierzone na płaskiej podłodze, stojący radiowóz, 0,3 s po uderzeniu koniec zwolnienia (m/s, widoczne):

| Jej prędkość i miejsce | Zaraz po stłuczce bez zwolnienia | Skaner: przed końcem / po | Przyspieszenie: przed końcem / po |
|---|---|---|---|
| 5, tył albo czoło | 3,1 | 2,8 / 2,7 | 3,0 / 3,0 |
| 15, tył albo czoło | 9,3 | 8,9 / 8,8 | 9,2 / 9,1 |
| 25, tył albo czoło | 15,4 | 15,0 / 14,9 | 15,3 / 15,3 |
| 5, bok | 2,9 | 2,0 / 1,8 | 2,8 / 2,7 |
| 15, bok | 9,1 | 8,1 / 7,9 | 9,0 / 8,8 |
| 25, bok | 15,3 | 14,1 / 13,9 | 15,1 / 14,9 |

- Granica 110% prędkości zaraz po tej samej stłuczce bez zwolnienia jest spełniona wszędzie, także po 1 i 2 s zwolnienia i dla radiowozu z kierowcą jadącego 5 m/s (najwięcej 100%).
- To miara najłagodniejsza. W tej samej chwili po stłuczce radiowóz po zwolnieniu jest szybszy niż bez niego, bo wolniej tracił prędkość widoczną, a różnica rośnie z długością zwolnienia (tabela niżej). Zrównanie oznaczałoby nagłe hamowanie na oczach gracza w chwili końca zwolnienia, więc zostaje. Skoku nie ma: po końcu zwolnienia prędkość nie rośnie ponad widoczną sprzed końca, poza autem prawie stojącym (bok, 3 s skanera: z 1,2 do 2,3 m/s).
- Z tego samego powodu rośnie cała droga uderzonego radiowozu, aż stanie.

| Zderzenie i zwolnienie | Prędkość po końcu zwolnienia (m/s) | Bez zwolnienia po tym samym czasie auta | Bez zwolnienia po tym samym czasie gracza | Cała droga: ze zwolnieniem / bez |
|---|---|---|---|---|
| tył 15 m/s, 1 s skanera | 7,5 | 6,7 | 4,8 | 15,3 / 10,6 m |
| tył 15 m/s, 3 s skanera | 3,9 | 1,4 (277%) | 0,4 | 22,1 / 10,6 m |
| tył 15 m/s, 3 s przyspieszenia | 7,4 | 5,3 | 0,4 | 31,7 / 10,6 m |
| tył 25 m/s, 3 s skanera | 9,0 | 6,6 | 1,3 | 46,1 / 26,2 m |
| tył 25 m/s, 3 s przyspieszenia | 12,8 | 10,9 | 1,3 | 59,9 / 26,2 m |
| bok 15 m/s, 3 s przyspieszenia | 5,2 | 2,1 | 0 | 23,4 / 4,1 m |
| bok 25 m/s, 1 s skanera | 10,2 | 7,5 (136%) | 2,4 (418%) | 18,1 / 10,4 m |
| bok 25 m/s, 3 s przyspieszenia | 10,6 | 3,7 (289%) | 0 | 44,4 / 10,4 m |

- Znacznik zostaje do końca zwolnienia także po lekkim dotknięciu, więc radiowóz z kierowcą po 2 s skanera schodzi po nim z 6,5 do 4,0 m/s, a nietknięty jedzie dalej 6,6. Na obrazie prędkość jest wtedy ciągła.
- Pieszy tuż przed uderzonym radiowozem (10 i 25 m/s): styk 6,2 i 15,4 m/s, 83 i 66 HP, tak samo jak bez zwolnienia (83 i 67 HP). Z prędkości własnej przy 0,3 było 20,6 i 51,5 m/s, oba razy śmierć.
- Droga w 0,5 s po końcu (0,2 s zwolnienia, 25 m/s z tyłu): 7,1 i 7,3 m, bez zwolnienia 6,9 m.
- Zapis w zwolnieniu trzyma ruch już przeliczony, z obrotami kół, więc schemat się nie zmienia. Uderzone auto wczytane w trwającym przyspieszeniu jedzie do jego końca wolniej, niż było widać.

Do etapu 5 zostaje lot pieszego (potrącony leci w czasie gracza, nie świata, `stepStruckBodies`) i G-2102: auto rzucone zderzeniem w zwolnieniu mocniej rani leżącego.

### Etapy, które zostały
Pliki i testy są w tabeli „Etapy (każdy osobny PR)” wyżej. Tu kolejność, rozmiar i zależności.

| Kolejno | Etap | Rozmiar | Zależy od | Uwagi do plików |
|---|---|---|---|---|
| 1 | 0 dokończenie sondy (zrobione 22.12) | S | nic | `sim/test/audit/player-strike.audit.ts` |
| 2 | 1 wypychanie z aut (zrobione 23.12) | M | nic | #2052, razem z G-1085, G-1086 i G-1088 |
| 3 | 2 kontrakty (zrobione 25.12, #2079) | S | nic | `core/src/events/domain-events.ts` |
| 4 | 3 przeniesienia (zrobione 25.12, #2079) | M | nic | dodatkowo `world/vehicle/car-boarding.ts` i `car-seat.ts` z `vehicle-system.ts` (funkcja `run` ma 64 ze 120 linii, było 110) |
| 5 | 4a zwolniony czas i 4b zderzenia (zrobione 25.12, #2081 i #2085) | M, M | 4b po 4a | 4a przed tempem pościgu (ADR-0116, etap 6i) |
| 6 | 5 `Striker` i lot pieszego | M | nic | z G-2102 |
| 7 | 6 `strikePlayer` | M | 5 | jak w tabeli |
| 8 | 7 czynności i komendy (dwa PR-y) | M, M | 6 | jak w tabeli |
| 8 | 8 wrogowie czekają | S | 6 | jak w tabeli |
| 9 | 10 ruch uliczny | L | 6 | `traffic-strike.ts` |
| 10 | 11 wysiadanie i ostrzeżenie | M | 10 | stan `carWarning` wpisany do tabeli K3 z H1 |
| 11 | 9 radiowozy | M | 6 | jeden PR zamiast dwóch; pościg razem z resztą G-1803 (ADR-0116 6o) |
| 12 | 12 ragdoll i kamera (dwa PR-y) | M, M | 6 oraz P2 i K3 z H1 | na 31.12 P2 nie ma w main (`CameraRig` bez `clear()`), śladu K3 nie znaleziono; oko w locie z metodą czyszczącą i testem K4, bez nowych pól `CameraRig` (baza 40, #2013) |
| 12 | 13 zapis, dźwięk, HUD (dwa PR-y) | M, M | 6 oraz P2 i K3 z H1 | jak w tabeli |
| 13 | 14 włączenie | S | 5–13 | jak w tabeli |
| 14 | 15 strojenie | S | 14 | jak w tabeli |

### Wartości
Wszystkie liczby stoją przy regułach §1–§10 razem ze źródłem („obliczone”, „przyjęte”, plik i linia). Najważniejsze i nowe:

| Co | Wartość | Źródło |
|---|---|---|
| Obrażenia od | 5 m/s (18 km/h) | przyjęte 22.12, potwierdzone bramką 2 (ruch 92%, radiowóz 95%) |
| Rzut od | 30 km/h | jak wyżej, bramka 5 |
| Limit jednego potrącenia | 80% maksymalnego zdrowia | odpowiedź użytkownika 1 („jedno auto nie zabija zdrowej”), sama liczba przyjęta |
| Karencja | 2 s | przyjęte, bez pomiaru |
| Uderzenia w 10 min zygzaku przez jezdnię | cel: mediana do 3 (dziś 6, najczęściej po ok. 16 HP, czyli razem ponad 90 HP) | dziś: pomiar; cel: przyjęte 22.12 w przeglądzie |
| Gdy cel nie wychodzi | karencja z 2 do 4 s | przyjęte 22.12 w przeglądzie |
### Test przyjęcia
Test każdego etapu jest w tabeli etapów i ma padać bez zmiany. Do tego **etap 15:** sonda z włączoną funkcją i cele z „Bramki etapu 0”, plus cel 3 uderzeń z tabeli wyżej.
### Przypadki brzegowe
Rozstrzygnięte w regułach: wczytanie i zapis (§11), pauza i menu w locie (§9.2), śmierć i Drugie Serce (§6.4–6.5), wysiadanie pod auto (§3), skaner (§1.4). Do sprawdzenia przy budowie:
- **Dotyk:** wstanie na ruch gałki i czas na unik po ostrzeżeniu, na prawdziwym telefonie.
- **Pad:** drganie przy potknięciu i rzucie, jeden raz na zdarzenie.
- **Słaby telefon:** ragdoll Seki zawsze żyje, więc przy pełnym budżecie zamarza ktoś z tłumu.
### Zapis i złoty hash
Schemat bez zmian. Oba hashe (`determinism`, `determinism-cars`) bez zmian: w pierwszym nie ma aut, w drugim Seki siedzi za kierownicą i nie używa skanera. Gdy któryś się ruszy, autor najpierw szuka błędu („Determinizm i złoty hash”).
### Czego nie wiadomo
- Czy 3,5–4,5 s bez kontroli przy 50 km/h nie jest za długo. Ocenia użytkownik po etapie 14.
- Jak wygląda Seki pod ragdollem (strój, włosy, broń). Rozstrzygają zrzuty etapu 12.
- Czy bryła radiowozu, dla której nie ma miejsca, czeka jak dziś na wezwaniu, czy bierze najbliższy wolny punkt trasy z §7.1. Rozstrzyga etap 9.
