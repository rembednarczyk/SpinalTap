# ADR-0119: Śmierć postaci i ciała: zwłoki w symulacji po każdej śmierci, pula z wypieraniem najstarszych, łup na ciele, pojemniki, wyjątki i odrodzenie

Status: Propozycja (6.12). Zasada jest decyzją użytkownika z 6.12 (`docs/decyzje.md`, „Zasada śmierci postaci i ciał”, backlog „Następne” pozycja 6). Zmienia ADR-0075 decyzję 3 (zwłoki w symulacji tylko po obezwładnieniu) i §5 (polityka zwłok w rendererze). Uzupełnia ADR-0065 (ciała, kryjówki, znalezienie), ADR-0118 §4 (zwłoki potrąconego, pytanie z weryfikacji #1427) i ADR-0015 (torby z łupem). Dotyczy ADR-0014 i ADR-0115 (chunki, `dormant`, zapis), ADR-0029 (świadkowie, heat), ADR-0090 (klipy śmierci), ADR-0091 (terytoria gangów), ADR-0046 (testy), ADR-0031 (rozmiary). Stan kodu: `origin/main` f3a51824 (zapis v55).

## Kontekst

### Zasada użytkownika (6.12)
1. Po oddaleniu się od miejsca walki na ok. 45 m albo po przeładowaniu sektora mapy (u nas chunka) gra usuwa większość pokonanych NPC.
2. Limit ciał w jednej lokacji: przy większych strzelaninach gra usuwa najstarsze ciała ponad limit: ok. 10 ciał w walce ulicznej, 24–32 w większej puli rejonu.
3. Zwłoki, które znikną przed przeszukaniem, zostawiają w swoim miejscu niewielką torbę (jak pudełko na jedzenie na wynos) z przedmiotami i bronią wroga.
4. Wrzucenie ciała do śmietnika, zamrażarki albo bagażnika od razu usuwa model ze świata, blokuje ponowne użycie pojemnika i zawsze liczy się jako zabójstwo, także gdy wróg był tylko ogłuszony.
5. Ciała kluczowych postaci fabularnych i zwłoki będące wystrojem lokacji (z drzazgami albo wszczepami) zostają na stałe.
6. Pokonani członkowie gangów w punktach aktywności wracają po czasie (po opuszczeniu dzielnicy albo przewinięciu czasu). Przeciwnicy z kontraktów i zadań po ich ukończeniu nie wracają.

Odczytanie z `docs/decyzje.md`: każda śmierć postaci (walka, potrącenie, upadek, eksplozja) zostawia ciało w symulacji, które można przeszukać, nieść i schować, a świadkowie i straż mogą je znaleźć. Dotyczy to też zabitego przy potrąceniu.

### Stan dziś (zmierzony w kodzie na f3a51824)
- **Śmierć usuwa byt.** `deathSystem` (`packages/sim/src/systems/death-system.ts`, 133 linie) dla każdego bytu z `health.current <= 0` podnosi flagę `dead:<key>`, ocenia morderstwo (`offend`), hałas `disturb("body", BODY_NOISE = 12 m)`, reputację, XP, łup i `EntityKilled`, a potem `ctx.world.remove(e)`. Ciało zostaje tylko wtedy, gdy byt miał już `downed`: zabity w obezwładnieniu albo zastrzelony ogłuszony (`if (e.downed) ctx.world.add(corpseOf(e, e.downed))`, linia 129).
- **`corpseOf`** (`packages/sim/src/world/bodies.ts`) robi zwłoki z tym samym id, kluczem, chunkiem, wyglądem, `body` (kolizja), `faction`, `security` i `enemy`, z `unconscious` i `downed.dead`, bez `health`, AI, broni i zadań. Na nich działa już przenoszenie (`carry-system.ts`), kryjówki, znalezienie (`systems/ai/body-watch-system.ts`) i garb pod kołem (ADR-0118 §3).
- **Źródła śmierci.** Wszystkie idą przez `health` i system śmierci: strzał (`combat-system.ts`), cios (`melee-system.ts`), odbity pocisk (`world/deflect.ts`), quickhack (`scanner-system.ts`), upadek (`movement-system.ts`, `fallDamage`), wybuch ładunku (`sabotage-loud.ts`, jedyna eksplozja w grze), potrącenie i koło (`world/vehicle/strike.ts`, śmierć w chwili spoczynku na końcu toru) i obezwładnienie (`takedown-system.ts`). Przyczyny nie zapisuje nic: `lastHitStyle` dostają tylko ciosy gracza (styl ADR-0059), a upadek i odbity pocisk go zerują.
- **Renderer nie trzyma zwłok.** `CharacterDeaths` (`packages/engine/src/renderer/character-deaths.ts`) gra upadek z klipu kierunku trafienia (ADR-0090) albo kładzie ragdoll potrąconego (ADR-0118 etap 2), a rig zwalnia po `DEATH_FALL` 0,65 s + `DEATH_LINGER` 5,5 s + 1,2 s zapadania, czyli po 7,35 s (`deathFinished` w `character-animation.ts`), bez względu na odległość i kadr. Polityka zwłok z ADR-0075 §5 (40 m, 12 ciał, 6 na telefonie, znikanie poza kadrem) nie jest zbudowana. Backlog opisuje ją jako stan dzisiejszy, co jest nieścisłe.
- **Ciało z bytem w obrazie.** Ogłuszony i zwłoki z bytem mają w widoku `unconscious` i leżą w pozie ogłuszenia. `CharacterViews.despawn` usuwa je od razu, bez upadku. Postacie rysuje się do 60 m (`CHARACTER_DRAW_DISTANCE`). Ragdolli liczy się naraz 3 na jakości „low” i 6 na „medium” i „high” (`QualityTier.ragdolls`).
- **Łup.** `dropEnemyLoot` przy śmierci wroga z kluczem wywołuje `dropLoot`, czyli pojemnik w `domain.loot` (zapisywany) i torbę na ziemi: `LOOT_LIFETIME_SECONDS` = 300 s, `MAX_LOOT_CONTAINERS` = 12, przy przepełnieniu odchodzą najstarsze (`addContainer` w `core/src/items/loot.ts`; skrytki stałe są poza limitem). Wróg bez klucza (posiłki heatu) nie zostawia łupu. Ogłuszony wróg, którego torbę gracz już wziął, nie daje drugiej (G-918).
- **Chowanie ciał już jest** (ADR-0065 etap 3), choć backlog pisze, że go nie ma. `drop-body` przy kryjówce (`hide`: `container`, `dumpster`, `locker`; 16 kryjówek w treści, w tym 8 szafek w hali W-3) wkłada ciało do środka (`BodyHidden`): byt zostaje w świecie i w zapisie, bez `body` i `view`, jedno ciało na kryjówkę. Nie ma zamrażarek ani bagażników. Schowany ogłuszony zostaje ogłuszony i nie liczy się jako zabójstwo.
- **Znalezienie.** `body-watch-system.ts` obsługuje każde `downed`. Pierwszy znalazca emituje `BodyFound` i płoszy ulicę. Ochrona albo kamera zgłasza zabójstwo (martwy) albo napaść (ogłuszony). Ciało z walki (`fought`) wysyła ochronę w promieniu 50 m od pozycji gracza, bez przestępstwa.
- **Uśpienie.** `unloadChunks` (`world/chunk-unload.ts`) usypia ciało dopiero wtedy, gdy nie jest wczytany ani jego chunk, ani ten, w którym leży. Ciało z kluczem zostawia migawkę w `dormant` i wraca z chunkiem (`ActorSpawner.wakeBodies`). Niesione jest przypięte. Ciało wroga bez klucza (G-239) zostaje przypięte w świecie na zawsze.
- **Zapis jest globalny, nie per kafel.** ADR-0115 §4 pokazał, że zapis nie trzyma id bytów. Ciała zapisują się drogą swojego bytu: z kluczem w `entities` (żywe i uśpione) z polem `downed: BodySnapshot`, posiłki w `reinforcements`, napastnicy mikrozdarzeń w `strayBodies`. Przechodnie i mieszkańcy tłumu (także ci awansowani po potrąceniu, ADR-0118 §5) nie są zapisywani. `SAVE_SCHEMA_VERSION` = 55. Flaga `dead:<key>` jest trwała: zabity z kluczem nie wraca (wyjątek: ludzie mikrozdarzeń, `micro-events.ts`).
- **Walka z heatem nie ma górnej granicy ciał.** `runReinforcements` (`crime-system.ts`) liczy tylko żywych (`!e.downed`), poziom 3 trzyma 4 naraz (`HEAT_REINFORCEMENTS`) i dosyła poległych. Posiłki odchodzą poza kadrem według `inPlayerView` (półkąt 1,2 rad od kierunku gracza i linia wzroku), który E2 bierze dla zwłok.
- **Złoty hash podłogi** (`packages/sim/test/determinism.test.ts`): `3e2e2aaf`. Przebieg podłogi zabija gangerów z kluczami `floor-*` (`EntityKilled` > 0), więc dziś ich byty znikają.
- **Rozmiary (ADR-0031).** `WorldStreamer` ma 17 metod przy limicie 20, `death-system.ts` 133 linie, `body-watch-system.ts` 211.

## Wzorce i różnice

1. **Object Pool z wypieraniem najstarszych** (Robert Nystrom, „Game Programming Patterns”, rozdział „Object Pool”, decyzja „co zrobić, gdy pula jest pełna”: wariant wymuszonego usunięcia istniejącego obiektu) z polityką FIFO (wymiana najstarszego wpisu jak w pamięci podręcznej). W kodzie ten sam wzorzec ma `addContainer` (12 toreb) i budżet ragdolli (najstarszy zamarza).
   - Różnice: nasza pula jest budżetem liczby bytów. Pamięci nie odzyskuje, bo miniplex tworzy i usuwa byty, a rigi i tak leżą w puli modeli renderera. Pula ma dwa poziomy (lokalny ok. 10 i rejon 24–32). Najstarsze wypiera tylko poza kadrem, a w kadrze dopiero po 60 s ponad limit (reguła z ADR-0075 §5), bo znikające na oczach ciało gracz widzi jako błąd.
2. **Limity ciał w grach z otwartym światem.** Liczby 45 m, ok. 10 i 24–32 pochodzą z opisu użytkownika (zachowanie Cyberpunka 2077 w jego ujęciu). W tej sesji nie mam do nich źródła (dokumentacji ani pomiaru), więc traktujemy je jako praktykę bez źródła. Podobne mechanizmy znam z pamięci, bez sprawdzenia: limit szmacianych lalek w silniku Source (zmienna `g_ragdoll_maxcount`, najstarsze znikają; strona wiki Valve stoi za blokadą botów, więc jej nie sprawdziłem) i reset komórek świata w grach Bethesdy (ciała znikają z komórką po czasie bez odwiedzin).
   - Różnica: o tym, które ciało znika, decyduje u nas symulacja (deterministycznie, z zapisem), a renderer tylko rysuje to, co symulacja trzyma.
3. **Trwałość per chunk jak `dormant`** (ADR-0014: migawka bytu po kluczu przy uśpieniu chunka, w duchu Memento z GoF).
   - Różnica: od E2 zwłoki nie śpią z chunkiem. Uśpienie chunka je usuwa (zasada 1), tak jak reset komórki. Śpią tylko wyjątki z E5 i ogłuszeni (pytanie 1).
4. **Komponent ECS** (ADR-0002): zwłoki to byt z komponentem `downed`, bez nowego archetypu. Istniejące systemy ciał działają na nich bez zmian.
5. **Dirty Flag i Event Queue: nie używamy.** Pula przegląda co krok najwyżej 32 byty (odległość i kąt, promień linii wzroku tylko dla kandydatów do usunięcia), więc znacznik zmian nic nie oszczędza. Kolejka zdarzeń z opóźnieniem zmieniłaby kolejkę kroków symulacji i determinizm. Zdarzenia idą synchronicznie przez istniejącą szynę.
6. **Zatrzymanie ostatniej pozy** (hold last frame) dla leżącego riga i usypianie ragdolla (ADR-0118 etap 2). Różnica: trzymanie trwa tak długo, jak symulacja trzyma byt (dziś stałe 7,35 s).

## Decyzja

### 1. Model ciała w symulacji
- **Byt zwłok** to dzisiejszy `corpseOf` po każdej śmierci postaci innej niż gracz. Nie wprowadzamy nowego rodzaju bytu: przenoszenie, kryjówki, znalezienie, garb pod kołem i zapis ciał już na nim działają.
- **`DownedBody.death?: CorpseDeath`**, obecne tylko u martwych:
  - `cause`: `shot`, `melee`, `takedown`, `struck`, `fall`, `blast`, `hack` albo `unknown`. W E4 dochodzi `stowed`;
  - `tick`: krok śmierci, który wyznacza kolejkę w puli;
  - `byPlayer`: czy śmierć zadała gracz (`lastHitBy`). Pole steruje znalezieniem (pkt 1 w E1).
  - Pole `dead` zostaje, bo od niego zależą istniejące systemy i zapis.
- **Przyczyna:** byt dostaje pole `lastHitCause` ustawiane obok `applyDamage` w każdym miejscu ciosu (osiem miejsc z Kontekstu), a system śmierci przenosi je do `death.cause`. Sam `lastHitStyle` nie wystarcza, bo nie zna ciosów NPC, upadku ani auta.
- **Ogłuszony** to `downed` bez `dead`, jak od ADR-0065, więc osobna flaga nie jest potrzebna. Zasada 4 zamienia go w zwłoki przy schowaniu (E4).
- **Przeszukany:** ciało nie dostaje pola. Łup ciała to pojemnik w `domain.loot` przypięty do ciała (E3), a „przeszukany” znaczy: pojemnik pusty albo nie istnieje. Zapis ma więc jedno źródło prawdy.
- **Wyjątki (E5):** postać fabularna ma w treści `ActorDef.corpse: "keep"`. Jej zwłoki są poza pulą i śpią z chunkiem jak dziś. Zwłoki wystroju lokacji to rekwizyty treści i modele (bez `downed`, bez `health`), poza pulą i poza zapisem.
- **`playerAt` i `fought`** dla śmierci spoza obezwładnienia: `playerAt` to pozycja gracza w chwili śmierci (bez gracza: miejsce śmierci), a `fought` = nie `wronged` (ADR-0029: walczył z graczem).

### 2. Gdzie żyje ciało
- W świecie ECS, w chunku, w którym leży (`chunkIdAt(position)`, jak `standing` w `unloadChunks`), z id ze slotu kafla (ADR-0115) bez zmian.
- Do E2 zwłoki śpią i wracają jak dzisiejsze ciała ADR-0065 (`dormant`), z tymczasowym limitem z E1. Od E2 uśpienie chunka, w którym leżą, je usuwa (zasada 1). Śpią tylko wyjątki z E5.
- Zapisu per kafel nie wprowadzamy. Zwłoki zapisują się drogą swojego bytu: z kluczem w `entities`, posiłki w `reinforcements`, napastnicy w `strayBodies`. Zwłoki przechodnia i mieszkańca tłumu nie trafiają do zapisu, tak jak oni za życia: wczytanie przeładowuje wszystkie chunki, więc zgadza się to z zasadą 1. Po E2 zapis trzyma najwyżej tyle zwłok, ile pula, plus wyjątki.

### 3. Pula i usuwanie (E2; tymczasowy limit w E1)
- **E1, limit tymczasowy:** najwyżej 12 zwłok naraz w świecie i w `dormant` razem, bez niesionych, schowanych i wyjątków. Trzynaste usuwa najstarsze według `death.tick` od razu, bez sprawdzania kadru. Liczba 12 jest równa limitowi toreb i limitowi ciał z ADR-0075 §5, więc nowa liczba nie przybywa. E1 nie zwiększa przy tym kosztu ponad walkę z kilkunastoma żywymi.
- **E2, reguły docelowe** (stałe w `core`, sprawdzane w kolejności):
  1. **Chunk:** uśpienie chunka, w którym leżą zwłoki, usuwa je razem z flagą `dead:<key>` (byt nie wraca, poza E6).
  2. **Odległość:** zwłoki dalej niż `CORPSE_FAR` = 45 m od gracza (w poziomie) znikają, gdy są poza kadrem (`inPlayerView`) albo dalej niż 60 m (zasięg rysowania postaci).
  3. **Walka (lokalnie):** najwyżej `CORPSE_LOCAL` = 10 zwłok w promieniu `CORPSE_LOCAL_RADIUS` = 25 m od nowych zwłok. Ponad limit znika najstarsze z nich poza kadrem.
  4. **Rejon:** najwyżej `CORPSE_POOL` zwłok w świecie: 32 na komputerze, 24 na ustawieniu wydajności „niska” (pytanie 2). Ponad limit znika najstarsze poza kadrem.
  5. **W kadrze:** gdy limit z punktu 3 albo 4 jest przekroczony od 60 s i nic nie wyszło z kadru, najstarsze zapada się pod ziemię w kadrze (ADR-0075 §5).
- **Renderer** rysuje każde zwłoki, które trzyma symulacja, w zasięgu 60 m. Własny limit z ADR-0075 §5 (40 m, 12 i 6) odpada, bo symulacja trzyma mniej i decyduje sama. Zgodność obrazu z grą: w kadrze nie znika nic, czego symulacja nie usunęła, a każde rysowane ciało da się podnieść.
- **Bez zmian:** ogłuszeni (żywi) nie wchodzą do puli (pytanie 1), a torby mają swój limit 12.

### 4. Relacja z rendererem (E0, warunek E1)
- Kontrakt portu: `Transform.dead?: true` u zwłok z bytem (`RenderSync` ustawia je z `downed.dead`). Ten ADR daje na to zgodę architekta (`packages/core/src/ports/types.ts`).
- Gdy widok stojącej postaci dostaje `dead`, renderer gra upadek z klipu kierunku trafienia (ADR-0090) albo prowadzi ragdoll potrąconego do spoczynku (ADR-0118 etap 2). Potem trzyma ostatnią pozę bez zapadania, dopóki byt istnieje. Po ułożeniu rig nie liczy animacji co klatkę, a koszt to same wywołania rysowania riga.
- Widok, który powstaje od razu z `dead` (wczytanie, powrót chunka), leży bez upadku w pozie zwłok. Zabity w chwycie (`grab: "kill"`) i zastrzelony ogłuszony idą drogą dzisiejszą.
- `despawn` widoku z `dead` usuwa go od razu, bez upadku, jak dziś ciało ogłuszonego. Zapadanie z punktu 5 w §3 dochodzi w E2.
- Biodra leżącego riga muszą leżeć najwyżej 0,6 m od pozycji bytu, żeby podniesienie (zasięg 1,6 m od bytu) i znalezienie zgadzały się z obrazem. Pełne `settle-body` z ADR-0075 §4 zostaje poza tym ADR-em.

### 5. Łup na ciele (E3)
- Śmierć wroga tworzy pojemnik w `domain.loot` jak dziś, z nowym polem `body` (klucz zwłok, bo zapis nie trzyma id bytów, ADR-0115 §4; łup mają tylko wrogowie z kluczem). Taki pojemnik nie wygasa i nie liczy się do limitu 12, dopóki ciało istnieje, a na ziemi nie ma torby.
- Przeszukanie ciała otwiera ten sam ekran łupu co torba. Podpowiedź ciała ma dwie akcje: przeszukaj i podnieś (pytanie 3).
- Gdy symulacja usuwa zwłoki (§3) z niepustym pojemnikiem, pojemnik traci `body`, dostaje czas życia 300 s i miejsce ciała i staje się torbą na wynos (nowy wygląd `style: "takeaway"`, model ze skryptu Blendera w `tools/blender/`, wpisany do limitu 12). Pusty pojemnik znika z ciałem.
- Niesione ciało niesie swój pojemnik. Zwłoki schowane w kryjówce nie zabierają łupu: nieprzeszukany łup wypada jako zwykła torba przy kryjówce, z tym samym czasem życia co torba po zniknięciu ciała, więc nic nie przepada (decyzja użytkownika 13.12).

### 6. Pojemniki na ciała (E4)
- Nowe rodzaje kryjówek: `freezer` (zamrażarki w lokalach z treści, lista w E4 z kartami pomieszczeń) i `trunk` (bagażnik aut gracza i aut zaparkowanych z mapy, bez ruchu ulicznego).
- Wrzucenie ciała usuwa byt ze świata (dziś zostaje bez widoku) i podnosi flagę `stowed:<kryjówka>`, która na zawsze blokuje ponowne użycie. Bagażnik auta gracza zapisuje to w `CarSnapshot`.
- Schowanie ogłuszonego to zabójstwo: system śmierci przechodzi zwykłą drogę (`dead:<key>`, reputacja, XP, morderstwo widziane przez świadka) z `cause: "stowed"`.
- Migracja zamienia dzisiejsze schowane ciała (byty z `hidden`) na flagi.

### 7. Wyjątki (E5)
- Lista postaci fabularnych z `corpse: "keep"` powstaje z `packages/narrative` i treści zadań; test pilnuje, że każda ma klucz.
- Zwłoki wystroju (z drzazgami albo wszczepami) to rekwizyty z kart pomieszczeń (`docs/pomieszczenia/`) i modele z `tools/blender/`. Dziś w treści nie ma żadnych.

### 8. Odrodzenie (E6)
- Wracają członkowie grup terytoriów gangów (ADR-0091, `ai.territory`), czyli gangi w punktach aktywności. Flaga `dead:<key>` takiego członka opada, gdy gracz jest w innej dzielnicy, a chunk członka śpi, albo po przewinięciu czasu (`wait`, zdarzenie `TimeSkipped`; próg w pytaniu 4). Członek wraca nowy, bez łupu G-918 i bez pamięci walki.
- Przeciwnicy kontraktów (`contractTag`), zadań i zadań pobocznych nie wracają: flaga zostaje jak dziś.
- Zapis: same flagi, więc bez nowego pola. Wersję podbijamy tylko wtedy, gdy E6 doda pole.

## Etapy

Każda zmiana symulacji, zapisu albo renderera to osobny PR sprawdzany przez change-verifier (CLAUDE.md: ryzykowne zmiany zawsze osobno).

| Etap | Pakiety | Zakres | Test, który pada bez zmiany | Zapis i złoty hash | Zależy od | Ryzyka |
|---|---|---|---|---|---|---|
| E0 | core (port), engine, sim `presentation` | `Transform.dead`, upadek i trzymanie pozy na widoku, który zostaje; `RenderSync` wysyła `dead` dla dzisiejszych zwłok | engine (NullEngine): widok z `dead` po 7,35 s nadal leży, biodra ≤ 0,6 m od bytu; ragdoll potrąconego trzyma spoczynek bez `despawn` | bez zmian (obraz poza stanem) | nic | migawka NPR bez zmian (scena bez zwłok); przesunięcie korzenia w klipach śmierci |
| E1 | core (zapis), sim, persistence, app (testy) | zwłoki po każdej śmierci, przyczyna, limit tymczasowy 12, znalezienie z `byPlayer` | sim: zastrzelony ganger leży jako zwłoki z `death.cause = "shot"` (dziś bytu nie ma); szczegóły niżej | wersja +1 i migracja; złoty hash się zmienia | E0 | testy, które zakładają znikanie zabitych; walki z progami (ochrona idzie do ciał) |
| E2 | core (stałe), sim, engine | usuwanie: chunk, 45 m, 10 lokalnie, pula 32 albo 24, tylko poza kadrem, zapadanie po 60 s | sim: zwłoki 50 m od gracza poza kadrem znikają, w kadrze zostają; 11. zwłoki w walce wypierają najstarsze | bez nowego pola (`death.tick` jest z E1); hash podłogi tylko wtedy, gdy reguła usunie tam zwłoki | E1 | ustawienie wydajności w symulacji (jak gęstość ruchu); `inPlayerView` przybliża kadr kamery TPP |
| E3 | core (łup, zapis), sim, ui, engine (model torby), app | łup na ciele, przeszukanie, torba na wynos po zniknięciu | sim: łup zabitego leży w ciele (bez torby na ziemi); po usunięciu nieprzeszukanych zwłok torba w ich miejscu, po przeszukaniu żadnej | wersja +1 (`LootContainer.body`), hash zmieniony (pojemnik bez wygasania) | E2 | dwie akcje na jednym klawiszu (dotyk, pad); nowy model; teksty en/pl |
| E4 | core (zapis), sim, sim content, app, ui | zamrażarki i bagażniki, usunięcie bytu, blokada pojemnika, ogłuszony schowany to zabójstwo | sim: schowanie ogłuszonego daje `dead:<key>` i morderstwo przy świadku; drugi raz ten sam pojemnik odmawia | wersja +1 i migracja kryjówek na flagi; hash bez zmian poza wersją (podłoga nie chowa) | E3 | treść lokali (karty pomieszczeń); bagażnik auta w ruchu |
| E5 | sim content, narrative, engine (rekwizyty) | wyjątki fabularne i zwłoki wystroju | sim: zwłoki postaci z `corpse: "keep"` zostają po 45 m i po uśpieniu chunka | bez zmiany schematu (treść); hash bez zmian | E2 | lista postaci do zatwierdzenia przez użytkownika |
| E6 | core (stałe), sim | odrodzenie członków terytoriów po zmianie dzielnicy albo czekaniu | sim: zabity członek terytorium wraca po `wait` od progu, ganger kontraktu nie | bez nowego pola (flagi); hash bez zmian | E2 | żal gangu (ADR-0091) a powracający; odrodzenie w kadrze |

E0 jest dodatkowym etapem przed planem E1–E6 z backlogu. Bez niego E1 zmieniłby obraz każdej śmierci: zwłoki z bytem nie dostają `despawn`, więc renderer zamiast upadku z klipu ADR-0090 i ragdolla ADR-0118 pokazałby pozę ogłuszenia, a ragdoll potrąconego przeskoczyłby do niej na końcu toru.

## E1 szczegółowo (zlecenie dla jednego agenta)

Wymaga E0 w main. Gałąź od main, jeden PR, change-verifier.

### Zmiany
1. **`death-system.ts`:** po `EntityKilled` każda postać inna niż gracz (byt z `view` postaci: `enemy`, `npc`) zostaje zwłokami: `ctx.world.add(corpseOf(e, e.downed ?? freshDowned(playerAt, fought, true)))` z `death: { cause, tick: ctx.tick, byPlayer }`.
   - Ogłuszony zastrzelony zachowuje swoje `downed` (znaleziony, zgłoszony) jak dziś.
   - `offend("murder", …)` dostaje id ciała zawsze, nie tylko przy `downed`. Morderstwo widziane w chwili śmierci oznacza wtedy ciało jako zgłoszone i znalezienie go nie daje drugiego zgłoszenia (reguła ADR-0065 etap 3).
   - Bez zmian: flaga `dead:<key>`, łup (torba na ziemi do E3), XP, reputacja, `disturb("body")`, `checkContractCleared`.
2. **Przyczyna:** pole `lastHitCause` w `components/entity.ts`, ustawiane obok `applyDamage` w `combat-system`, `melee-system`, `deflect`, `scanner-system`, `movement-system` (upadek), `sabotage-loud` (wybuch), `vehicle/strike` (potrącenie i koło) i `takedown-system`. Brak pola daje `unknown`.
3. **`DownedBody` i `BodySnapshot`:** opcjonalne `death { cause, tick, byPlayer }`. Zmiany w `freshDowned`, `corpseOf`, `bodySnapshotOf`, `restoreDowned` i `revived` (`actor-spawner.ts`). `stray-bodies.ts` i `reinforcements.ts` przenoszą je przez `EntitySnapshot.downed` bez własnego kodu (sprawdzić testem).
4. **Zapis:** `SAVE_SCHEMA_VERSION` + 1 (dziś 56; jeśli v56 zajmie wcześniej etap ADR-0116, to następny wolny numer), migracja w `packages/persistence/src/migrations.ts`: każde `downed` z `dead: true` w `entities`, `reinforcements.people[].state` i `strayBodies[].state` dostaje `death: { cause: "takedown", tick: 0, byPlayer: true }`. Do E1 zwłoki brały się tylko z obezwładnienia i z ogłuszonego zastrzelonego, a `tick: 0` stawia stare ciała pierwsze do wyparcia. Do tego walidator (`validate-entities.ts`).
5. **Limit tymczasowy** w nowym module `packages/sim/src/world/corpses.ts` (bez nowej klasy):
   - `capCorpses(ctx)` wołany z systemu śmierci po dodaniu zwłok;
   - liczy zwłoki w świecie i w `dormant` (bez niesionych, schowanych i wyjątków) i ponad `CORPSE_CAP_INTERIM` = 12 usuwa najstarsze według `death.tick`, remis wygrywa starsze id;
   - zwłoki w świecie: `world.remove`. Uśpione: `WorldStreamer.forgetDormant(key)`, jedna nowa metoda (18 z 20). Flaga `dead:<key>` zostaje, więc byt nie wraca.
6. **Znalezienie (`body-watch-system.ts`, obszar AI/NPC):** zwłoki z `byPlayer: false` dają tylko płoszenie ulicy i `BodyFound`, bez zgłoszenia, heatu i wysyłania ochrony. Reszta jak dla zwłok z obezwładnienia: martwy to zgłoszenie zabójstwa, a `fought` wysyła ochronę bez przestępstwa. Świadkowie i straż znajdują więc zwłoki już w E1, bo mechanizm działa na każdym `downed`, a wyłączanie go tylko dla nowych zwłok byłoby osobnym wyjątkiem w kodzie.
7. **Drobne:**
   - `smokerDown` (`contract-plan-system.ts`) sprawdza też flagę `dead:<key>`, bo wyparte zwłoki palacza W-3 nie mogą zmienić flagi przerwy;
   - reguła G-239 (ciało wroga bez klucza przypięte w świecie) zostaje: limit 12 ogranicza też te zwłoki, a E2 zmienia regułę razem z usuwaniem przy uśpieniu chunka.
8. **Dziennik:** plik w `changelog.d/` (zabici zostają na ziemi, można ich nieść i chować). Tekstów dla gracza nie przybywa (podpowiedzi ciała już są w katalogach en i pl).

### Testy (sesje bez renderera, ADR-0046; każdy nowy test lokalnie poniżej 5 s)
- `sim/test/corpse-every-death.test.ts`: zwłoki po strzale, ciosie, quickhacku, upadku (NPC zrzucony z wysokości ponad próg w scenie testowej), wybuchu ładunku i potrąceniu (zabity z ziarna istniejącego testu `vehicle-strike`). Każdy przypadek sprawdza ten sam id, `downed.dead`, `death.cause`, `unconscious`, brak `health` i AI, jedno `EntityKilled` i torbę wroga. Bez zmiany padają wszystkie, bo bytu nie ma.
- Te same zwłoki da się podnieść (`carry-body`) i schować; zwłoki przechodnia awansowanego po potrąceniu nie wracają po uśpieniu chunka.
- `sim/test/corpse-cap.test.ts`: 13 zabitych daje 12 zwłok, a znika zwłok najstarszych według `tick`. Niesione i schowane nie są wypierane. Uśpione zwłoki liczą się do limitu i wyparte nie wracają z chunkiem. Walka z heatem 3 przez 120 s nie przekracza 12.
- `sim/test/corpse-found.test.ts`: zwłoki zabite przez gracza znalezione przez ochronę dają zgłoszenie zabójstwa (`wronged`) albo wysłanie ochrony (`fought`). Zwłoki zabite przez NPC dają tylko `BodyFound` i płoszenie. Morderstwo widziane przy śmierci nie daje drugiego zgłoszenia.
- `sim/test/corpse-save.test.ts`: zapis i wczytanie zwłok z kluczem (w świecie i uśpionych), posiłków i napastnika mikrozdarzenia z `death`; stan po wczytaniu równy oryginałowi (`snapshot`).
- `persistence/test/corpse-death-save.test.ts`: migracja z v55 (ciało martwe dostaje `death` z `takedown`, ogłuszone nie dostaje nic), walidator odrzuca złe `cause`.
- `app/test/corpse-session.test.ts` (fałszywy `RenderPort`): po śmierci bez `despawn`, transformacja z `dead: true`, podpowiedź „Podnieś” przy zastrzelonym. Wyparcie przez limit daje `despawn`.
- Zielone bez osłabiania: `takedown-*`, `vehicle-strike`, `vehicle-run-over`, `save-load-*`, testy kontraktów i walk z progami (mediana trzech ziaren). Test, który zakładał znikanie zabitego, zmienia się na „zwłoki zamiast żywego” z opisem w commicie.

### Złoty hash podłogi
Zmienia się z trzech powodów: wersja zapisu, zwłoki gangerów `floor-*` zostają bytami w migawce (`entities` z `downed`), a ich `body` i znalezienie (płoszenie świadka podłogi) mogą zmienić tor innych postaci. Postępowanie jak w dotychczasowych komentarzach testu: najpierw hash z samą wersją (zapisany w komentarzu jako „the golden of before”), potem hash z regułą, aktualizacja ręczna (`vitest -u`) z opisem reguły w commicie. Lubelski test dwóch równych przebiegów musi zostać zielony.

### Pomiary w raporcie E1
- Czas kroku sesji z 12 zwłokami przy ok. 20 NPC w zasięgu wobec tej samej sceny bez zwłok (`pnpm bench:ab`). Wynik idzie do raportu bez progu: `body-watch` sprawdza wzrok każdego wolnego NPC do każdego ciała w jego zasięgu.
- Rozmiar zapisu z 12 zwłokami wobec zapisu bez nich.
- Skan glitchy i `hashes:check` bez zmian.

## E2 szczegółowo (zlecenie dla jednego agenta)

Wymaga E1 w main (#1490). Gałąź `feat/smierc-e2`, jeden PR, change-verifier. Zapis bez nowego pola i bez nowej wersji: kolejka idzie po `death.tick` z E1, a czas przekroczenia limitu liczy się z tych samych ticków.

### Zmiany
1. **Stałe w `core`** (`core/src/world/corpses.ts`): `CORPSE_FAR` = 45 m, `CORPSE_SEEN_MAX` = 60 m (zasięg rysowania postaci), `CORPSE_LOCAL` = 10, `CORPSE_LOCAL_RADIUS` = 25 m, `CORPSE_POOL` = 32 i `CORPSE_POOL_LOW` = 24, `CORPSE_IN_VIEW_SECONDS` = 60.
2. **System zwłok** `sim/src/systems/corpse-system.ts` w `createSystems()` zaraz po `deathSystem` (ADR-0002) zastępuje `capCorpses` i `CORPSE_CAP_INTERIM` z E1. Co krok, w kolejności z §3:
   - odległość: zwłoki dalej niż 45 m od gracza w poziomie znikają, gdy są poza kadrem (`inPlayerView`) albo dalej niż 60 m;
   - lokalnie: dla każdych zwłok grupa w promieniu 25 m; ponad 10 znika najstarsze poza kadrem;
   - rejon: ponad pulę znika najstarsze poza kadrem; uśpione zwłoki ze starych zapisów liczą się jak w E1 i są zawsze poza kadrem;
   - w kadrze: gdy w grupie albo w puli nie ma kandydata poza kadrem, znika najstarsze w kadrze, jeśli limit jest przekroczony od 60 s. Czasu nie trzeba zapisywać: przy n zwłokach ponad limit k limit trwa co najmniej od `death.tick` (k+1)-ych najstarszych, bo zwłoki nie wracają.
   - Kolejka jak w E1: `death.tick`, przy remisie starsze id. Niesione i schowane są poza pulą. Flaga `dead:<key>` zostaje.
3. **Pula a ustawienie wydajności:** `SimContext.corpsePool` z gęstości tłumu, która idzie za jakością grafiki (`main.tsx`): `low` daje 24, reszta 32. Bez zmiany w `app`, nie zapisywane, jak `crowdCap`.
4. **Chunk:** `unloadChunks` usuwa zwłoki zamiast je usypiać (bez migawki w `dormant`), także zwłoki wroga bez klucza (reguła G-239 zostaje tylko dla ogłuszonych). Niesione zostają przypięte jak dziś.
5. **Renderer** (`character-views.ts`, `character-deaths.ts`): `despawn` z „removed” widoku z `dead`, który nie leży na ramieniu, zapada się pod ziemię przez 1,2 s (0,5 m/s, jak dawne `deathSink`) i dopiero wtedy idzie do puli. „Unloaded”, `clear` i ciało niesione (schowane do kryjówki) znikają od razu. Renderer nie wie, czy symulacja usunęła zwłoki w kadrze, więc zapada się każde usunięte; poza kadrem tego nie widać, a pomyłka przybliżenia kadru w `inPlayerView` daje zapadanie zamiast zniknięcia.
6. **Dziennik:** plik w `changelog.d/`. Tekstów dla gracza nie przybywa.

### Testy przyjęcia (sesje bez renderera, ADR-0046; nowe testy do połowy limitu `tools/test-time`)
- `sim/test/corpse-cleanup.test.ts`:
  - zwłoki 50 m od gracza za jej plecami znikają, przed nią (w kadrze, do 60 m) zostają, a po obrocie gracza znikają;
  - jedenaste zwłoki w promieniu 25 m za jej plecami wypierają najstarsze; w kadrze zostaje 11, a po 60 s od jedenastej śmierci znika najstarsze;
  - pula: 33 zwłoki w kilku grupach poza kadrem dają 32, a przy gęstości `low` 24;
  - uśpienie chunka usuwa zwłoki z kluczem i bez klucza, a po powrocie chunka nie wracają; ogłuszony śpi i wraca jak dziś; niesione zostają.
- `corpse-cap.test.ts` z E1 zmienia się na reguły E2 (opis w commicie).
- `engine/test/corpse-hold.test.ts`: usunięte zwłoki zapadają się przez 1,2 s i idą do puli; niesione i „unloaded” znikają od razu.
- Zielone bez osłabiania: `corpse-*`, `takedown-*`, `vehicle-strike`, `save-load-*`. Złoty hash podłogi i `hashes:check` bez zmian; jeśli reguła usunie zwłoki na podłodze, agent zatrzymuje się i opisuje to w raporcie.

## Pytania do użytkownika

Rozstrzygnięte 6.12: użytkownik przyjął wszystkie cztery propozycje („1. Nie znikają, zgodnie z propozycją; 2. Tak; 3. Ok; 4. Tak”, `docs/decyzje.md`). Etapy E2, E3 i E6 budujemy według nich.

1. **Ogłuszeni a zasada 1.** Zasada mówi o „pokonanych NPC”. Dziś ogłuszony leży, dopóki ktoś go nie obudzi, i śpi z chunkiem. Propozycja: ogłuszony nie znika po 45 m, a po uśpieniu chunka wraca przytomny i spokojny na swoje miejsce, bez torby. Zabity znika według zasady.
2. **Pula rejonu 24–32.** Propozycja: 32 na komputerze, 24 przy ustawieniu wydajności „niska” (telefon), lokalnie 10 wszędzie. Ustawienie wpływa wtedy na symulację, tak jak gęstość ruchu.
3. **Przeszukanie i podniesienie na jednym klawiszu.** Propozycja: krótkie naciśnięcie interakcji przeszukuje, przytrzymanie przez 0,4 s podnosi; na dotyku to samo na przycisku „Użyj”. Z pamięci, bez sprawdzenia, tak działa to w Cyberpunku 2077.
4. **Odrodzenie gangów (E6).** Propozycja: wracają po czekaniu od 1 godziny czasu gry albo o świcie (jak żal gangu, ADR-0091) oraz wtedy, gdy gracz jest w innej dzielnicy, a ich chunk śpi.

## Konsekwencje
- Każda śmierć zostawia ciało, które można nieść, schować i znaleźć. Walka zostawia ślad, a ochrona reaguje na zwłoki tak jak na zwłoki z obezwładnienia. Ciche zabójstwo ma przez to koszt, a sprzątanie ciał ma sens w każdym starciu.
- Symulacja trzyma do 12 (E1), a potem do 32 dodatkowych bytów. Koszt zmierzy E1 (krok) i E2 (wywołania rysowania na telefonie w `npr-perf`).
- Zapis zmienia schemat w E1, E3 i E4, każdy raz z migracją. Po E2 zapis trzyma najwyżej pulę zwłok i wyjątki z E5.
- ADR-0075 §5 (polityka zwłok w rendererze) i decyzja 3 przestają obowiązywać. Renderer rysuje to, co trzyma symulacja.
- Dotknięte obszary innych właścicieli: `systems/ai/body-watch-system.ts` (AI/NPC) w E1, `packages/ui` i `engine` w E3, treść lokali (karty pomieszczeń) w E4 i E5.

## Wykonanie E0 (6.12)

Gałąź `feat/smierc-e0`. Zapis, reguły symulacji i złoty hash bez zmian (stan obrazu jest poza stanem gry).

- **Kontrakt:** `Transform.dead?: true` (`core/src/ports/types.ts`). `RenderSync` wysyła je z `downed.dead` obok `unconscious`. Dziś dostają je zwłoki z `corpseOf`.
- **Renderer:** `CharacterDeaths` ma drugą listę, ciała trzymane w swoich widokach. `CharacterViews` zostaje przy 20 członach: przejście ze stania do `dead` wykrywa `move` i woła funkcję modułu `dieInView`.
  - Widok stojący z `dead`: upadek z klipu kierunku trafienia albo ragdoll potrąconego. Ragdoll startuje z ostatniej transformacji z `struck` (`Ragdolls.keep`), bo zwłoki z `corpseOf` nie niosą `struck`. E1 musi więc wysłać do obrazu co najmniej jedną transformację potrąconego w fazie `down` przed śmiercią; dziś tak jest, bo śmierć przychodzi w chwili spoczynku.
  - Po końcu klipu (2,8–3,0 s) albo po uśpieniu ragdolla (najwyżej 8 s) rig nie liczy animacji i nie przyjmuje transformacji. Trzyma ostatnią pozę bez zapadania, dopóki widok istnieje.
  - Zabity w chwycie i zastrzelony ogłuszony leżą już w pozie ogłuszenia i zostają przy niej.
  - Widok utworzony od razu z `dead` (wczytanie, `wakeBodies` po powrocie chunka, posiłki, `strayBodies`) leży jak dotąd w pozie ogłuszenia, obrócony od ścian (`settleKnockout` i `layBody`, G-458). Dziś `dead` mają tylko zwłoki z chwytu i zastrzeleni ogłuszeni, a ci w sesji leżą w tej samej pozie. Pierwsza wersja E0 kładła je w ostatniej klatce klipu „Death”, ale weryfikator #1461 to odrzucił: poza zmieniała się po powrocie chunka i wracał G-458 (głowa w ścianie za bytem).
  - `despawn` usuwa widok z `dead` od razu.
  - Zwłoki na miejscu gracza (niesione) wychodzą z trzymania, kładą się w pozie ogłuszenia i idą na ramię.
- **Przesunięcie korzenia w klipach śmierci** (ryzyko z tabeli), zmierzone na NullEngine jako poziome przesunięcie środka bioder od miejsca postaci na końcu klipu:
  - „Death”: 1,107 m, szczyt 1,132 m;
  - „Death From The Back”: 1,137 m, szczyt 1,211 m;
  - „Death From Front Headshot”: 0,384 m, szczyt 0,397 m.

  Warunek z §4 (biodra do 0,6 m) spełnia `DEATH_CARRY` = 0,5 m. Klip skraca poziome przesunięcie bioder tym samym współczynnikiem przez cały upadek: 0,45 dla „Death” i 0,44 dla „Death From The Back”, klip w głowę bez zmian. Po zmianie końce wynoszą 0,500 m, 0,500 m i 0,384 m, a szczyty 0,511 m, 0,532 m i 0,397 m. Postać pada bardziej w miejscu, a stopy suną w trakcie upadku po ziemi do ok. 0,6 m do przodu, bo nogi zostają względem skróconych bioder (uwaga weryfikatora #1461, otwarta). Reguła obejmuje też dzisiejsze upadki po `despawn`, żeby E1 nie zmieniał wyglądu śmierci drugi raz.
- **Ragdoll potrąconego** w teście (rzut z 16 m/s): biodra leżą 0,015 m od bytu w poziomie i 0,10 m nad nim, a głowa po śmierci podnosi się o 0,013 m (próg testu 0,05 m).
- **Wzorzec:** Model-View, czyli separacja stanu symulacji i prezentacji. Pomaga w tym Component z „Game Programming Patterns” R. Nystroma: symulacja mówi, czym byt jest, a renderer wybiera obraz. Do tego zatrzymanie ostatniej klatki (hold last frame) w puli widoków. Różnice:
  - trzymanie trwa tyle, ile byt w symulacji, nie stały czas;
  - renderer niczego sam nie zwalnia, a o usunięciu decyduje symulacja (E2);
  - pula nie odzyskuje rigów, bo modele i tak leżą w puli `CharacterModels`.
- **Poza E0, do E1 i E2:**
  - poza śmierci nie omija ścian (G-458 obraca tylko ciało ogłuszonego, `layBody`);
  - **E1:** gdy zwłoki ze strzału zostaną w świecie, ich widok utworzony z `dead` (wczytanie, powrót chunka) powinien leżeć w pozie śmierci, a nie ogłuszenia, bo inaczej poza zmieni się po powrocie chunka. Warunki: symulacja odróżnia przyczynę (`death.cause`), zwłoki z obezwładnienia zostają w pozie ogłuszenia, a poza śmierci dostaje obrót i odsunięcie od ścian jak `layOffset` (G-458). Klip trzeba wybrać bez kierunku trafienia, bo symulacja go nie zapisuje; bez trafienia jest to „Death”;
  - stopy suną po ziemi w upadku po skróceniu bioder (`DEATH_CARRY`); poprawka trzyma stopy na miejscu, a skraca tylko tułów, albo przesuwa byt w symulacji;
  - koszt rysowania wielu zwłok zmierzy E2 w `npr-perf`.

## Wykonanie E2 (13.12)

Gałąź `feat/smierc-e2`. Zapis bez zmian (bez nowego pola i wersji), złoty hash podłogi i `hashes:check` bez zmian: na podłodze żadna reguła nie usuwa zwłok.

- **Symulacja:** `clearCorpses` (`sim/src/world/corpses.ts`, wzorzec Object Pool z wypieraniem najstarszych jak w E1) w `corpseSystem` zaraz po `deathSystem`. System patrzy co 15 kroków (jak tłum, `LOOK_STEPS`) i w kroku każdej śmierci, więc walka poza kadrem nigdy nie trzyma więcej niż 10 zwłok, nawet przez ćwierć sekundy. Kadr to `inPlayerView`, liczony raz na krok tylko dla zwłok, które reguła waży. Uśpione zwłoki ze starych zapisów liczą się do puli i są zawsze poza kadrem.
- **Chunk:** `unloadChunks` usuwa zwłoki bez migawki. Posiłki nie mają własnego chunka (G-179), więc ich zwłoki znikają regułą odległości po odejściu gracza. Po zniknięciu zwłok posiłku `watch.sent` po końcu heatu wraca do 0, bo nie leży już żadne ciało z numerem (G-179).
- **Renderer:** `CharacterDeaths.sink` zapada widok z `dead` przez 1,2 s po `despawn` z „removed”, z wyjątkiem niesionego (kryjówka). Nie ma zmiany kontraktu portu.
- **Testy:** `corpse-cleanup.test.ts` (6 testów, ok. 2 s lokalnie) zastępuje `corpse-cap.test.ts`; bez zmiany pada wszystkie 6 i test zapadania w `corpse-hold.test.ts`. Testy, które zabijały strażnika alejki 67 m od gracza i potem szukały jego zwłok (`loot`, `corpse-save`, `streaming`), stawiają gracza obok niego. Zabici napastnicy mikrozdarzeń i posiłki nie wracają po odejściu (`micro-body-streaming`, `reinforcement-downed-streaming`).
- **Pomiar orientacyjny** (bez `bench:ab`, plac, 2 NPC z AI, 18 zwłok 30 m od gracza poza kadrem): 0,37–0,54 ms na krok wobec 0,33–0,45 ms bez zwłok. Pomiar `body-watch` przy 32 zwłokach i ok. 20 NPC z backlogu zostaje otwarty.
- **Poza E2:** ogłuszony posiłek bez chunka zostaje w świecie na zawsze jak dotąd (G-219); torba na wynos po zniknięciu nieprzeszukanych zwłok to E3.

## Wykonanie E3, część 1: broń z ręki jako przedmiot (13.12)
Gałąź `feat/smierc-e3`. Decyzja użytkownika 13.12: broń, która przy śmierci wypada z ręki (#1731, `dropped-weapons.ts`, dotąd sam obraz), da się podnieść. To najmniejszy grywalny kawałek E3; łup w ciele i torba na wynos (§5) zostają na część 2.

- **Jedna prawda w symulacji.** Śmierć wroga z kluczem kładzie broń z ręki (`combatant.weapon`) jako osobny pojemnik `domain.loot`: klucz `weapon:<klucz>`, `LootContainer.style: "weapon"`, jedna linia, 300 s jak torba (`dropHandWeapon`, `death-system.ts`). Leży 0,6 m obok ciała, w poprzek linii gracz–ciało, żeby nie trafić na torbę za ciałem (E1). Broń i torby mają osobne limity po 12 (`addContainer` liczy w obrębie stylu), więc broń z walki nie wypycha toreb.
- **Broń w łupie dziś.** Torba nie trzyma drugiej kopii broni z ręki: `takeHandWeapon` (`core/items/loot.ts`) wyjmuje z wylosowanych linii pierwszą sztukę tej broni (gwarantowana strzelba egzekutora, wylosowana kopia) i ta sztuka, z wylosowaną rzadkością, leży na ziemi. Bez kopii w torbie broń dostaje poziom wroga i rzadkość zwykłą z własnego strumienia `loot:<klucz>:hand`; główny strumień i losowanie torby bez zmian. Ogłuszenie bez zmian wobec main (G-918): torba z ogłuszenia trzyma wszystko, co wylosowano, także wylosowaną kopię broni z ręki; nic wylosowanego nie przepada. Różnica: wróg bez kopii broni w torbie (6 z 7 typów, poza egzekutorem) po zabiciu zostawia dodatkowo zwykłą broń z ręki, a po ogłuszeniu nie, bo ogłuszony strażnik budzi się z bronią (decyzja 6.12 p. 1); zostaje, decyzja użytkownika 13.12 („Tak zostawić”). Ogłuszony, a potem zabity nie kładzie drugiej broni na ziemi (`looted:<klucz>`), także w zapisie sprzed v61.
- **Podniesienie.** Interakcja z bronią bierze ją od razu (`takeWholeContainer`, jak `take-loot` wszystkiego), bez ekranu łupu; podpowiedź `prompt.weapon` („Podnieś broń”). Pełny plecak zostawia broń na ziemi i zgłasza `InventoryFull`.
- **Kontrakt portu (zgoda architekta w tym ADR-ze).** `RenderKind` `loot` dostaje wariant `style: "weapon"` z `look: WeaponLook` i `holder?: EntityId` (ciało, z którego ręki broń wypadła, póki istnieje). Martwy wróg z kluczem ma w `AppearanceDescriptor` puste sloty broni (`RenderSync`), więc renderer nie rysuje broni na ciele ani obok niego sam z siebie.
- **Renderer tylko rysuje.** `FallenWeapons` (`engine/renderer/fallen-weapons.ts`, za `CharacterViews`) kładzie broń tam, gdzie położyła ją symulacja: bierze węzeł z ręki ciała `holder` albo z jego upadku (`DroppedWeapons.take`) i dorzuca go na miejsce w 0,3–0,8 s; bez ciała w kadrze (wczytanie, powrót chunka, broń w kaburze) kładzie nową od razu (`CharacterKit.looseWeapon`, `dressWeapon` wydzielone z `Loadouts`). Broń znika z `despawn` (podniesiona, wygasła), nie z ciałem. Obraz bez fizyki (decyzja 13.12: ragdoll tylko przy ewidentnych przełamaniach).
- **Zapis.** Wersja 60 → 61, migracja zmienia tylko numer (stare zapisy nie mają broni jako pojemnika); walidacja odrzuca nieznany `style`. Złoty hash podłogi zmienia się regułą (ganger podłogi zostawia broń) i numerem wersji, skróty `reinforcement-sidestep` samym numerem: oba czekają na zgodę użytkownika.
- **Poza częścią 1 (część 2 E3):** pojemnik łupu z polem `body` w ciele bez wygasania, przeszukanie ciała z dwiema akcjami (pytanie 3), torba na wynos `style: "takeaway"` z modelem Blendera po zniknięciu nieprzeszukanych zwłok. Broń NPC bez klucza (ochrona, policja, przechodnie) dalej wypada tylko w obrazie (`DroppedWeapons`).

## Wykonanie E3, część 2: łup w ciele (13.12)
Najmniejszy grywalny kawałek §5: łup zabitego leży w ciele i przeszukuje się ciało, a ciało usunięte nieprzeszukane zostawia torbę.

- **Łup w ciele.** Śmierć wroga z kluczem, który zostawia zwłoki, kładzie pojemnik `loot:<klucz>` z polem `LootContainer.body` (klucz zwłok) w miejscu ciała (`dropEnemyLoot`, `death-system.ts`). Na ziemi nie ma torby (`syncBags` jej nie stawia). Pojemnik w ciele nie wygasa (`expireContainers`) i nie liczy się do limitu 12 (`addContainer`). Broń z ręki (część 1) leży dalej obok ciała jako osobny pojemnik 300 s.
- **Ciało niesie łup.** `followBodyLoot` (`sim/world/body-loot.ts`, w `lootSystem`) przesuwa miejsce pojemnika za ciałem niesionym (co 0,5 m, żeby nie pisać domeny co krok). Ciało schowane w kryjówce wyrzuca łup jako torbę na 300 s pod nogi gracza przy kryjówce (`dropBodyLoot` w `carry-system.ts`, decyzja użytkownika 13.12). Ciało, które znika ze świata dowolną drogą (reguły E2, uśpienie chunka), zostawia łup jako zwykłą torbę w ostatnim miejscu ciała, na 300 s od tej chwili, wpisaną do limitu 12 (`releaseFromBody`, `core/items/loot.ts`). Ciało uśpione w `dormant` (stare zapisy) trzyma łup. Pusty pojemnik znika już przy wzięciu ostatniej linii, więc przeszukane ciało nic nie zostawia.
- **Klawisz.** Na zwłokach z niepustym łupem podpowiedź to `prompt.body.search` („Przeszukaj ciało”), a klawisz otwiera ten sam ekran łupu co torba (`InteractionStarted` `kind: "loot"`); `CarryController` nie wysyła wtedy `carry-body`. Ekran łupu ciała (`LootVm.owner: "body"`) ma przycisk „Podnieś ciało” (`LootIntents.carryBody`: zamyka ekran i wysyła `carry-body`), więc pełny plecak nie blokuje niesienia. Po opróżnieniu klawisz podnosi ciało jak dotąd. Kontrakty `core/{ports,events,commands}` bez zmian.
- **Decyzje zachowane.** G-918: ogłuszony zostawia torbę na ziemi jak dotąd (żywy nie ma zwłok), a zabity potem nie dostaje drugiej (`looted:<klucz>`). 13.12 „Tak zostawić” i 6.12 p. 1 bez zmian (broń z ręki tylko przy zabiciu).
- **Poprawki z weryfikacji części 1.** Podniesienie broni (`weapon:<klucz>`) ani jej upadek nie zamykają i nie wywołują podpowiedzi „przeszukaj” (`hints.ts`). Ogłuszony, a potem zabity nie wyrzuca broni jako samego obrazu (`CharacterViews.move` pomija `letFall`, gdy widok był ogłuszony): symulacja nie kładzie wtedy broni, a egzekutor nie ma drugiej strzelby obok tej z torby.
- **Zapis.** Wersja 61 → 62, migracja zmienia tylko numer (stare zapisy mają łup w torbach na ziemi); walidacja odrzuca `body`, który nie jest niepustym kluczem. Złoty hash podłogi zmienia się regułą (łup gangera podłogi w ciele) i numerem wersji: 65883eba → b66202aa; skróty `reinforcement-sidestep` samym numerem (b132aaa1, 25f6ce0f). Zatwierdzone przez użytkownika 13.12.
- **Poza częścią 2 (część 3 E3):** przytrzymanie klawisza 0,4 s podnosi ciało (pytanie 3) wymaga pola przytrzymania w `InputFrame` (zmiana portu `core/ports/input-port.ts`, zgoda architekta); do tego czasu ciało z łupem podnosi przycisk na ekranie łupu albo klawisz po opróżnieniu. Wygląd torby na wynos (`style: "takeaway"`, model ze skryptu Blendera w `tools/blender/`); dziś po zniknięciu ciała zostaje zwykła torba. Łup ogłuszonego w ciele (dziś torba obok, G-918).

## Wykonanie E3, część 3: przytrzymanie klawisza na ciele (13.12)
Pytanie 3 (zgoda użytkownika 6.12): na ciele z łupem krótkie naciśnięcie interakcji przeszukuje, przytrzymanie przez 0,4 s podnosi ciało; na dotyku to samo na przycisku „Użyj”, na padzie na X.

- **Kontrakt portu (zgoda architekta w tym ADR-ze).** `InputFrame.interactHeld?: boolean` (`core/ports/input-port.ts`): przycisk interakcji wciśnięty, także w kroku zbocza. Pole jest opcjonalne i adaptery wpisują je tylko wtedy, gdy przycisk jest wciśnięty (jak `horn`), więc stare klatki i powtórki są bez zmian. Bez pola zbocze działa od razu, jak dotąd. Uzasadnienie: `interact` niesie tylko zbocze, a symulacja nie odróżni bez stanu przycisku naciśnięcia od przytrzymania. Licznik po stronie aplikacji (`CarryController`) nie wystarcza, bo przeszukanie otwiera symulacja w zboczu, a powtórka niosąca same klatki musi dać ten sam wynik.
- **Adaptery** (`engine/src/input`): klawiatura (E, F), pad (X, `buttons[2]`), dotykowy „Użyj” (`VirtualPad.held`) i `mergeFrames`. Dotknięcie krótsze niż odczyt daje samo zbocze, czyli przeszukanie od razu.
- **Symulacja** (`interaction-system.ts`, `searchOrCarry`): zbocze z przytrzymaniem na ciele z łupem zaczyna `session.bodyHold` (ciało i sekundy, stan przejściowy, poza zapisem). Puszczenie przed `CARRY_HOLD_SECONDS` = 0,4 s otwiera ekran łupu w kroku puszczenia, przytrzymanie do progu woła `carryBody` (ciało z łupem w środku, bez ekranu). Utrata podpowiedzi (gracz odszedł, inne ciało bliżej, rozmowa) kończy przytrzymanie bez skutku: każdy krok, w którym system nie dojdzie do ciała, zeruje stan. Ciało bez łupu (`CARRY_PROMPT`) podnosi zbocze jak dotąd (`CarryController`). Przycisk „Podnieś ciało” na ekranie łupu zostaje.
- **Utrata kontroli.** Panel aplikacji (telefon, menu postaci) kończy przytrzymanie bez skutku: `SessionLoop` zeruje `bodyHold`, gdy gracz nie ma kontroli, bo pusta klatka podana symulacji w tym czasie nie jest puszczeniem klawisza (weryfikacja vE3c3: inaczej ekran łupu otwierał się pod telefonem).
- **Tekst.** Podpowiedź zostaje krótka („Przeszukaj ciało”, „Search the body”), a przytrzymanie ma osobną część `promptLong` (`prompt.body.hold-carry`: „Przytrzymaj: podnieś”, „Hold: pick up”): w HUD obok przeszukania z tym samym klawiszem, na dotyku trzecią linią przycisku „Użyj” (linia podpowiedzi ucina się na 140 px). Wskaźnik postępu przytrzymania w HUD to osobna pozycja.
- **Testy.** `sim/test/corpse-loot.test.ts` (3 nowe: przytrzymanie podnosi, puszczenie przeszukuje dopiero przy puszczeniu, odejście w trakcie nic nie robi) i `app/test/corpse-session.test.ts` (przytrzymanie w sesji: ciało na ramieniu, ekran łupu zamknięty); bez zmiany w `interaction-system.ts` padają wszystkie cztery. `engine/test/keymap.test.ts` i `virtual-pad.test.ts` sprawdzają pole w adapterach.
- **Zapis i złoty hash** bez zmian: nowe pole jest tylko w klatce wejścia i w stanie sesji.
- **Poza częścią 3 (część 4 E3):** torba na wynos (`style: "takeaway"`, model ze skryptu Blendera w `tools/blender/`). Wymaga nowej wartości `LootContainer.style` w zapisie (wersja +1, jak `weapon` w części 1, więc złoty hash zmienia się numerem wersji i czeka na zgodę użytkownika), wariantu `RenderKind` `loot` (port) i modelu. W środowisku agentów 13.12 nie ma Blendera (brak na ścieżce i w `apt`), więc modelu nie da się zbudować skryptem z `tools/blender/README.md`. Łup ogłuszonego w ciele zostaje przy torbie obok (G-918, decyzja zachowana w części 2).

## Wykonanie E3, część 4: torba na wynos (17.12)
Ostatni kawałek §5: ciało usunięte przed przeszukaniem zostawia łup w torbie na wynos (reguła 3 użytkownika, 6.12). Blender 4.0 jest w środowisku od 17.12 (odpowiedź użytkownika „Dodać blendera”).

- **Symulacja.** `releaseFromBody` (`core/items/loot.ts`) z flagą `takeaway` daje pojemnik `style: "takeaway"`; woła ją tak `followBodyLoot`, czyli ciało usunięte regułami E2 albo uśpieniem chunka. Ciało schowane w kryjówce wyrzuca dalej zwykłą torbę (`dropBodyLoot`, decyzja 13.12). Torba na wynos to torba we wszystkim poza wyglądem: 300 s, ten sam ekran łupu i podpowiedź `prompt.loot`, limit 12 toreb (`addContainer` dzieli limity na broń i resztę).
- **Kontrakt portu (zgoda architekta w §5 tego ADR-u).** `RenderKind` `loot`: `style: "bag" | "takeaway"`.
- **Model.** `tools/blender/props/loot.py`: papierowa torba 24 × 14 × 26 cm z zawiniętym brzegiem i uchwytami, z kubełkiem na makaron (0,42 m z uchem, 396 trójkątów), naklejki na obu bokach. Ścieżka równoległa do detalu pomieszczeń (`props/` zamiast `rooms/`, ten sam `build.py` i `city_blender.py`), bo torba nie jest detalem żadnego pomieszczenia; plik `city/loot-props.glb`, bez klucza w `ROOM_DETAIL_SHAPES`.
- **Renderer.** `buildLootBag` rysuje model z wczytanych props (`loot-takeaway.ts`, materiał `streetProp`), przed ich wczytaniem pudełko tego rozmiaru; pasek neonu rzadkości przechodzi przez torbę, więc widać go z obu stron.
- **Zapis.** Wersja 64 → 65, migracja zmienia tylko numer (stare zapisy mają zwykłe torby), walidacja przyjmuje `takeaway`. Złoty hash podłogi i skróty `reinforcement-sidestep` zmieniają się samym numerem wersji; zatwierdza je orkiestrator (decyzja 17.12).
- **Poza częścią 4.** Łup ogłuszonego w ciele (G-918, decyzja zachowana w części 2). Torba postawiona przed wczytaniem plików props zostaje pudełkiem do zniknięcia.

## Wykonanie E4: pojemniki na ciała (17.12)
- **Schowanie na zawsze.** `drop-body` przy kryjówce albo bagażniku (`world/stowage.ts`, `stowageNear`) usuwa ciało ze świata i zajmuje miejsce na zawsze: kryjówka z treści flagą `stowed:<x,y,z>` środka jej podłogi (`stowedSpotFlag`, dwa miejsca po przecinku), bagażnik zaparkowanego auta flagą `stowed:trunk:<miejsce>` (`stowedTrunkFlag`, miejsce jak w `parked-taken:`), bagażnik auta gracza polem `CarState.trunk` (`CarSnapshot.trunk`). Dotąd miejsce zajmowało leżące w nim ciało.
- **Rodzaje.** `HideKind` dostaje `freezer` i `trunk`. Bagażnik: auto stoi (do 0,5 m/s), gracz do 1,2 m od środka tyłu auta (`TRUNK_REACH`), bez radiowozu i auta, którym jedzie. Podpowiedzi `prompt.body.freezer` i `prompt.body.trunk` (en/pl).
- **Zamrażarki w treści.** Na razie jedna: lodówka z zamrażarką w kuchni Fumiko na P0 (`FUMIKO_FREEZER`, prop bez widoku na końcu `ALCHEMIA_PROPS`, więc id wcześniejszych propów zostają, ta sama bryła co lodówka). Kuchnie lokali hali (`foodhall-kitchens.ts`) i inne lokale z kartami pomieszczeń to dalsza lista.
- **Ogłuszony.** Schowany dostaje `health` 0, `lastHitBy` gracza i `lastHitCause: "stowed"`; system śmierci w tym samym kroku przechodzi zwykłą drogę (`dead:<key>` bez `down:<key>`, reputacja, XP, morderstwo przy świadku, jeśli nie walczył), ale bez zwłok (`downed.hidden`). Łup wypada torbą u stóp gracza.
- **Zapis.** Wersja 65 → 66 (`stowed-bodies.ts`): ciała z `downed.hidden` w bytach, posiłkach i ciałach napastników znikają, ich kryjówki dostają flagi, ogłuszony z kluczem `dead:<key>` (bez reputacji i XP), kurier M0 też `killed:hebi_courier`; ciała napastników dostają nowe klucze `stray:<i>`. Migracje 1–17 przeszły do `migrations-early.ts` (G-1345).
- **Poza E4.** Auto z mapy, do którego bagażnika schowano ciało, a potem je ukradziono, ma pusty bagażnik (flaga zostaje przy miejscu). Model otwieranego bagażnika i klapy zamrażarki: brak, ciało znika od razu.

## Wykonanie: ogłuszenie jako neutralizacja (13.12)
Decyzja użytkownika 13.12 (`docs/decyzje.md`): ogłuszenie celu zalicza neutralizację, a cel się nie budzi.
- **Flaga.** `knockOut` (`takedown-system.ts`) podnosi `down:<key>` (`downFlag`, `core/state/flags.ts`) dla celu likwidacji (klucze `<kontrakt>-g<i>`) i kuriera M0 (`M0_TARGET_KEY`), od razu sprawdza kontrakt. Wybór celu: `world/neutralize.ts`.
- **Kto czyta.** `checkContractCleared`: likwidacja liczy `dead:` albo `down:`, ochrona tylko `dead:` (napastnik ogłuszony nie jest pokonany). Krok M0 `eliminate_courier`: `killed:hebi_courier` albo `down:courier`. Grupa gangu na podwórku myjni (`Presence.any`), minimapa, odłamek haka w torbie celu.
- **Jedna neutralizacja.** Śmierć opuszcza `down:<key>`: ogłuszony, a potem zabity albo schowany w pojemniku (E4) zostaje z samym `dead:`.
- **Nie budzi się.** `body-watch`: znalazca przy ciele z `down:` patrzy jak przy zwłokach (zgłasza napaść, zaczyna szukać), ale nie budzi. Ciało ogłuszonego śpi z chunkiem i wraca ogłuszone (dziś każde). **Warunek dla E2:** budzenie ogłuszonych po uśpieniu chunka (pytanie 1) pomija byty z `down:<key>` (`heldDown`).
- **Zapis.** Bez zmiany schematu: flaga w `flags`, ciało w migawce bytu. Złoty hash bez zmian.
- **Poza zakresem.** `smokerDown` (W-3, sabotaż) zostaje przy zapytaniu o świat: palacz nie jest celem i budzi się jak strażnik. Sceny metra z `killed:hebi_courier` (Narrative) nie widzą ogłuszonego kuriera.

## Wykonanie E6: odrodzenie gangów (17.12)
Według §8 i odpowiedzi użytkownika 4 z 6.12 (`docs/decyzje.md`).
- **Kto wraca.** Członkowie z `ActorDef.territory` i bez znacznika (`spawn.tag`) z treści gry (`GAME_ACTORS`): 24 członków grup ADR-0091 etap 4 i 4 patrole Rynku ADR-0048, razem 28 (`territoryMembers`, `sim/world/gang-return.ts`, z chunkiem z `actorChunkOf`). Ludzie kontraktów (`<kontrakt>-g<i>`), zadań i zadań pobocznych nie są na tej liście, więc ich `dead:<key>` zostaje.
- **Kiedy.** Co krok (`territory-system`, `returnMembersAway`): gracz w innej dzielnicy (`districtAt`) i chunk członka niewczytany. Po komendzie `wait` (`waitMinutes`, przed `TimeSkipped`): czekanie od `GANG_RULES.returnWaitHours` = 1 h albo przez świt (`dawnsBetween`, godzina 5 jak żal gangu). Dwa czekania po 30 min to nie godzina.
- **Ciało trzyma klucz.** Flaga opada dopiero wtedy, gdy w świecie nie ma bytu z kluczem członka (zwłoki leżą, są niesione albo schowane). Dzięki temu nowy członek nie stoi obok własnych zwłok, a warunkowy (podwórko myjni, `syncPresence`) nie pojawia się w kadrze po późniejszym usunięciu zwłok.
- **Nowy.** Opada `dead:<key>` i `looted:<key>` (znacznik G-918). Członek wraca z chunkiem (`spawnActors`) albo z warunkiem (`syncPresence`) jak każda postać z kluczem: zbudowany z szablonu, z pełnym zdrowiem, bez `alerted` i `lastHitBy`. Żal gangu (`gangStandings`, per dzielnica) zostaje bez zmian: powracający widzi gracza przez ten sam żal i prowokację co reszta grupy.
- **W kadrze.** Zwykły członek pojawia się tylko z wczytaniem chunka (poza kadrem). Po czekaniu przy jego chunku wraca przy następnym wczytaniu; członek podwórka myjni (warunek) wraca od razu przy cięciu czekania.
- **Zapis.** Same flagi, bez nowego pola i bez zmiany wersji; złoty hash podłogi i skróty `reinforcement-sidestep` bez zmian.
- **Test.** `sim/test/gang-return.test.ts` (4 testy, poniżej 1 s w bramce): członek alei Kapucyńskiej wraca po czekaniu 60 min (nie po dwóch po 30) i po wyjeździe na Podzamcze, nowy; ganger kontraktu zabity obok zostaje martwy. Bez zmiany padają dwa pierwsze.
- **Poza E6.** Łup ponownie zabitego członka losuje się z tego samego strumienia (`loot:<key>`), więc daje te same przedmioty (zależne od poziomu gracza), a nieodebrana torba poprzedniej śmierci o tym samym kluczu zostaje zastąpiona (`addContainer`).

## Wykonanie E5: zwłoki postaci fabularnych (17.12)
Decyzja użytkownika 17.12: postać fabularna to każda postać z imieniem w treści, bez osobnej listy do zatwierdzenia.

- **Treść.** `ActorDef.corpse?: "keep"` (`content/builders.ts`, oba rodzaje). Klucz mają wszystkie definicje postaci, których obsada (`CAST_OF_SPAWN`, ADR-0076) ma imię: Kaito, Ume, Mori, Hana, Ren, Kurosawa (Alchemia, dziedziniec Zamku, Zamkowa), Oyaji, Sachiko, Kenta, Fumiko, Goro, Genzo, Hideo, Tetsu, Mei, Setsuko i Nao. Bez imienia (`UNNAMED_CAST` w `content/cast.ts`): barman i stali bywalcy Neon Koi, salaryman i strażnik z mewą scen ulicznych. Mika z eskorty (`escortEntity`) i nazwane postacie scen ulicznych (`passerBy` z `npcKey`) nie są definicjami `ActorDef`, więc dostają to samo w swoim kodzie.
- **Symulacja.** Byt z kluczem ma `keepCorpse` (z treści przy budowie, poza zapisem), a `corpseOf` przenosi je na zwłoki. `clearCorpses` pomija takie zwłoki w świecie i uśpione (te rozpoznaje `streamer.sleepers.keepsCorpse` po kluczu z tabel chunków i po kluczu eskorty), więc nie liczą się do 10 zwłok walki ani do puli i nie znikają po 45 m. `unloadChunks` usypia je z chunkiem (`dormant`) jak przed E2; wracają martwe drogą `revived`. Postać sceny ulicznej nie ma klucza, więc jej zwłoki znikają z chunkiem jak przechodnia.
- **Kogo to dziś dotyczy.** Zabić da się tylko postacie ze zdrowiem: Oyajiego (`OYAJI_MAX_HP`), Mikę i ludzi scen ulicznych. Pozostali dostają klucz na zapas, a test pilnuje, że nowa nazwana postać też go ma.
- **Zwłoki wystroju** (rekwizyty z kart pomieszczeń i modele z `tools/blender/`): w treści i kartach dalej nie ma żadnych, więc E5 ich nie buduje. Pierwsza karta z takim rekwizytem dostaje go jako zwykły prop (bez `downed`, `health` i zapisu).
- **Zapis i złoty hash** bez zmian: pole jest w treści, a podłoga nie ma postaci z imieniem.
- **Test.** `sim/test/corpse-keep.test.ts` (3 testy): każda definicja z imieniem ma klucz i tylko ona, a każda nazwana obsada ma kogoś z kluczem; zwłoki Oyajiego 50 m za graczem zostają i nie liczą się do 10 zwłok walki; śpią z chunkiem, przechodzą zapis i wracają martwe w tym samym miejscu.
