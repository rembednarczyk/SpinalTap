# ADR-0108: Zadania poboczne (etap 0: wspólna technika)

Status: Przyjęty (28.11, decyzja użytkownika z 28.11: zadania poboczne z wyborami według planu `docs/plany/zadania-poboczne.md`, najpierw etap 0, potem „Wierni hologramu”). Dotyczy ADR-0023 (wątek główny, obecność postaci z flag), ADR-0017 (rozkłady dnia), ADR-0034 (sceny uliczne i ich nagrody), ADR-0056 (teksty jako klucze), ADR-0059 (XP z zadań) i ADR-0106 (GPS za celem zadania).

## Kontekst

Graf zadań (`core/src/quest`) zna tylko wątek główny: cztery zadania `main: true`, każde startowane przez `startsAfter` poprzedniego (pierwsze przy nowej grze). Plan zadań pobocznych wymienia cztery braki, które blokują autorskie zadania:

1. ink nie umie rozpocząć zadania;
2. krok zna tylko koniunkcję warunków (`all`), więc nie da się go skończyć jednym z kilku sposobów (spłata, walka, oszustwo);
3. nagroda zadania nie daje przedmiotów (sceny uliczne dają, `ENCOUNTER_REWARDS`);
4. flagi rządzą obecnością postaci (`Presence`), ale nie jej rozkładem dnia: jedna postać nie może po wyniku zadania stać gdzie indziej i mówić czego innego.

Dziennik już oznacza zadania `main: false` jako „Side job”, a cel HUD i GPS idą za wpisem pokazanym (`shownEntryId`: przypięty, główny, kontrakt).

## Decyzja

1. **Start rozmową.** Zadanie poboczne to `main: false` bez `startsAfter` (`startedByTalk`). Funkcja ink `start_quest(id)` (narrative) sprawdza, że takie zadanie istnieje, i wysyła istniejącą komendę `set-flag` z flagą `questStartFlag(id)` = `quest_start:<id>`. Flaga jest od razu widoczna dla `has_flag` w tej samej rozmowie. `evaluateQuests` startuje zadanie poboczne, gdy jego flaga startu jest podniesiona; przejście `started` daje istniejące zdarzenie `QuestAdvanced` z pierwszym krokiem, a pierwszy krok może się skończyć w tym samym wywołaniu. Flaga startu nie rusza zadania głównego, a nieznane albo główne `id` w ink to błąd, jak nieznana frakcja w `change_rep`. Deklaracja `EXTERNAL start_quest(id)` jest w `m0.ink` obu języków.
2. **Warunek „albo”.** `QuestCondition` dostaje `{ type: "any", of }` obok `all`; puste `any` nie zachodzi, a warunki można zagnieżdżać.
3. **Nagroda przedmiotami.** `QuestReward` dostaje `{ type: "items", items: RewardItem[] }` (przedmioty stackowalne). Sim wypłaca ją przez `grantItems` w `domain-ops`, tę samą funkcję, której używa teraz nagroda sceny ulicznej (`payReward`): do torby, ile się zmieści, zdarzenie `ItemAdded` ze źródłem `quest`.
4. **Rozkład dnia po fladze.** `ScheduleDef.variants`: lista `{ when: Presence, plan: ScheduleDef }`, z której obowiązuje pierwszy wariant ze spełnionym warunkiem, a bez takiego plan własny (`planFor`). System rozkładu wybiera plan w każdym kroku i zapamiętuje go w `Scheduled.plan`, z którego aktywność bierze bieżący stop. Spawn ze strumieniowania, komenda `wait` i miejsce celu na mapie (`expectedSpot`) liczą pozę z tego samego planu. Wariant ma własne stopy, więc też własne miejsca i interakcje (`interaction` stopu), czyli ta sama postać stoi w innym miejscu i prowadzi inną rozmowę. Postaci bez rozkładu już mają warianty przez kilka `ActorDef` z tym samym kluczem i różnym `when`.
5. **Cel i dziennik.** Kolejność celu na HUD się nie zmienia: przypięty wpis, wątek główny (o ile nie prowadzi kontrakt), kontrakt. Dopiero gdy nie ma kroku głównego ani kontraktu, cel pokazuje pierwsze trwające zadanie poboczne (zamiast „wolnej ręki”). Zadanie poboczne nie zajmie miejsca głównego, dopóki gracz go nie przypnie w dzienniku. GPS i znacznik idą za pokazanym wpisem, więc także za przypiętym zadaniem pobocznym (cel z `target` kroku). Zostawiamy to tak, bo jeden cel na HUD to już przyjęta zasada (ADR-0091, etap 6).

