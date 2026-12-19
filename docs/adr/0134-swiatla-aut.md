# ADR-0134: Światła aut: reflektory z czujnikiem zmierzchu, stop, cofanie i kierunkowskazy

Status: Przyjęty do etapów (19.12; polecenie użytkownika: „W G-250 od razu możemy dodać światło z reflektorów samochodom prawda?? Oraz światła hamowania. Reflektory podejrzysz z repo PodRcr - niech włączają się z czujnikiem zmierzchu jak tam. Tylne światła z hamowaniem i cofaniem trzeba dorobić”; wybór „ADR + etapy, dorzuć jeszcze kierunkowskazy”). Dotyczy ADR-0047 (sloty świateł punktowych `ToonPointLights`, aureole lamp), ADR-0050 (ruch uliczny), ADR-0058 (modele aut z rolami `headlight` i `taillight`), ADR-0116 (radiowóz Tessenu), ADR-0133 (ruch według prawa drogowego), ADR-0017 (pora dnia, `daylight`). Warunek wstępny: G-250 (rola `headlight` w Koźle GT i starym sedanie). Stan kodu: `origin/main` 9db7e5a2.

## Wzorzec
- **Reflektory PodRcr** (`podrcr/src/render/fx/Headlights.ts`): czujnik z histerezą (włącza przy 0,4 ciemności, gasi przy 0,25), rozruch z krótkim mrugnięciem 0,32 s, gaśnięcie 0,25 s; dla każdego pojazdu tani snop (stożek addytywny z gaśnięciem wzdłuż osi) i plama światła na nawierzchni (dekal), poświata szkła; prawdziwe światło tylko jedno, przed graczem. Bierzemy cały układ; zamiast głębokości jaskini wejściem jest `daylight` (ADR-0017) i zadaszenie (tunel, metro, podcień).
- **Sloty świateł z priorytetem** (ADR-0047, `npr/light-focus.ts`, `ToonPointLights`): auta zgłaszają światła jak lampy scen, slot dostaje najważniejsze w fokusie, wchodzenie i wychodzenie przez przenikanie.
- **Odczyt stanu z ruchu** (dead reckoning odwrotny, jak liczenie prędkości z kolejnych klatek): stop i cofanie z dwóch ostatnich transformacji auta w `VehicleViews.move`, bez nowego pola w kontrakcie.
- **Kierunkowskaz z zamiaru trasy** (SUMO: sygnały `BLINKER_LEFT`/`RIGHT` z następnej krawędzi trasy, `MSVehicle::setBlinkerInformation`).

## Kontekst
- Prawo: art. 51 ust. 1 PoRD każe jechać na światłach mijania przez całą dobę (w dzień zamiast nich mogą być światła do jazdy dziennej, art. 51 ust. 2); art. 22 ust. 5 każe sygnalizować zamiar skrętu „zawczasu i wyraźnie” i przestać po manewrze. Wyciąg: `docs/prawo-drogowe.md`.
- Dziś auta mają role `headlight` i `taillight` jako świecące materiały, bez światła na otoczeniu, bez stopu, cofania i kierunkowskazów; Kozioł GT i stary sedan nie mają przodu (G-250).
- Renderer dostaje auta jako transformacje (`vehicle-views.ts`, `spawn`, `move`); sim zna trasę auta i następny łuk na skrzyżowaniu (ADR-0055), więc kierunek skrętu istnieje tylko w sim.
- W ruchu nie ma zmiany pasa w jeździe (ADR-0133), więc kierunkowskaz pracuje przy skręcie na skrzyżowaniu, ruszaniu z miejsca postojowego i zjeździe przed radiowozem.

