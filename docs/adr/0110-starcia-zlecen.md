# ADR-0110: Starcia zleceń: ekipy poza wzrokiem, droga cicha i front głośny

Status: Przyjęty (29.11, decyzje użytkownika z 29.11 wieczorem). Etapy 1, 2a, 2b, 2c i 3a w main; reszta w „Dane do budowy (22.12)”. Uzupełnia ADR-0024 (zlecenia doków), ADR-0034 (wariacje zleceń) i ADR-0093 (rajdy na P3). Dotyczy G-1014.

## Kontekst

Zgłoszenie użytkownika z 29.11: postacie zleceń Hany powstają na miejscu i od razu otwierają konflikt („eskorta pod nosem”), a pościg po wzięciu walizki psuje immersję. Miejsce ma pozwalać przejść zlecenie cicho i głośno, we wszystkich zleceniach.

Audyt łowcy (sondy w symulacji, G-1014):
- Ekipa powstaje przy przyjęciu, gdy fragment mapy z miejscem jest załadowany (gracz w 30 m od jego granic), inaczej przy pierwszym załadowaniu. Żadna reguła nie sprawdza widoczności ani odległości od gracza; zasłonięcie wynika z tego, gdzie leżą punkty.
- Od zleceniodawcy żadnej ekipy nie widać. Fala rajdu `raid_east` pojawia się 10,5 m od Hany (piętro wyżej), po 6,5 albo 9,5 s, i jest przy Oyajim po ok. 17 s, a gracz ma do niego 32 m i trzy piętra.
- Drogi ciche (36 kierunków, stożki widzenia): biuro Tessena 0 z 2, most na Kanale 0 z 9 na stojąco, skrytka Hebi ze skrzynią w stożkach strażników (alarm po 1,5 s przy skrzyni).
- Zlecenie ze skrzynią: samo wzięcie nie wywołuje pościgu; w zleceniach z wariacją zasadzka (`ambush`, zwrot `setup`) w 42% przebiegów, od razu zaalarmowana, jeden punkt 9,4 m od Hany na drodze powrotu.

## Wzorce

- **Spawn poza polem widzenia gracza i z minimalną odległością**: AI Director z Left 4 Dead (Valve, M. Booth, „The AI Systems of Left 4 Dead”, 2009) stawia przeciwników tylko tam, gdzie gracz ich nie widzi, w strefie odległości od niego. Różnica: nasze ekipy mają stałe punkty z treści (wierność miejscu, ADR-0042), więc reguła jest testem treści i warunkiem momentu pojawienia się, a nie wyborem punktu w biegu.
- **Starcie z wieloma podejściami**: immersive sim (Deus Ex, Dishonored; „Level design for stealth and combat”, zasada co najmniej dwóch dróg do celu): każde miejsce ma drogę cichą (poza stożkami widzenia, z osłonami albo bocznym wejściem) i front, którym da się wejść głośno.
- **Zapowiedź zagrożenia** (telegraphing): zasadzka jest znana graczowi przed starciem (hak zlecenia, wiadomość), a nie spada na niego bez ostrzeżenia.

## Decyzja

