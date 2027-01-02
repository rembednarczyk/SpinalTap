# ADR-0148: Każdy ruch postaci dostaje tyle miejsca, ile potrzebuje

- Status: przyjęty (02.01.2027)
- Data: 02.01.2027
- Decyzja użytkownika: `docs/decyzje.md`, „Ruch ma swoje miejsce” (02.01.2027), dosłownie: „spraw, aby postacie jakby "nie ślizgały się w miejscu" jak ktoś się przewraca to leci do przodu, a nie pod siebie. Dotyczy zapewne wszystkich animacji - niech każdy dostaje tyle miejsca ile potrzebuje”
- Glitche: G-1153, G-2116; zmienia regułę 0,6 m z ADR-0119 §4 i zasadę „symulacja trzyma go tam, gdzie stał” z ADR-0125 3b

## Kontekst
Klip z Mixamo niesie biodra po ziemi, a symulacja w większości ruchów zostawia postać w miejscu. Renderer przycina więc niesienie (`DEATH_CARRY` 0,5 m, `CARRY` 0,9 m) albo po ruchu ściąga ciało z powrotem na środek. Upadający składa się pod siebie, a stopy suną. Przewrót (ADR-0126) już dziś robi to dobrze: symulacja przesuwa Seki o drogę bioder z klipu (`ROLL_PATH` w `packages/sim/src/world/roll.ts`).

Droga bioder w klipie, zmierzona 02.01 z tabel w repozytorium (koniec ruchu albo największe odejście od początku):

| Ruch | W klipie | W grze dziś |
|---|---|---|
| upadek na plecy i na twarz (`deathFront`, `deathBack`) | 1,1 i 1,1 m | do 0,5 m |
| upadek: głowa od tyłu, z boku, w kucki | 0,98, 0,90, 0,97-1,03 m | nowe, do 0,36-0,85 m w próbie 5b |
| powalenie (`knockedOut`) | 1,5 m | do 0,9 m, potem powrót na środek |
| wstawanie (`standUp`, `gettingUp`) | 0,83 i 0,49 m | powrót na środek |
| cięcie i pałka (`bladeCut`, `bladeSweep`, `batonRise`) | 0,5, 0,5, 0,77 m | obraz idzie z klipem, postać w symulacji stoi, więc ciało wraca na środek |
| prosty NPC (`npcJab`) | 0,48 m | jak wyżej |
| kopnięcie z obrotu i w locie | 0,38 i 1,58 m | z obrotu jak wyżej; w locie niesie pęd skoku z symulacji |
| zatrzymanie z biegu (`runStop`), twarde lądowanie | 0,82 i 0,39 m | pęd z symulacji, do sprawdzenia |
| wejście za osłonę i wyjście | 1,15 i 1,0 m | do sprawdzenia |
| przewrót | 2,46 m | 3 m, przesuwa symulacja |
| odrzut po ciosie | 0 m (`hit` gra w miejscu) | ok. 0,2 m, przesuwa symulacja |

## Decyzja
Wzorzec: root motion (Unreal, Unity), a tam, gdzie brakuje miejsca albo cel stoi bliżej, skalowanie drogi jak w Motion Warping. Symulacja jest deterministyczna, więc drogę bierze z małej tablicy liczb, a nie z animacji, jak `ROLL_PATH`.

1. **Jedna prawda w symulacji.** Postać przesuwa się o drogę ruchu w symulacji. Renderer odejmuje tę samą drogę od bioder klipu, więc biodra leżą nad bytem, a stopy stoją na ziemi.
2. **Tablica dróg.** `core` trzyma dla każdego ruchu długość, kierunek i udział drogi co 0,1 czasu. Liczy ją `tools/animations` z klipu, test porównuje ją z tabelą klipu (do 2 cm). `sim` i `engine` czytają tę samą tablicę.
3. **Wybór ruchu po stronie symulacji.** Strona upadku (przód, tył, bok, głowa, kucki) jest liczona raz, w `core`, z trafienia i zwrotu postaci, i idzie do renderera w `Transform`. Dziś wybiera ją renderer.
4. **Zderzenia.** Droga idzie przez zwykły ruch postaci ze ścianami, meblami i schodami. Przed ścianą droga się skraca, a renderer skraca niesienie tak samo. Gdy miejsca jest mniej niż połowa drogi, wybierany jest upadek, który się mieści. Ciało nie spada samo z krawędzi: zatrzymuje się przed uskokiem wyższym niż krok.
5. **Gracz zachowuje kontrolę.** Ciosy Seki dostają krok tylko w stronę celu i tylko tyle, ile brakuje do zasięgu; sterowanie i czas ciosów bez zmian. Każda zmiana ruchu Seki idzie przez film przed wejściem do gry.
6. **Co zostaje w miejscu.** Stanie, rozmowa, telefon, siedzenie, celowanie i praca rękami: niesienie do 5 cm albo zamknięta pętla. Chód i bieg już dziś idą krokiem z klipu.

## Etapy
| Etap | Zakres jednego PR-a | Zależy od |
|---|---|---|
| R1 | upadki: pełna droga, strona upadku w `core`, ciało leży tam, gdzie upadło; łup, podnoszenie, zapis i znalezienie ciała liczone z tego miejsca; razem z ADR-0145 5b | film 5b |
| R2 | powalenie, wstawanie, puszczenie z chwytu, pobudka | R1 |
| R3 | trafienia i chwianie: kroki tam, gdzie pcha odrzut | R1 |
| R4 | ciosy i kopnięcia NPC, potem Seki, razem z zasięgiem ciosu (G-2116) | R1 |
| R5 | zatrzymania, lądowania, osłony, drzwi auta; strażnik całości: każdy klip z niesieniem ponad 5 cm ma wpis „przesuwa” albo „zostaje” z powodem | R2, R3, R4 |

## Przyjęcie każdego etapu
- Stopa stojąca na ziemi przesuwa się najwyżej 3 cm ponad przesunięcie w samym klipie; biodra do 5 cm od bytu (w upadku do 15 cm).
- Ciało nie wchodzi w ścianę, mebel ani auto i nie zawisa nad uskokiem: próba w ośmiu kierunkach przy ścianie, na schodach, na krawędzi dachu i w pokoju.
- Podnoszenie, przeszukanie i znalezienie ciała działają z miejsca, które widać.
- Złote ślady zmieniają się tylko z tego powodu, ręcznie, z przyczyną w commicie.
- Film dziś | nowe u użytkownika przed wejściem do gry.

## Konsekwencje
- Ciało leży do ok. 1,1 m dalej niż dziś, więc zmieniają się miejsca łupu i zasięg świadków o tyle samo.
- Strona upadku trafia do stanu, więc zapis w środku upadku może wymagać pola w schemacie; jeśli tak, idzie z wersją 71 (ADR-0132 E14).
- Koszt: jedno przesunięcie na krok symulacji dla postaci w ruchu, bez nowych zapytań dla stojących.
