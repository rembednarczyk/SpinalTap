# ADR-0110: Starcia zleceń: ekipy poza wzrokiem, droga cicha i front głośny

Status: Przyjęty (29.11, decyzje użytkownika z 29.11 wieczorem). Uzupełnia ADR-0024 (zlecenia doków), ADR-0034 (wariacje zleceń) i ADR-0093 (rajdy na P3). Dotyczy G-1014.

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
- **Etap 2c (skrytka Hebi i czujki zleceń Hany) zrobiony 20.12** (gałąź etapu, do scalenia): przed zmianą `hebi_stash` bez drogi cichej (0 z 26 komórek celu poza stożkami: cała załoga patrzyła na zachód, na skrzynię) i trzy czujki (`lockdown`) we wzroku Hany. Po zmianie każdy strażnik skrytki ma własny punkt patrzenia w głąb schronu (`TARG_CONTRACT_SITE_LOOKS`): 26 z 26 komórek celu poza stożkami, droga włazem wzdłuż ściany północnej i od bramy wzdłuż zachodniej; czujki przeniesione poza wzrok Hany (T2 na południowy zachód od włazu, P-1 i Lubartowska przy fali rajdu). Zostaje `contract-no-loud-front` `hebi_stash`: pokój ma 14,6 m, więc na jego piętrze nie ma komórki 15 m od ekipy; frontem są schody włazu i bramy, których pomiar (jedno piętro) nie liczy. Decyzja 20.12 (tryb nocny, docs/decyzje.md): frontem głośnym skrytki są biegi schodów do schronu; pomiar frontu w skanie dostaje komórki biegów schodów (zadanie w backlogu), do tego czasu `hebi_stash` zostaje w bazie `contract-no-loud-front`. Droga cicha przy blokadzie (G-1848, `alchemia-stash-lockdown.test.ts`): okno omiatania w 16 z 20 seedów, start z T2 w oknie 0,6 s co 8 s, czekanie do 7,4 s; przy cesze paranoid celu (omiatanie co 3 s) okna nie ma (G-1851). Oba punkty rozstrzygnięte 22.12 (sekcja „Reguły sprawdzania”).
- **Etap 3a (miejsca Kaito) zrobiony 20.12** (gałąź etapu, do scalenia): przed zmianą `koi_back` miał 6 punktów 19,4–24,6 m od Kaito przy ladzie (dwóch z załogi, ochroniarz, czujka blokady, zasadzka pod ścianą baru) i nie miał frontu, `south_gate` nie miał frontu (załoga tuż przy wraku, żadnej osłony 15–30 m od niej). Po zmianie załoga podwórza stoi 6 m dalej na południe (29,7–37,8 m od Kaito), twarzami ku wyjściom na południe; czujka przy pojemniku na szkło (36,2 m), pierwsza zasadzka u wylotu przerwy na deptak (31,8 m); front za skuterem 16 m od załogi, droga cicha przerwą z deptaka za plecami załogi. Załoga wraku stoi na skraju placu na zachód od wraku, twarzami na plac; wrak jest osłoną frontu 15,6–16 m od niej, deptak za pastorałem i wrakiem drogą cichą. Skan: `contract-spawn-in-sight` 18 → 12 kluczy, `contract-no-loud-front` 4 → 2 (zostają `hebi_stash`, `tessen_office`). Test `packages/sim/test/contract-kaito-sites.test.ts`, mutacje `docs/mutacje/adr0110-3a.json`. Decyzja do potwierdzenia: załoga `south_gate` 11–15 m od wraku zamiast przy nim (wrak to jedyna osłona placu wyższa od głowy w przysiadzie i niższa od oczu na stojąco, więc front za nim wymaga odstępu 15 m).
- **Etap 3b niezaczęty:** `tessen_office` (4 punkty widoczne od Genzō, bez drogi cichej i frontu), `quay_terminal` (9 punktów widocznych od Genzō).