## Decyzja
1. **Czujnik zmierzchu** (engine, etap 1). Poziom ciemności auta = max(1 − `daylight`, zadaszenie nad autem). Mijania włączają się przy 0,4, gasną przy 0,25; każde auto ma przesunięcie progu ±0,05 z id (deterministycznie), żeby ulica nie zapalała się naraz. Rozruch i gaśnięcie z czasami PodRcr. W dzień świecą same lampy (jazda dzienna, art. 51 ust. 2), bez snopa i plamy.
2. **Reflektory** (engine, etap 1). Każde auto: snop i plama z PodRcr, przeskalowane do szerokości auta (snop ok. 18 m, plama 6 × 5 m od zderzaka); prawdziwe światła punktowe tylko przez sloty ADR-0047, z priorytetem auta najbliższego kamerze i auta graczki. Daleki LOD bez snopa, z samą poświatą lamp. Snop i plama są sztywno przyczepione do auta, bez odczytu terenu i pomostów (decyzja użytkownika 19.12): pięć rund dopasowania do drogi (PR #1894) dawało za każdym razem nowy przypadek brzegowy (koniec mostu, grzbiet, łuk, rampa obok ulicy, cofanie). Podział (decyzja użytkownika 19.12, runda 7): **plama z kół, snop z nadwozia**. Plama leży 0,04 m nad płaszczyzną kół w układzie nadwozia: skok resoru każdego koła (`Transform.wheels[].lift`) podnosi to koło w nadwoziu, różnica przód/tył przez rozstaw osi daje pochylenie płaszczyzny, prawo/lewo przez rozstaw kół jej przechył (osie z `vehicleSpec`). Nurkowanie nadwozia na resorach przy hamowaniu, przysiad przy przyspieszaniu i przechył w zakręcie nie ruszają więc plamy względem jezdni (sedan z fizyką na płaskiej drodze: plama 0,03–0,045 m nad jezdnią, wcześniej do 0,26 m pod nią). Snop zostaje w układzie nadwozia (pozycja, yaw, pochylenie i przechył jak rysowane nadwozie) i nurkuje z nim jak w prawdziwym aucie, a jego spód jest przycinany do płaszczyzny kół (0,02 m nad nią) i gaśnie ku niej w shaderze; to samo przycięcie, które wcześniej szło po podłodze nadwozia, bez nowego mechanizmu i bez limitu do dokumentowania. Punkt światła stoi 1,1 m nad płaszczyzną kół w układzie auta. Auta ruchu bez `wheels` mają płaszczyznę kół na podłodze nadwozia, czyli zachowują się jak przedtem. Plama jest krótka i gaśnie ku dalekiemu brzegowi. Znane ograniczenie do etapu pochylenia aut ruchu (osobna praca, decyzja użytkownika 19.12): błąd rośnie z odległością od auta, bez skoków. Auta ruchu ulicznego nie mają w transformacji pochylenia (rysowane poziomo, poza rampą Alchemii; nadwozie ma ten sam błąd), więc na stałym spadku daleki brzeg plamy (8 m od środka auta) odstaje od jezdni o spadek razy 8 m, a na podjeździe i na garbie chowa się pod jezdnię o tyle samo (8%: ok. 0,60 m), koniec snopa więcej.
3. **Stop i cofanie** (engine i wypiek, etap 2). Stop świeci, gdy prędkość wzdłuż osi auta maleje szybciej niż 1 m/s² albo auto stoi z prędkością poniżej 0,3 m/s po hamowaniu (auto w korku trzyma stop); gaśnie przy przyspieszaniu. Cofanie, gdy prędkość wzdłuż osi jest ujemna. Nocą tylne pozycyjne świecą słabo, stop mocniej (dwa poziomy jednej roli). Nowa rola `reverse` w modelach (biała lampa z tyłu), ponowny wypiek `tools/city_vehicles.py` i `city_vehicle_cyber.py`.
4. **Kierunkowskazy** (core, sim, engine, etap 3). Nowe pole kontraktu `signal: -1 | 0 | 1` (lewy, brak, prawy) w stanie auta ruchu, liczone w sim z następnego łuku trasy: włącza się 30 m albo 3 s przed skrzyżowaniem, gaśnie po wyjściu z łuku (art. 22 ust. 5); też ruszanie z postoju (art. 17) i zjazd przed radiowozem. Renderer mruga 1,5 Hz (zakres homologacji 60–120 błysków/min) rolą `indicator` z przodu i z tyłu. Zmiana kontraktu w `packages/core/src/events` albo w opisie auta należy do Architekta; złoty hash bez zmian, bo pole nie wpływa na ruch.
5. **Auto graczki** (etap 4). Te same zasady dla auta, którym jedzie graczka: stop i cofanie z wejścia `brake` i biegu, kierunkowskazy ręcznie (klawisze w `engine/src/input`, i18n opisu) z automatycznym gaszeniem po skręcie.

## Etapy
| Etap | Zakres | Pakiety | Dowód |
|---|---|---|---|
| 1 | czujnik zmierzchu, reflektory (snop, plama, sloty) | engine/renderer, npr | test czujnika (histereza, rozrzut z id), migawka NPR nocą, pomiar klatki |
| 2 | stop, pozycyjne tylne, cofanie, rola `reverse` | engine/renderer, tools | test odczytu z transformacji, migawka NPR |
| 3 | kierunkowskazy z trasy | core (kontrakt), sim, engine | test sim (sygnał przed skrętem, gaśnie po), determinizm bez zmiany hasha |
| 4 | auto graczki | engine/input, engine/renderer, i18n | test wejścia, e2e jednego spec |

## Konsekwencje
- Więcej rysowania nocą: snop i plama na auto. Etap 1 mierzy klatkę na scenie z największą liczbą aut i ogranicza snopy do najbliższych, jeśli koszt przekroczy budżet NPR.
- Etapy 1 i 2 nie ruszają sim ani zapisu. Etap 3 dodaje pole widoku, nie zapisuje go (liczone z trasy).
- Weryfikacja: change-verifier dla każdego etapu (renderer, sim w etapie 3).

## Nie sprawdzono
Koszt snopów na telefonie i zachowanie czujnika w podcieniach i metrze; mierzy etap 1.