Wzorce:
- **Specification z Composite** (Evans i Fowler, „Specifications”, 1997; GoF Composite): warunek kroku jako drzewo `flag`/`all`/`any` oceniane na flagach. U nas nie ma `not`, bo kroki dotąd go nie potrzebowały, a obecność postaci ma własne `none`.
- **Funkcje zewnętrzne Ink jako most narracja → gra** (dokumentacja Ink, „Running Your Ink”, sekcja „External functions”): ink nie zmienia stanu gry, tylko wysyła komendę, którą symulacja stosuje w następnym stałym kroku (jak `set_flag` i `offer_contract`).
- **Dane zamiast kodu i Type Object** („Game Programming Patterns”, R. Nystrom, rozdział „Type Object”): zadanie, jego kroki, warunki, nagrody i warianty rozkładu to dane w tablicach treści; nowe zadanie nie dodaje kodu w sim.

Różnice wobec wzorców:
- Start zadania nie ma osobnej komendy ani zdarzenia: idzie przez flagę, bo flagi już są w zapisie, w `has_flag` i w warunkach obecności. Kosztem jest jedna konwencja nazwy flagi (`quest_start:<id>`), za to kontrakty `core/src/{commands,events}` i schemat zapisu się nie zmieniają.
- Wariant rozkładu jest całym planem, a nie łatką na pojedynczy stop, bo zmiana miejsca zmienia też ścieżki między stopami, a te muszą omijać bryły.

## Etapy

1. Etap 0 (ten ADR, jeden PR): punkty 1–5 z testami jednostkowymi w core, sim i narrative oraz testem sesji w `packages/app/test` na zadaniu-fixture (`side-quest-session.test.ts`). Gra nie ma jeszcze żadnego zadania pobocznego, więc test podaje fixture przez `vi.mock` listy `QUEST_DEFINITIONS`.
2. Etap 1 (osobny PR, sekcja „Etap 1” niżej): komunikat startu zadania pobocznego i zamiana planu postaci poza wzrokiem gracza, obie z decyzji użytkownika z 28.11 przed treścią „Wiernych hologramu”.
3. „Wierni hologramu” (osobny PR): treść zadania, postacie, ink i skutki w mieście na tej technice.

## Etap 1 (28.11)

Decyzje użytkownika z 28.11 wieczorem (`docs/decyzje.md`): start zadania pobocznego ma osobny komunikat z nazwą zadania, a postać zmienia miejsce po fladze dopiero wtedy, gdy gracz jej nie widzi.