1. **Spawn poza wzrokiem i z dystansem.** Każda postać ekipy powstaje w punkcie, którego gracz nie widzi w chwili pojawienia się (`clearSight` od oczu gracza), i dalej niż 25 m w poziomie od zleceniodawcy albo za co najmniej jednym piętrem. Test w CI sprawdza każdy punkt każdego miejsca względem stanowiska zleceniodawcy; w grze ekipa, której punkt gracz widzi, czeka, aż przestanie go widzieć.
2. **Rajd rusza po dojściu gracza (decyzja użytkownika).** Fala obrony Oyajiego pojawia się, gdy gracz dojdzie w pobliże chronionego (albo po limicie czasu, gdy zwleka), z co najmniej 15 s na zajęcie pozycji przed pierwszym kontaktem; punkty pojawienia się poza wzrokiem (pkt 1).
3. **Zasadzka do ominięcia (decyzja użytkownika).** Zasadzka po wykonaniu zlecenia (`ambush`, zwrot `setup`) nie jest zaalarmowana: stoi albo patroluje na drodze powrotu, z dala od zleceniodawcy (pkt 1), i da się ją ominąć cicho albo rozbić głośno. Hak zlecenia ją zapowiada. Zwrot `setup` zostaje niespodzianką co do tego, kto czeka, nie co do tego, że ktoś czeka.
4. **Droga cicha i front głośny.** Każde miejsce zlecenia z ekipą ma drogę od wejścia do celu poza stożkami widzenia wszystkich strażników w kucki (cel, np. skrzynia, też poza stożkiem albo w nim tylko w oknie, które da się wyczekać) oraz front z osłoną i widokiem na ekipę z co najmniej 15 m. Test w CI mierzy podejścia per miejsce (wzorem sondy audytu: kierunki, stożki, osłony), a treść poprawiamy miejsce po miejscu: skrytka Hebi, biuro Tessena, most na Kanale.
5. **Kolejność (decyzja użytkownika: ADR, testy, poprawki).** Etap 1: testy reguł 1 i 4 z bazą znanych naruszeń (tylko spada). Etap 2: zlecenia Hany (zasadzka, rajd, skrytka Hebi). Etap 3: pozostałe miejsca. Każda poprawka osobnym PR-em, zmiany symulacji osobno.

### Reguły sprawdzania według rodzaju zlecenia (22.12)

Pomiary z pkt 1 i 4 zależą od tego, jak zlecenie działa (decyzja użytkownika 22.12, zgoda na rekomendacje przeglądu):
- **`infiltrate` (`tessen_office`):** bez wymogu frontu głośnego, bo wykrycie kończy zlecenie (`runInfiltration` w `contract-system.ts`). Droga cicha obowiązuje.
- **Postacie `onAlarm` (`quay_terminal`):** przychodzą dopiero po alarmie, więc widoczność liczy się od terminala, a nie od zleceniodawcy. Pojawienie czeka, dopóki graczka widzi punkt (jak `seesSpawns` w `crew-arrival.ts`).
- **Droga cicha w każdym układzie** (G-1851): także przy blokadzie i celu paranoid jest okno do wyczekania; strażnik zostaje czujniejszy.
- **15 s w rajdzie** (pkt 2) obowiązuje też po limicie 45 s (G-1038).

## Skutki

- Rozgrywka zleceń Hany się zmienia: rajd daje czas na przygotowanie, zasadzka przestaje gonić od progu. Złoty hash podłogi testowej (mały świat bez zleceń) raczej bez zmian; testy rajdów i zasadzek w `packages/sim/test` do przepisania na nowe warunki.
- Nowe testy treści zleceń kosztują czas CI: pomiar podejść liczony raz na miejsce, w projekcie `shared`.

## Stan etapów (20.12)

