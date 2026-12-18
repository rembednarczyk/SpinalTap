# ADR-0128: Noszenie skrzyń i czynności targu z klipów Mixamo

Status: Przyjęty (17.12, odpowiedzi użytkownika w sekcji „Pytania do użytkownika”; szkic z 17.12, polecenie użytkownika „zaplanuj ADR-y dla drabiny, skrzyń i osłony”; druga część etapu B animacji Mixamo). Dotyczy ADR-0040 (rutyny aktywności przechodniów), ADR-0090 (klipy Mixamo), ADR-0111 (aktywności ulicy), ADR-0001 (granice pakietów). Wzorzec: dane rutyn jako tabela w treści i maszyna stanów aktywności (Data-Driven Design, „Game Programming Patterns”), jak w ADR-0040.

## Kontekst
- `ActivityId` (`core/src/world/wave2.ts`) ma 18 czynności plus „wake”: idle, smoke, phone, lean, sit, eat, drink, cook, sweep, talk, sleep, terminal, guard, perform_music, perform_circus, paint, dance, watch. Brak czynności z czymś w rękach i czynności targowych.
- Klipy z Dysku (`/root/mixamo/Farming Pack`): `holding idle`, `holding walk`, `holding turn left/right` (torba, zakupy) oraz `box idle`, `box walk arc`, `box turn` (skrzynia przed sobą). W kandydatach `docs/animacje-mixamo.md` to pozycje 4 i 5 (H6, tragarze na targu); pozycja 5 wymaga czynności „carry” w core i sim.
- Czynność targowa (sprzedawca za ladą, kupujący przy stoisku) nie ma w paczce własnego klipu. Najbliższe są gesty z `Gestures Pack Basic` i istniejące „talk”, „watch”.

## Decyzja
1. **Core.** `ActivityId` dostaje `carry_bag` (zakupy w rękach) i `carry_box` (skrzynia). Wariant ładunku to czynność, nie osobne pole, żeby `RenderPort` i widok NPC nie dostały nowego typu. `ACTIVITY_IDS` rośnie z 18 do 20. Targ bez nowej czynności w tym ADR-ze: patrz pytanie 2.
2. **Sim.** Rutyny w `content/` (ADR-0040) mogą wskazać `carry_*` jako czynność w odcinku trasy: NPC idzie z celu A do B w czynności `carry_*`, stoi w niej na końcu przez `CARRY_DROP_TIME` = 2 s, potem przechodzi w `idle`. Prędkość marszu z ładunkiem 0,8 prędkości przechodnia (`CARRY_SPEED_FACTOR`). Bez nowego systemu: istniejący system rutyn czyta czynność z danych, kolejność w `createSystems()` bez zmiany.
3. **Obraz.** Wpisy `carryBagIdle`, `carryBagWalk`, `carryBoxIdle`, `carryBoxWalk` oraz skręty `*TurnL/R` w sekcji `body` manifestu, klipy przycięte do pętli (`window`), dla chodu z `legs` jak w ADR-0090. Przedmiot (torba, skrzynia) to rekwizyt przyczepiony do kości dłoni lub piersi w rigu, 1 mesz na NPC, bez nowej siatki na fizykę.
4. **Zapis.** Czynności NPC wynikają z rutyny i czasu gry (ADR-0040), więc stan nie wchodzi do zapisu i `SAVE_SCHEMA_VERSION` zostaje 64. Potwierdza etap 1 grepem po `ActivityId` w `persistence`. Gdyby NPC niósł przedmiot zapisany jako ładunek (pytanie 1, opcja B), wersja rośnie do 65 z migracją.
5. **Budżet.** Najwyżej 6 NPC naraz z ładunkiem w zasięgu rysowania (rekwizyt to 1 mesz na NPC).

## Test przyjęcia
- Test `core`: `ACTIVITY_IDS` zawiera `carry_*`, tabela obrazu ma wpis dla każdej czynności (test już egzekwuje pokrycie).
- Test `sim`: rutyna z odcinkiem `carry_box` dochodzi do celu w czasie ±1 krok, kończy w `idle` po `CARRY_DROP_TIME`.
- `pnpm dowod` dla klipu i migawka NPC z torbą w `e2e/npr-perf.spec.ts`, obejrzana przed commitem.
- Hash: etap 1 (tylko typy i klipy) bez zmiany. Etap 2 dopisuje rutyny nosicieli, więc zmienia pozycje NPC i złoty hash przesuwa się ręcznie, z regułą w commicie.