1. **Komunikat „nowe zadanie poboczne”.** Prezenter zadań w app (`presenters/quests.ts`) rozpoznaje start zadania pobocznego po istniejącym zdarzeniu `QuestAdvanced`: zadanie `main: false` i pierwszy krok. Taki start daje toast nowego rodzaju `side-quest` (UI: otwarty romb `◇`, cyjanowa ramka, trzyma miejsce w serii jak toast zadania) z tytułem `quest.sideNew` („New side job: {title}” / „Nowe zadanie poboczne: {title}”) i celem pierwszego kroku. Kolejne kroki i wątek główny dalej mówią „Quest updated”. Kontrakty `core/src/{events,commands}` bez zmian.
2. **Zamiana planu poza wzrokiem.** Plan wybrany przez flagi (`planFor`) wchodzi w życie dopiero wtedy, gdy postać jest poza wzrokiem gracza (`sim/src/world/plan-swap.ts`, `planInForce`). Do tego czasu postać zostaje przy planie, który miała (miejsce, rozmowa i czynność). Kryterium jest proste, deterministyczne i bez renderera: miejsce postaci i miejsce, które wyznacza nowy plan, są dalej niż `OUT_OF_SIGHT` = 75 m od gracza w poziomie (renderer nie rysuje postaci dalej niż 60 m, ADR-0040, a 15 m zapasu jest na kamerę za graczką). Gdy w świecie nie ma gracza (metro), warunek jest spełniony. W chwili zamiany postać od razu staje na nowym miejscu (`placeOnSchedule`, także `prevPosition`, więc renderer nie rysuje poślizgu), zamiast iść niesprawdzoną drogą od starego. Plan zmienia się też bez czekania na odległość przy:
   - komendzie `wait`, bo to cięcie czasu: jak dotąd stawia na planie każdego poza zaalarmowanymi, także nieprzytomnych;
   - przebudzeniu postaci z chunkiem (strumieniowanie), bo ono też jest cięciem: postać rodzi się na planie z flag, na którymkolwiek zasnęła.

   Przy zamianie w zwykłym kroku (system rozkładu) postać zaalarmowana albo nieprzytomna zostaje przy starym planie, dopóki nie wróci do siebie.

   Wczytanie gry odtwarza plan w mocy (zapis v54, pole `plan` w `EntitySnapshot`: -1 plan własny, inaczej indeks wariantu, tylko dla planów z wariantami). Postać wczytana obok gracza dalej stoi przy starym planie i zmienia go dopiero poza jego wzrokiem, a wczytana gra toczy się jak zapisana (test `sim/test/plan-in-force-save.test.ts`). Zapis sprzed v54 nie ma pola, więc postać bierze plan z flag, jak w etapie 0. Indeks wariantu, którego treść już nie ma, zostawia plan z flag.

Wzorce:
- **Out-of-sight swap / offscreen simulation**: zmiana stanu NPC poza kadrem. Bethesda w Radiant AI (Oblivion, Skyrim) przesuwa postacie z niewczytanych komórek zgrubnie, przeskokiem do miejsca ich pakietu, zamiast symulować ich drogę krok po kroku. Wiele gier z otwartym światem podmienia NPC i rekwizyty dopiero wtedy, gdy znikną z kadru albo z wczytanego obszaru.
- **State** („Game Programming Patterns”, R. Nystrom, rozdział „State”): `Scheduled.plan` to bieżący stan postaci. Przejście do planu z flag ma strażnika („poza wzrokiem”) i akcję wejścia (postawienie na miejscu).

Różnice wobec wzorców:
- „Poza wzrokiem” to odległość, a nie frustum ani linia wzroku. Sim nie zna kamery i nie może zależeć od renderera, a próg za zasięgiem rysowania jest pewny w każdą stronę i przez ściany. Kosztem są postacie stojące za ścianą bliżej niż 75 m, które czekają, choć ich nie widać.
- Stan oczekujący na zamianę jest zapisywany jako sam wybór planu (indeks), a nie cała maszyna stanów: pozycja, pora i flagi już są w zapisie, więc z nimi indeks wystarcza, żeby wczytana gra była tą samą. Wczytanie nie jest cięciem, bo autozapis po zakończeniu zadania (`QuestCompleted`) wypada zwykle przy postaci, która właśnie dała wynik.
- Gdy nowe miejsce jest w zasięgu wzroku, a stare nie, postać czeka, aż gracz odejdzie od obu. Gracza, który idzie do niej, i tak prowadzi znacznik na minimapie za jej żywą pozycją (`minimap.ts`), czyli do starego miejsca.

