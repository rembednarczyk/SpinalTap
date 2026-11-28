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
2. „Wierni hologramu” (osobny PR): treść zadania, postacie, ink i skutki w mieście na tej technice.

## Skutki

- Zapis bez zmian (`SAVE_SCHEMA_VERSION` ten sam): stan zadania pobocznego to wpis w istniejącym dzienniku `quests`, a jego start to flaga. Plan rozkładu nie jest zapisywany, liczy się z zegara i flag, jak dotąd.
- Złoty hash determinizmu bez zmian: żadne zadanie ani rozkład gry nie używa jeszcze nowych pól.
- Postać, której plan zmienia się po fladze, idzie do nowego miejsca piechotą od miejsca, w którym stoi (AI idzie za pozą). Ta droga nie jest sprawdzana tak jak ścieżki planu. Treść zadania powinna zmieniać plan, gdy postaci nie widać (po rozmowie, w nocy) albo dać wariantowi ścieżkę od starego miejsca.
- Nagroda przedmiotami daje tylko przedmioty stackowalne. Broń i mody (egzemplarze z `uid`) wymagają deterministycznego nadania egzemplarza; dodamy to, gdy zadanie tego potrzebuje („Piosenka z piwnic”).
- ink rozgałęzia rozmowę o zadaniu pobocznym przez `has_flag` (flaga startu i flagi wyników). Zmienna `quest_step` dalej opisuje tylko wątek główny.