## Konsekwencje
- Nowe czynności wymagają kluczy i18n tylko, jeśli pojawia się podpis; bez podpisów brak zmian w `i18n`.
- Rekwizyt bez fizyki: skrzynia niesiona nie blokuje i nie wypada przy śmierci NPC (ciało po śmierci, ADR-0119, rekwizytu nie dostaje).

## Etapy (każdy osobny PR, ok. 80 tur)
1. `ActivityId`, tabela klipów i rekwizyt w obrazie, widoczne w trybie podglądu NPC.
2. Rutyny tragarzy i zakupowiczów na jednym targu (propozycja: Plac Litewski), test `sim`, hash ręcznie.
3. Czynności targowe wg odpowiedzi na pytanie 2.
4. Stragan tragarza na Placu Litewskim z kartą lokacji (decyzja 17.12).

## Plan zmiany kontraktu (etap 1, 17.12)
- `core/src/world/wave2.ts`: `ActivityId` += `"carry_bag" | "carry_box"`, `ACTIVITY_IDS` z 18 do 20 (bez „wake”, jak dotąd). `RenderPort.setActivity` i `ActivityOptions` bez zmian: ładunek to czynność.
- Grep po `ActivityId` w `persistence` nic nie znajduje (czynność nie wchodzi do zapisu), więc `SAVE_SCHEMA_VERSION` zostaje 66 (punkt 4 pisał 64 sprzed ADR-0119 E4).
- `sim` bez zmian zachowania: żadna rutyna ani miejsce czynności nie wskazuje jeszcze `carry_*`, złoty hash bez zmiany.
- Obraz: czynność `carry_*` nie wygasa w marszu (inne czynności tak, `MOVING` = 0,6 m/s): w miejscu ciało z klipu `carry*Idle`, w ruchu nogi z chodu i ręce z `carry*Walk`. Skręty w miejscu (`holding turn`, `box turn`) zostają na etap 2, gdy nosiciele zaczną skręcać.
- Podgląd NPC: metoda debug API, która ustawia czynność wskazanej postaci (bez nowego trybu w grze).

## Etap 2 (17.12)
- Targ: Plac Litewski (`krakowskie-1-0`), jego dwaj przechodnie w godzinach 8-18 (`content/plac-litewski-market.ts`): tragarz ze skrzynią między ławkami 1 i 2, zakupowicz z torbą między 4 i 3, przed ławkami (1,1 m), odcinek 40 min gry, tam z ładunkiem, z powrotem bez. Najwyżej 2 nosicieli naraz.
- Bez zmiany kontraktu: `RoutineStop.carry` i `Passerby.carry` (stan przejściowy, nie w zapisie), `CARRY_DROP_TIME` i `CARRY_SPEED_FACTOR` w `world/activity-types.ts`; `activityOf` podaje `carry_*` także w marszu.
- Hash: złoty hash na podłodze testowej nie zależy od treści Lublina (decyzja 16.11), więc się nie zmienił; test przyjęcia „hash ręcznie” nie ma zastosowania.

## Etap 3: plan (17.12, odpowiedź 2A)
- **Kontrakt.** `core/src/world/wave2.ts`: `ActivityId` += `"sell" | "browse"`, `ACTIVITY_IDS` z 20 do 22. Plik nie należy do `ports/events/commands`: `RenderPort.setActivity`, `ActivityOptions` i zdarzenia bez zmian. Czynność nie wchodzi do zapisu (grep po `ActivityId` w `persistence` pusty), `SAVE_SCHEMA_VERSION` zostaje 67.
- **Klipy.** Wszystkie z `Gestures Pack Basic` są już w manifeście i w `body-clips.generated.ts` (rozmowa, ADR-0090), więc etap nic nie pobiera ani nie generuje. `sell` (zachęca, przytakuje): `happy hand gesture`, `acknowledging`, `head nod yes`, `hard head nod`, `being cocky`, przerywane `weight shift`. `browse` (ogląda, waha się): `weight shift`, `look away gesture`, `thoughtful head shake`, `lengthy head nod`, `shaking head no`. Każda postać gra swoją listę po kolei we własnej kolejności, jak „talk”. Daleki tłum dostaje proceduralną pozę (ręka podaje towar, głowa pochylona nad stoiskiem).
- **Miejsca.** Stoisko tragarza przed ławką 2 Placu Litewskiego (punkt, do którego niesie skrzynie, `market-pl-bench-2`): sprzedawca stoi tam przodem do alejki. Kupujący 1 m przed nim, twarzą do niego.
- **Godziny.** Targ 8-18 jak w etapie 2. Do 12 noszą (etap 2 bez zmian: tragarz skrzynie 1→2, zakupowicz torbę 4→3). Od 12 handel: tragarz za ladą sprzedaje (`sell`) do zamknięcia; zakupowicz na zmianę ogląda towar przy stoisku (`browse`, odcinek bez ładunku) i niesie torbę ze stoiska do ławki 3 (odcinek z ładunkiem), odcinki po 40 min gry jak dotąd.
- **Limity.** Bez nowych postaci: ci sami dwaj przechodnie placu (`PASSERSBY` 2), najwyżej 1 sprzedawca i 1 kupujący. Bez nowego rekwizytu i siatki, bez nowych klipów: wywołania rysowania i trójkąty telefonu bez zmian, budżety bez zmian.
- **Hash i migawka.** Złoty hash podłogi testowej nie zależy od treści Lublina: bez zmiany. Scena `market-shopper-bag` (10:21) zostaje w porze noszenia, więc jej migawka się nie zmienia; nowej migawki etap nie dodaje.
- **Test.** `sim`: od 12 sprzedawca stoi przy stoisku w `sell`, kupujący dochodzi tam w `browse` i odchodzi z torbą; rano bez zmian. `engine`: obie czynności mają klip z gestów i skończoną pozę.