Przy okazji godziny sklepów Oyajiego i Fumiko (`oyajiStallOpen`, `yataiOpen`, `keeperServes`) liczą się z planu w mocy właściciela, a nie z planu bazowego. Gdy właściciel jest w świecie, to jego plan w mocy (`livePlanOf`), więc handel zgadza się z tym, gdzie stoi i co mówi. Gdy go nie ma, to plan z flag (`planFor`). Sklep jest otwarty, gdy bieżący stop tego planu nie zastępuje rozmowy właściciela, czyli jego sklepu. Dla planów bazowych wynik jest ten sam co z godzin `OYAJI_HOURS` i `YATAI_HOURS`.

## „Wierni hologramu” (29.11, treść bez renderera)

Pierwsze zadanie poboczne `sq_faithful_hologram` (`core/src/quest/side-quests.ts`, ink `sq-hologram.ink`, ludzie i rozkłady `sim/src/content/faithful-hologram.ts`). Treść dołożyła trzy drobne rzeczy do techniki etapów 0 i 1:

1. **Nagroda z warunkiem.** `QuestReward` ma opcjonalne `when` (`QuestCondition`): krok kończony kilkoma drogami (`any`) płaci każdej drodze jej nagrody (`paidRewards`). Bez tego zakończenia jednego kroku dawałyby te same eddies i tę samą reputację. Wzorzec ten sam co warunku kroku: Specification.
2. **Stały bilet metra.** Flaga `METRO_PASS_FLAG` („metro_pass”) zeruje cenę przejazdu (`metroFare`), kiosk w sim nie pobiera opłaty, mapa linii w app pokazuje 0. To nagroda zakończenia „Oddać projektor Tessenowi” (Hideo podnosi flagę w ink).
3. **Lista zadań w osobnym module.** `QUEST_DEFINITIONS` i `findQuest` są w `core/src/quest/catalog.ts` (wątek główny `MAIN_QUESTS` w `definitions.ts`, zadania poboczne `SIDE_QUESTS`), bo zadanie poboczne czyta flagi aktu II z `definitions.ts`, a `definitions.ts` nie może go importować z powrotem.

Zmiana obecności „poza wzrokiem” dotyczy w etapie 1 tylko planów dnia, a obecność (`when`) zmienia się od razu przy fladze. Zadanie omija to treścią, bez nowej techniki: Hideo bierze pozwolenie i projektor tylko po zmroku (ink `night_paper`, 21:00–8:00), gdy stoi w SAKE albo w swojej bramie na Bramowej, co najmniej 120 m od fundamentów fary (test `sim/test/faithful-hologram.test.ts`), a Kurosawa czeka na Zamkowej, ponad 75 m od projektora i od SAKE. Dzięki temu kościelna znika, czuwanie przychodzi, a Kurosawa odchodzi zawsze poza wzrokiem gracza. Nao zmienia miejsce wariantem planu (etap 1). Jeśli kolejne zadanie będzie potrzebowało zmiany obecności przy postaci, presence-sync dostanie strażnika `outOfSight` jak `planInForce`.