Pomiar na `origin/main` 71f37600 (skan `contract-*`, `tools/glitch-scan/test/contract-world.ts`).
- **Etap 1 zrobiony** (#1166): skan `contract-spawn-in-sight`, `contract-no-quiet-way`, `contract-no-loud-front` z bazą znanych naruszeń.
- **Etap 2a zrobiony** (#1171): zasadzka niezaalarmowana na drodze powrotu, punkty `hebi_stash` poza wzrokiem Hany.
- **Etap 2b zrobiony** (#1186, #1236): rajd na Oyajiego po dojściu gracza w strefę 15 m albo po 45 s, poza jego wzrokiem. Otwarte: G-1038 (15 s także po limicie, rozstrzygnięte 22.12, do zrobienia).
- **Etap 2c (skrytka Hebi i czujki zleceń Hany) zrobiony 20.12** (#1967): przed zmianą `hebi_stash` bez drogi cichej (0 z 26 komórek celu poza stożkami: cała załoga patrzyła na zachód, na skrzynię) i trzy czujki (`lockdown`) we wzroku Hany. Po zmianie każdy strażnik skrytki ma własny punkt patrzenia w głąb schronu (`TARG_CONTRACT_SITE_LOOKS`): 26 z 26 komórek celu poza stożkami, droga włazem wzdłuż ściany północnej i od bramy wzdłuż zachodniej; czujki przeniesione poza wzrok Hany (T2 na południowy zachód od włazu, P-1 i Lubartowska przy fali rajdu). Zostaje `contract-no-loud-front` `hebi_stash`: pokój ma 14,6 m, więc na jego piętrze nie ma komórki 15 m od ekipy; frontem są schody włazu i bramy, których pomiar (jedno piętro) nie liczy. Decyzja 20.12 (tryb nocny, docs/decyzje.md): frontem głośnym skrytki są biegi schodów do schronu; pomiar frontu w skanie dostaje komórki biegów schodów (zadanie w backlogu), do tego czasu `hebi_stash` zostaje w bazie `contract-no-loud-front`. Droga cicha przy blokadzie (G-1848, `alchemia-stash-lockdown.test.ts`): okno omiatania w 16 z 20 seedów, start z T2 w oknie 0,6 s co 8 s, czekanie do 7,4 s; przy cesze paranoid celu (omiatanie co 3 s) okna nie ma (G-1851). Oba punkty rozstrzygnięte 22.12 (sekcja „Reguły sprawdzania”).
- **Etap 3a (miejsca Kaito) zrobiony 20.12** (#1977): przed zmianą `koi_back` miał 6 punktów 19,4–24,6 m od Kaito przy ladzie (dwóch z załogi, ochroniarz, czujka blokady, zasadzka pod ścianą baru) i nie miał frontu, `south_gate` nie miał frontu (załoga tuż przy wraku, żadnej osłony 15–30 m od niej). Po zmianie załoga podwórza stoi 6 m dalej na południe (29,7–37,8 m od Kaito), twarzami ku wyjściom na południe; czujka przy pojemniku na szkło (36,2 m), pierwsza zasadzka u wylotu przerwy na deptak (31,8 m); front za skuterem 16 m od załogi, droga cicha przerwą z deptaka za plecami załogi. Załoga wraku stoi na skraju placu na zachód od wraku, twarzami na plac; wrak jest osłoną frontu 15,6–16 m od niej, deptak za pastorałem i wrakiem drogą cichą. Skan: `contract-spawn-in-sight` 18 → 12 kluczy, `contract-no-loud-front` 4 → 2 (zostają `hebi_stash`, `tessen_office`). Test `packages/sim/test/contract-kaito-sites.test.ts`, mutacje `docs/mutacje/adr0110-3a.json`. Obowiązuje do uwag użytkownika (przegląd 22.12): załoga `south_gate` 11–15 m od wraku zamiast przy nim (wrak to jedyna osłona placu wyższa od głowy w przysiadzie i niższa od oczu na stojąco, więc front za nim wymaga odstępu 15 m).
- **Etap 3b niezaczęty:** biuro i nabrzeże W-3, dane niżej.

## Dane do budowy (22.12)

### Stan na main
- Skan `contract-*` mierzy każde miejsce z miejsca rozmowy ze zleceniodawcą. W bazie zostało: `contract-no-loud-front` dla `hebi_stash` i `tessen_office`, `contract-no-quiet-way` dla `tessen_office`, `contract-spawn-in-sight` 12 punktów W-3 widocznych od Genzō (2491; 386): 4 biura i 8 nabrzeża.
- **Biuro (sonda 22.12):** cel jest poza stożkami, a drogę zamyka tylko strażnik drzwi, post 1 w (2497,8; 445,4). Bez niego cicha droga istnieje, bez któregokolwiek z pozostałych czterech nadal jej nie ma. Najkrótsza droga ma 16,9 m, z czego 7,0 m leży w jego stożku (od (2496,8; 438) do drzwi na z 443).
- Strażnik drzwi ma już przerwę w służbie: minuty 20–25 każdej półgodziny gry (`contract-hooks.ts`, `rotation_gap`), czyli 5 s na każde 30 s gry na żywo. Skan jej nie widzi, bo strażnicy stoją w nim nieruchomo. W tej przerwie strażnik znika ze świata i wraca bez sprawdzenia, czy graczka patrzy (`offPostFlag` w `targetPresence`), choć hak mówi, że wychodzi zapalić między wieżę a halę.
- **Nabrzeże (sonda 22.12, 64 miejsca do 4 m od terminala):** z 9 punktów widać 6: (2497; 420), (2494; 412,5), czujkę (2488; 426) i trzy punkty zasadzki (po zleceniu). Niewidoczne są (2498,4; 444,5), (2505; 447) i strzelec na dachu.

### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| 3b1 | skan według rodzaju zlecenia: `infiltrate` bez frontu, `onAlarm` mierzone od terminala, przerwa w służbie jako okno, front przez biegi schodów | M | nic | `tools/glitch-scan/test/contract-{world,sites}.ts`, baza skanu |
| 3b2 | biuro: strażnik drzwi naprawdę odchodzi zapalić i wraca, przerwa dłuższa; załoga od południa dochodzi zza wieży | M | 3b1 | `sim/src/content/contract-hooks.ts`, `sim/src/content/tessen-w3/posts.ts`, `sim/src/world/contract-plan.ts`, `sim/src/systems/contract-plan-system.ts` |
| 3b3 | nabrzeże: fala poza wzrokiem przy terminalu, osłona do 4 m, karta | M | 3b1 | `sim/src/content/tessen-w3/{posts,quay}.ts`, `sim/src/world/contract-templates.ts`, `docs/lokacje/w3-nabrzeze.md` |
| 3c | cicha droga przy celu paranoid (G-1851) | S | nic | `sim/src/world/contract-plan.ts:50`, `sim/src/systems/ai/ganger-ai-system.ts:242` |
| 3d | rajd: 15 s także po limicie (G-1038) | S | nic | `sim/src/world/crew-arrival.ts`, `sim/src/content/contract-plans.ts:48` |

### Wartości
| Wartość | Liczba | Źródło |
|---|---|---|
| okno cichej drogi | co najmniej 1,5 × czas przejścia w kucki | przyjęte 22.12, bez pomiaru |
| chód w kucki | 1,75 m/s (3,5 m/s × 0,5) | kod `player-control-system.ts:40` |
| przejście w stożku drzwi biura | 7,0 m, czyli 4,0 s; potrzebne okno 6,0 s, dziś 5 s | sonda 22.12 |
| nowa przerwa strażnika drzwi | minuty 20–27 zamiast 20–25, czyli 7 s co 30 s | propozycja: daje 1,75 × przejście, a rytm z haka zostaje |
| odejście strażnika | plan chodu z zegara, wzór `drinkerSchedule`, do przejścia między wieżą a halą | propozycja: przerwę trzeba widzieć, żeby ją wyczekać |
| start posterunków (2492; 428), (2482; 428,5) i czujki (2492; 432) | (2505; 447), skąd idą na miejsce | sonda: niewidoczne od Genzō; graczka ma stamtąd ponad 40 m, więc zobaczy strażników już w drodze |
| częstość okna | w skrytce nie rzadziej niż co 12 s; w biurze co 30 s | 12 s przyjęte 22.12; 30 s to istniejąca przerwa zapowiedziana hakiem, zob. „Czego nie wiadomo” |
| nowe punkty fali nabrzeża zamiast (2497; 420) i (2494; 412,5) | (2496; 450) i (2510; 400), do sprawdzenia dojście | sonda: niewidoczne z żadnego z 64 miejsc przy terminalu, 23 i 40 m od niego |
| fala czeka, dopóki graczka widzi punkt | najwyżej 6 s, potem rusza z punktu niewidocznego | propozycja: włamanie trwa 40 s, więc fala i tak zdąży |
| osłona przy terminalu | do 4 m (dziś najbliższa 4,9 m, schody wieży), wysokość 0,9–1,2 m | `HACK_RANGE` 4 m; wysokość jak osłony ADR-0089 |
| paranoik | omiata co 3 s, wzrok ×1,25 zostaje; w każdych 12 s stoi 3 s twarzą od przejścia | propozycja bez pomiaru: czujniejszy, a okno istnieje |
| rajd | 15 s od pojawienia do kontaktu, limit 45 s | 15 s: decyzja użytkownika 29.11, po limicie też (przyjęte 22.12 z przeglądu); 45 s: kod |

### Test przyjęcia
- **3b1:** baza spada do wpisów, które są prawdziwe: znika front `tessen_office` i `hebi_stash` oraz 2 punkty nabrzeża niewidoczne od terminala ((2498; 445) i strzelec). Mutacja: strażnik bez przerwy znów daje `contract-no-quiet-way`.
- **3b2:** bot w kucki wchodzi do biura i wychodzi bez alarmu na ziarnach 1–20, ze startem na początku przerwy. Skan bez wpisów biura. Trzeci warunek: żaden strażnik nie znika ani nie pojawia się w `clearSight` graczki. Dziś okno 5 s to 1,25 × przejście i strażnik znika na oczach, więc test pada.
- **3b3:** na ziarnach 1–10 żadna postać fali nie pojawia się w `clearSight` od oczu graczki stojącej przy terminalu, a cała fala pojawia się do 6 s od alarmu. Osłona do 4 m od terminala zasłania linię od strzelca z dachu. Dziś widać 2 z 5.
- **3c:** `alchemia-stash-lockdown.test.ts` na 20 układach: 20 z 20 ma okno (dziś 16), każde co najmniej 1,5 × przejście, nie rzadziej niż co 12 s. Test pada dziś na 4 układach paranoid. Drugi próg: paranoik wykrywa graczkę idącą poza oknem na każdym z 4 układów.
- **3d:** graczka stoi po limicie u stóp schodów P0 (425,6; 40,75) i P1 (417,5; 39), ziarna 5 i 7: kontakt po co najmniej 15 s. Dziś 7,8–15,0 s. Gdy stoi na trasie fali, fala wychodzi drugimi schodami.

### Przypadki brzegowe
- Wczytanie w trakcie przerwy strażnika: przerwę i jego drogę liczy zegar gry, więc stan jest ten sam.
- Wczytanie, gdy fala czeka na zejście ze wzroku: czekanie liczy się z postępu włamania (`contract.progress`, już w zapisie), bez nowego pola.
- Graczka stale patrzy na oba nowe punkty nabrzeża: po 6 s fala rusza od strony placu odbioru (2505; 447), którego od terminala nie widać.
- Walka w toku wstrzymuje przerwę strażnika, jak dziś (`contract-plan-system.ts`).

### Zapis i złoty hash
- Zapis bez zmian we wszystkich etapach.
- Hash: zgoda ogólna z 23.12 (`docs/decyzje.md`, „Zgody na zmiany zachowania gry”, pkt 1) obejmuje 3b2, 3b3, 3c i 3d, bo ich zachowanie przyjęto 22.12, a G-1038 i G-1851 są w rejestrze. 3b2, 3b3 i 3d nie dotykają podłogi testowej, więc przy zmianie autor najpierw szuka błędu.

### Czego nie wiadomo
- Do sprawdzenia przy budowie (3b2 i 3c): czy liczby okien z 20–22.12 są aktualne. Od 24.12 wróg na tropie widzi w pełnym tempie (#2071); strażnik, który się nie zaniepokoił, widzi jak dotąd, wpływu na okna nie mierzono.
- Czy 16 układów skrytki, które dziś przechodzą, spełnia próg 1,5 ×: ich okno startu to 0,6 s co 8 s. Etap 3c zaczyna od tego pomiaru. Jeśli nie spełniają, przerwę dostaje także zwykły strażnik przy blokadzie.
- Czy 12 s ma obowiązywać też w biurze. Zostawiam 30 s, bo przerwę zapowiada hak; rozstrzyga użytkownik po grze, jeśli czekanie będzie nudne.
- Czy hak `hook_hack_2` wskazuje martwy kąt strzelca („pod schodami wieży”): promień w 3b3. Teksty Genzō i haków są już zgodne z dachem hali, więc wpis w „Długu sceny” karty nabrzeża kasuje 3b3.
- Rozpoznanie skanerem przed wejściem i zapowiedź rajdu na HUD to pomysły bez decyzji, poza etapami.