## Etap 4: stragan (18.12, decyzja użytkownika 17.12 „Tak, po 0128 e3”)
- **Wzorzec.** Stoisko targowe jak na deptaku Lubartowskiej (`alchemia/deptak-stalls.ts`): model mapy `market-stall` (lada 2,1 × 0,5 m, 1,05 m, płótno na czterech słupkach 2,3 m, girlanda żarówek), sprzedawca 0,15 m za środkiem straganu, klient 1,3 m przed nim. Bez nowego modelu, rodzaju mebla ani kontraktu.
- **Miejsce.** Stragan stoi wokół miejsca sprzedawcy z etapu 3 (przed ławką 2, `market-stall-seller`), frontem do alejki: środek (92,0; −52,5), front na południe. Skrzynie tragarza (`market-goods` kształt 2, bryła) przy wschodnim boku (93,75; −52,3), poza drogą tragarza z zachodu i poza otwartym tyłem; przy nich 3 drobiazgi `clutter` (rysowane). Stragan i skrzynie to bryły ulicy chunku `krakowskie-1-0` (`PLAC_LITEWSKI_FURNITURE`, na końcu listy, identyfikatory przed nimi bez zmiany), rysowane ze sceną karty `plac-litewski` (obszar od x 90).
- **Kupujący.** 1 m przed sprzedawcą wypadałby w ladzie (0,45..0,95 m przed nim), więc `AT_STALL` = 1,45 m (1,3 m przed środkiem straganu, jak klienci deptaka).
- **Zakres.** Odpowiedź 1A: handlują tylko NPC. Stragan nie jest sklepem gracza ani rozmową, więc bez nowego tekstu w `i18n` (punkt „Konsekwencje”). Sklep albo rozmowa przy straganie to nowy `ShopId` albo scenariusz sprzedawcy (ADR-0101), osobna decyzja.
- **Hash i migawka.** Złoty hash podłogi testowej nie zależy od treści Lublina: bez zmiany. `SAVE_SCHEMA_VERSION` bez zmiany (bryły ulicy nie wchodzą do zapisu).
- **Test.** `sim`: lada między sprzedawcą a kupującym, oboje co najmniej `BODY_RADIUS` od brył, bryły w ulicy chunku, scena je rysuje, posadzka placu pod narożnikami, odstęp od mebli mapy; testy handlu i noszenia w grze dalej dochodzą do celu.

## Pytania do użytkownika
Odpowiedzi użytkownika (17.12): 1. A, skrzynie i torby noszą tylko NPC. 2. A, nowe czynności `sell` i `browse` z gestów po etapie 2.

1. Kto nosi skrzynie?
   - A: tylko NPC (tragarze, zakupowicze), rekomendacja: najmniej zmian, bez zapisu.
   - B: także gracz (skrzynia jako przedmiot, spowolnienie, brak broni w rękach): wymaga ADR-u o ekwipunku i wersji zapisu 65.
2. Czynności targu: czy dopisać `sell` (sprzedawca za ladą) i `browse` (kupujący)?
   - A: tak, z gestów `Gestures Pack Basic` (rekomendacja po etapie 2, gdy nosiciele działają).
   - B: używać dotychczasowych „talk” i „watch”, bez nowych czynności.
   - C: zakres tylko nosiciele, targ w osobnym ADR-ze.