## „Wierni hologramu”, renderer: hologram gaśnie (29.11)
Skutek zakończeń „sprzedać skan” i „oddać projektor” w mieście: hologram fary gaśnie na stałe.
- Kontrakt: nowy rodzaj efektu `fara-holo` w `EffectDescriptor` (`core/ports/types.ts`), trzymany jak `alarm-light` (ostatni obowiązuje do następnego). Zmiana w obszarze architekta: jeden rodzaj stanu świata, bez nowej metody portu.
- App: `FaraHoloSync` (`presenters/fara-holo.ts`) przy `HudSync`, jak `W3MissionSync`: wysyła `faraHologramLit(flags)` tylko przy zmianie i znowu po wyczyszczeniu widoków (nowa gra, wczytanie).
- Engine: `FaraHoloState` w slocie miasta (wersja zmienia się tylko przy zmianie, jak `SiteTexts` tablic budów); `MapCity.flush` przy nowej wersji oznacza komórkę fary do przebudowy, a `CellBuilder` kładzie panele hologramu tylko przy `lit`. Bez osobnej siatki i bez dodatkowego wywołania rysowania.
- Wzorzec: wersjonowany stan świata z odświeżaniem zależnych komórek (dirty flag, „Game Programming Patterns”), jak tablice budów. Różnica: stan dochodzi efektem przez `RenderPort`, a nie osobnym celem w app, bo zależy od domeny, nie od ustawień.
- Reklama Kagami po sprzedaży skanu: efekt niesie też `kagami` (`faraKagamiAd(flags)`), a komórka fary bez hologramu dostaje w jego miejscu reklamę (`mapcity/fara-kagami-ad.ts`): jedną szybę hologramu 12 × 4,8 m wzdłuż osi nawy (płaszczyzna z = 42,3, lica na północ i południe), 3 m nad koroną fundamentów, z wiązką z projektora Kagami postawionego w miejscu projektora wspólnoty i napisem KAGAMI z atlasu znaków na obu stronach (czytelny od Grodzkiej i od południa). Napis to nazwa marki, więc bez klucza katalogu (ADR-0056). Wzorzec: przejęcie publicznego ekranu przez reklamę, wykonane jak hologram tablicy budowy (ADR-0087). Bez nowej siatki i bez wywołania rysowania.
- Znicze czuwania po zakończeniu „chronić”: efekt niesie też `vigil` (`faraVigil(flags)`, flaga `faithful_kept`). Miejsca są treścią sim (`VIGIL_CANDLES` w `faithful-hologram.ts`): 18 zniczy w dwóch rzędach po obu stronach osi przed łukiem tęczowym (x 677,9 i 678,25, z 39,8–41,4 i 43,4–44,3), tak że droga Setsuko wzdłuż osi (z 42,4) zostaje wolna, a znicze stoją za ludźmi czuwania i w nawie między murami (test sim: posadzka, ponad 0,15 m od murów, ponad 0,5 m od każdej drogi i miejsca postaci zadania i od projektora). Renderer (`mapcity/fara-vigil-candles.ts`) rysuje każdy znicz w siatce szyldów jako ośmiokątny słoik światła 9 cm średnicy i 12–20 cm wysokości (szkło czerwone, czasem bursztynowe albo przezroczyste, najjaśniejsze na wysokości płomienia) z płomieniem przez wieczko; wysokość i kolor wynikają z miejsca w rzędzie. Wzorzec: pole zniczy przy czuwaniu (jak na grobach i pod pomnikami); świecenie jak neonowe rurki miasta. Bez nowej siatki i bez wywołania rysowania.
- Do zrobienia: model projektora, odsunięty od drogi Setsuko (uwaga kuratora: projektor w (676,0; 42,3) stoi na jej drodze wzdłuż osi z 42,4). Projektor jest obecny tylko przy części zakończeń (wspólnoty do „chronić”, Kagami po sprzedaży, żadnego po oddaniu), a rekwizyty świata w sim nie mają warunku obecności `when`, który mają tylko postacie (`ActorDef`). Dwie drogi: rekwizyt z warunkiem `when` w sim (zmiana kontraktu treści, z kolizją, osobny ADR), albo bryła w siatce komórki mapy za tym samym `FaraLook` (bez kolizji, tylko obraz). Rekomendacja: rekwizyt w sim, bo projektor jest przedmiotem rozmów i stoi na posadzce, po której chodzą postacie.

## Pierwszy pistolet od Kaito (5.12)

Decyzja użytkownika z 5.12: gra zaczyna się bez broni, a Unity-9 Seki dostaje od Kaito przy pierwszym zleceniu (`fixer.first_meeting`), który potrąca jego cenę z wypłaty za to zlecenie. Zmiany kontraktów w `core`:

1. **Nagroda egzemplarzem.** `QuestReward` dostaje `{ type: "weapon", weapon, loaded, ammo, flag? }`. Sim wypłaca ją przez `grantQuestWeapon` (`domain-ops`) z czystą funkcją `grantWeapon` w `core/items/inventory.ts`: nowy egzemplarz (pospolity, poziom 1, `loaded` naboi w magazynku, najwyżej jego pojemność) trafia do pustego slotu broni, a gdy slot jest zajęty, do torby (bez miejsca w torbie przepada, jak nagroda stosem). Naboje (`ammo`) idą do sakwy do jej limitu. Gracz, który ma już egzemplarz tego modelu (zapis sprzed zmiany, z pistoletem ze startu), dostaje tylko naboje: bez drugiego pistoletu i bez migracji zapisu (`SAVE_SCHEMA_VERSION` bez zmian). Zdarzenia: `ItemAdded` ze źródłem `quest` i `ItemEquipped`, jak przy innych nagrodach i założeniu komendą. `flag` (`kaito_pistol`) idzie w górę tylko przy wydaniu egzemplarza, więc rozpoznaje pistolet „od Kaito”.
2. **Potrącenie z wypłaty i karta.** Nagroda `eddies` dostaje opcjonalne `deductions: { label, amount, when? }[]` i `debrief: true`. Czysta funkcja `questPay` liczy stawkę z mnożnikiem reputacji fixerów (jak `grantEddies`), odejmuje potrącenia, których `when` zachodzi, i nie schodzi poniżej zera. Sim wypłaca resztę i wysyła nowe zdarzenie `QuestDebrief { questId, title, rate, deductions, paid }` (przed `QuestCompleted`). App składa z niego tę samą kartę co `ContractDebrief` (`DebriefCard`): model widoku ma `rank` i `seconds` jako `null` dla zadania (bez rangi, odznak, bonusów i czasu) oraz `deductions`, które karta pokazuje wierszami na minusie także dla zlecenia z tablicy. Teksty: `debrief.deduction` w obu katalogach, nazwa przedmiotu z katalogu.
3. **Treść m0.** `find_fixer` płaci Unity-9 z 12 nabojami w magazynku i 48 w sakwie (flaga `kaito_pistol`), `report_back` płaci 500 €$ z kartą, minus 300 €$ za pistolet tylko przy `kaito_pistol` (cena dla swoich, katalog ma 400). Przy zwykłej reputacji fixerów po rozmowach m0 (+10) stawka to 525, wypłata 225 (wcześniej 525). Start ma 120 €$, więc po m0 gracz ma ok. 345 €$: stać go na apteczkę (90 i więcej) i pudełko naboi (24 za 24 szt.).
4. **Ręka bez broni.** Bez broni w aktywnym slocie dobycie i spust nic nie robią (`toggleHolster` bez statystyk broni to no-op, bez zdarzenia i dźwięku). Broń, która trafia do pustej ręki (pistolet od Kaito, broń założona do pustego aktywnego slotu), trafia do kabury, a sim zgłasza to `WeaponToggled { drawn: false }`, żeby renderer jej nie pokazywał w dłoni. To świadoma zmiana dla każdej broni, nie tylko pistoletu Kaito: broń założona do pustego aktywnego slotu (także ta sama zdjęta i założona z powrotem) czeka w kaburze, a nie jak dotąd w dłoni. Renderer: Seki z pustą ręką nie trzyma widoku broni w FPP (`CameraRig.setHeldWeapon(look, empty)`) ani nie unosi ręki w TPP (`CharacterRig.emptyHand`, ustawiane przy wzięciu jej przez kamerę, bo sesja ubiera gracza przed `attachCamera`). Podpowiedź strzelania czeka, aż w ręce jest broń, i przychodzi przy pierwszej broni (`ItemAdded`).
5. **Zapis startowy W-3 i testy.** Zapis startowy W-3 (poziom 12, po M0) dostaje pistolet Kaito przez `grantWeapon`, jak przedtem ze startu. Testy, które celują albo strzelają od startu nowej gry, dostają pistolet jawnie: `arm`/`armedSim` w sim (stary zestaw startowy, te same uid i hashe stanu), `giveKaitoPistol`/`withKaitoPistol` w app, `armedKit` w core i UI, `giveKaitoPistol` w e2e.

Wzorce:
- **Type Object i dane zamiast kodu** (Nystrom, „Game Programming Patterns”): pistolet i potrącenie to dane kroku zadania, jak dotąd eddies i przedmioty.
- **Gated progression i oswajanie mechaniki, gdy fabuła daje narzędzie** (np. pierwsza broń od zleceniodawcy w prologu, jak w wielu RPG akcji; „The Gamer's Brain”, Hodent 2017: uczyć mechaniki, gdy gracz jej potrzebuje): strzelanie pojawia się razem z pierwszym zleceniem, a podpowiedź przychodzi z pistoletem.

Różnice wobec wzorców:
- Brama nie blokuje strzelania osobną flagą, tylko brakiem broni: każdy pistolet, także kupiony przed rozmową, działa od razu.
- Potrącenie jest danymi nagrody, a nie osobnym długiem w portfelu: dług Kaito z dialogu nie ma stanu w domenie poza flagą `kaito_pistol`. Gdy kolejne zadania będą potrzebowały prawdziwego długu (raty, odsetki), dostanie on własny stan i ADR.

## Skutki

- Etap 0: zapis bez zmian (`SAVE_SCHEMA_VERSION` ten sam): stan zadania pobocznego to wpis w istniejącym dzienniku `quests`, a jego start to flaga. Etap 1 podbija zapis do v54 o plan w mocy (pole opcjonalne, migracja v53 → v54 zmienia tylko wersję).
- Złoty hash determinizmu: etap 0 bez zmian, bo żadne zadanie ani rozkład gry nie używa jeszcze nowych pól. W etapie 1 zmienia się sama wersja zapisu (na podłodze testowej nie ma planu z wariantami): z wersją 53 przebieg daje skrót sprzed zmiany.
- Etap 0: postać, której plan zmienia się po fladze, szła do nowego miejsca piechotą od miejsca, w którym stała (AI idzie za pozą), a ta droga nie była sprawdzana tak jak ścieżki planu. Od etapu 1 plan zmienia się tylko poza wzrokiem gracza i postać od razu staje na nowym miejscu, więc tej drogi nie ma. Rozmowa postaci po wyniku zadania (do zamiany zostaje stara) rozgałęzia się w ink przez `has_flag`.
- Nagroda przedmiotami daje tylko przedmioty stackowalne. Broń i mody (egzemplarze z `uid`) wymagają deterministycznego nadania egzemplarza; dodamy to, gdy zadanie tego potrzebuje („Piosenka z piwnic”).
- ink rozgałęzia rozmowę o zadaniu pobocznym przez `has_flag` (flaga startu i flagi wyników). Zmienna `quest_step` dalej opisuje tylko wątek główny.

## Zamknięcie 20.12

Etap 0 (wspólna technika), „Wierni hologramu” (treść i renderer) i pierwszy pistolet od Kaito są w main (#1106 … #1393, ostatnia poprawka #1692). Kolejne zadania poboczne idą z planu `docs/plany/zadania-poboczne.md` na tej technice i nie wymagają zmian w tym ADR-ze; nagroda egzemplarzami broni i modów („Skutki”) wejdzie z zadaniem, które jej potrzebuje. Archiwum według przeglądu otwartych ADR-ów 20.12.
