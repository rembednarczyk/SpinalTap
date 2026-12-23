# Kapsuła, mieszkanie Seki (ADR-0063, po „pokojach, które pamiętają”)

## Cel dla gracza
Po pierwszej robocie masz w mieście swoje miejsce. Możesz się tam przespać do wybranej godziny, a przy włączonym autozapisie sen zapisuje grę. Budzisz się już u siebie: rzeczy poprzedniego lokatora zniknęły. Potem w pokoju zostaje ślad po każdym akcie.

## Co już jest w kodzie
Ścieżki od `packages/`, a ink to `narrative/ink/pl/`.
- **Pokój:** `sim/src/content/capsule-room.ts` (bryły, wnętrze `capsule`). Osiem modeli z `capsule-detail.ts` jest wypieczonych w blok mebli: drzwi, regulamin i sześć zestawów rzeczy lokatora (2112 trójkątów).
- **Autozapis przy wejściu** jest, najwyżej raz na 60 s (`app/src/controllers/autosave-controller.ts:18,84`). **Przesuwanie czasu** jest w całej grze: okno „Czekanie” 1–24 h i komenda `wait` (`app/src/controllers/wait-controller.ts:59`, `sim/src/world/story-commands.ts:58`). Odmowy z powodem liczy `waitBlock` (`app/src/presenters/wait.ts:36`). Czekanie nie leczy i samo nie zapisuje.
- **Klawisz interakcji** ma dwie drogi (`sim/src/systems/interaction-system.ts`): własna gałąź z `return` (`crawl`, `terminal`) albo `openTalk` i `InteractionStarted`. Ta druga ustawia `dialogueActive`, a wtedy `waitBlock` zawsze odmawia.
- **Nazwy** są sprzeczne: kiosk metra od początku pisze „Twoja kapsuła” (`app/src/presenters/metro-map.ts:71`), a mapa i minimapa „Pokój kapsułowy na wynajem”. **Wymiana rzeczy z flag:** `roomMemory`, `RoomMemorySync` i `RoomMemoryView` z `pokoje.md`. Tego jeszcze nie ma w main.

## Jak działa
- **Od kiedy.** Od wypłaty za kuriera (`reported_back`, `m0.ink:105`), kiedy Kaito podaje jej adres. Na początku gry Seki budzi się w klinice bez imienia, z „zero perspektyw” (`m0.ink:53,68`), więc własnego domu znać nie może. Ink później zakłada, że go ma: „Chip z białego etui grzeje się w nocy” (`m3-zrodlo.ink:37`), „Kurosawa przysyła ci kwiaty, bez bileciku” (`:216`), „Fiolka z modułem stoi u ciebie na półce” (`:241`). „Brzmi znajomo, jak adres, pod którym kiedyś mieszkałaś” (`m3-echo.ink:50`) mówi o Ayi sprzed dwóch lat i nic w kapsule tego adresu nie udaje. O wieku pokój nie mówi nic, więc 27 lat się zgadza.
- **Flagi.** Dom włącza istniejąca `reported_back`, więc zapisy po M0 mają go od razu. Nowe są dwie: `capsule_slept` (symulacja, po pierwszym śnie) i `kaito_capsule` (ink: Kaito już o kapsule powiedział). Druga niczego nie blokuje, pilnuje tylko, żeby nie mówił dwa razy.
- **Łóżko.** Od `reported_back` przy łóżku jest „Połóż się”: 1,8 m od środka bryły, tylko z wnętrza (`Interactable.from`, ADR-0101). Podpowiedź dostaje istniejąca bryła łóżka (nowy `mechanism` `bed`), więc encji i id nie przybywa. Klawisz idzie własną gałęzią z `return`, bez `openTalk`, i wysyła nowe zdarzenie `BedUsed`; `InteractionStarted` zostaje bez zmian. Aplikacja odpowiada na `BedUsed` oknem czekania w trybie snu, z 8 godzinami na start.
- **Sen.** Komenda `wait` dostaje nieobowiązkowe `rest`. Symulacja podnosi wtedy `capsule_slept`, przesuwa zegar jak dziś i dopisuje `rest` do `TimeSkipped`. Autozapis bierze z tego nowy powód `rest`, bez limitu 60 s, i zapisuje w pierwszym kroku po zamknięciu okna. Przy wyłączonym autozapisie sen nie zapisuje i okno mówi o tym wprost.

**Rzeczy.** Każde pole ma najwyżej jedną rzecz, wygrywa pierwszy pasujący wiersz. „U siebie” znaczy: `capsule_slept` albo `seen:act3_epilogue` (`any` w `Presence`). Wyjątek po epilogu wynika z ink: fiolka już „stoi u ciebie na półce”, więc cały pokój jest wtedy jej, także bez snu.

| Pole | Warunek | Rzecz | Skąd |
|---|---|---|---|
| zlew | `ending:kagami`, `seen:act3_epilogue` | kwiaty wrzucone do zlewu, wystają ponad blat | `m3-zrodlo.ink:216`; zlew to dopisek |
| półeczka | u siebie, `ending:kagami` | otwarte białe etui | `m3-lustro.ink:220`; miejsce to dopisek |
| | u siebie, `ending:seki`, `ending:street` albo `ending:hebi` | fiolka z modułem | `m3-lustro.ink:143`, `m3-zrodlo.ink:241` |
| | u siebie, `ending:aya`, `ending:street` albo `ending:hebi` | folia po chipie z imieniem AYA | `m3-lustro.ink:92`; że ją zachowała, to dopisek |
| półeczka, obok | u siebie | półeczka i słoik: trzy odłamki szyby, zwinięty kabel | `m3-echo.ink:99`; półeczka i to, że oddał je Mori, to dopisek |
| ściana, kartka | u siebie, `ending:aya` | SEKI skreślone, pod spodem AYA | `m3-echo.ink:153`; kartka to dopisek |
| | u siebie | SEKI markerem | `m0.ink:59`; jak wyżej |
| ściana, obok | u siebie, `ending:seki` | kopia skanu, prostokąt za uchem przekreślony | `m3-echo.ink:117,171`; kopia to dopisek |
| | u siebie, `mori_module` | kopia skanu z prostokątem za uchem | `m3-echo.ink:117`; jak wyżej |
| wieszak | u siebie | krótki, postrzępiony kawałek pasa | `m3-echo.ink:99`; że oddał go Mori, i wieszak to dopisek |
| skrzynia | u siebie | barowa ścierka, pudełko po nabojach, szczotka do lufy | `m0.ink:71,74`; szczotka to dopisek |
| blat | u siebie | gaza, nożyczki, kubek po kawie | szwy na karku, `m3-echo.ink:98`; reszta to dopisek |
| blat, przy ścianie | `seen:act3_epilogue`, `ending:street` albo `ending:hebi` | puszka herbaty od Ume | „nalewa herbaty” (`m3-zrodlo.ink:227`, po hebi); że dała puszkę, to dopisek |
| łóżko | u siebie | koc i poduszka, niepościelone | dopisek |

- **Pokój cudzy i jej.** Dopóki pokój nie jest jej, sześć pól (zlew, blat, skrzynia, łóżko, wieszak, kąt przy drzwiach) ma dzisiejsze rzeczy lokatora, a półeczka i ściana są puste. Potem kąt jest pusty, a zlew czeka na kwiaty. Regulamin wynajmu i drzwi zostają bez zmian. Półeczka (0,60 × 0,16 m, na 1,25 m) wisi na wschodniej ścianie nad skrzynią, nowej bryły nie potrzebuje. Dopiski zatwierdza kurator.
- **Wymiana.** Zatwierdzenie snu zasłania ekran pełną czernią. Pod nią idzie komenda, pokój bierze stan z flag od razu, tą samą drogą co po wczytaniu, i rysuje się jedna klatka. Potem czerń schodzi w 0,6 s. Stan po śnie i po wczytaniu zapisu `rest` jest więc ten sam. Poza snem obowiązuje reguła z `pokoje.md`. Rzeczy jednego pokoju tworzą jedną siatkę, a kapsuła stoi ponad 250 m od kliniki i Koi.
- **Skąd gracz wie.** Mówi mu to Kaito. Mapa miasta, minimapa i kiosk metra piszą „Pokój kapsułowy na wynajem”, a od `reported_back` „Twoja kapsuła”. Na mapie wypieczony jest klucz i położenie, więc wystarczy podmienić jeden klucz w `ui.map.labels`; koszt to jedno przeliczenie indeksu mapy. Toastu ani znacznika nie ma.
- **Pościg.** Drzwi zostają otwarte. Łóżko korzysta z `waitBlock`, więc odmawia w walce, przy ostrzeżeniu gangu, alarmie, oddziale Tessen i każdym poziomie poszukiwania, także gdy patrol już tylko szuka. Autozapis z wejścia działa jak dziś.

## Teksty PL i EN
| Gdzie | PL | EN |
|---|---|---|
| Kaito, po „Nie tylko ja się tobą interesuję.” | Więc nie śpij byle gdzie. Jezuicka 14, parter, naprzeciw Wieży Trynitarskiej. Kapsuła opłacona z góry, nikt nie pyta o nazwisko. Poprzedni lokator wyniósł się rano i zostawił śmieci. Żywa jesteś mi więcej warta. | So don't sleep just anywhere. 14 Jezuicka, ground floor, across from Trynitarska Tower. A capsule, paid up front, no names asked. The last tenant cleared out this morning and left his trash. You're worth more to me alive. |
| Kaito, starsze zapisy, raz, po linijkach powitania | Kapsuła na Jezuickiej 14, parter. Opłacona z góry i twoja. | The capsule at 14 Jezuicka, ground floor. Paid up front, and it's yours. |
| dalej, gdy pokój nie jest jeszcze jej | Poprzedni lokator zostawił śmieci, wyrzuć je. | The last tenant left his trash, so toss it. |
| mapa, minimapa, metro (jest: `metro.near.hideout`) | Twoja kapsuła | Your capsule room |
| podpowiedź, nagłówek, przycisk | Połóż się / Sen / Śpij | Lie down / Sleep / Sleep |
| suwak (czytnik) | Ile godzin spać | Hours to sleep |
| koniec | Obudzisz się o {time}, dzień {day} | You will wake up at {time}, day {day} |
| klawisze | ← → godziny · Enter: sen · Esc zamyka | ← → hours · Enter sleeps · Esc closes |
| wyłączony autozapis | Autozapis wyłączony, sen nie zapisze gry. | Autosave is off, sleeping won't save the game. |
| odmowa (powód jak przy czekaniu) | Teraz nie zaśniesz | You cannot sleep now |

## Zapis i złoty hash
`SAVE_SCHEMA_VERSION` zostaje 70, bo dochodzą dwa napisy na liście flag. Złoty hash zostaje: test determinizmu nie wysyła `wait`, a bez `rest` komenda działa jak dziś. To wniosek z lektury, przebiegu nie robiono.

## Podział na PR-y
Całość po PR 3 z `pokoje.md`. Kaito i nazwy wchodzą na końcu, żeby main nie obiecywał domu, w którym nic nie działa.
1. **Modele, M** (Rendering): ok. 14 kształtów w pliku `glb` z `pokoje.md` PR 2, do 3000 trójkątów na stan.
2. **Rzeczy, S** (Simulation: wiersze, sześć zestawów z `CAPSULE_DETAIL` do reguł; Rendering, Infra: kilka pól w siatce pokoju, wymiana na żądanie; karta i inwentarz `tools/rooms` dla każdego stanu). Po PR 1. Bez `capsule_slept` pokój wygląda jak dziś, poza zapisami po epilogu.
3. **Łóżko i sen, M** (Architekt: `BedUsed`, `rest` w `wait` i `TimeSkipped`, nota w ADR-0063; Simulation: `mechanism`, warunek flagi w `Interactable`, gałąź klawisza; UI: tryb snu i czerń; Infra: `WaitController`, powód `rest`). Po PR 2. **Leczenie** wchodzi tu osobnym commitem, jeśli użytkownik się zgodzi.
4. **Kaito i nazwy, S** (Narrative: ink PL i EN; Infra: mapa, minimapa, metro). Po PR 3.

## Przyjęcie
- **Ink:** wypłata ustawia `reported_back` i `kaito_capsule`; zapis po M0 słyszy kwestię raz, a pierwszą linijką zostaje „Hebi znowu wystawili ludzi…” (`narrative-runtime.test.ts:164`); po epilogu bez zdania o śmieciach; PL i EN tak samo.
- **Łóżko, cała sesja:** klawisz otwiera okno, 8 h przesuwa zegar o 8 h, po zamknięciu `dialogueActive` jest `false` i podpowiedź wraca. 1,79 i 1,81 m; bez `reported_back` i zza ściany brak podpowiedzi; liczba i id encji kafla jak przed zmianą; bryła łóżka zostaje na minimapie i w wypieku mapy.
- **Sen i zapis:** anulowanie i każda z sześciu odmów nie ustawiają nic; poszukiwanie 0 i 1; drugi Enter pod czernią nie śpi drugi raz. Sen 10 s po wejściu daje drugi zapis, z nową godziną; przy wyłączonym autozapisie żadnego i jest zdanie w oknie; zwykłe czekanie w tym pokoju nie ustawia flagi i nie zapisuje. Pod czernią stan jest nowy, zanim zacznie schodzić; po śnie i po wczytaniu zapisu `rest` te same rzeczy. Leczenie, jeśli będzie: 5 i 6 h.
- **Teksty i nazwy:** w trybie snu żaden widoczny ani czytany napis okna nie pochodzi z czekania; trzy miejsca z nazwą przed `reported_back`, po nim i po powrocie do nowej gry.
- **Rzeczy:** każdy układ użytych flag daje najwyżej jedną rzecz na pole; każdy wiersz z warunkiem i bez; akt II bez snu to nadal cudzy pokój, epilog bez snu to pokój jej, bez rzeczy lokatora; podparcie do 5 mm, zero przecięć, przejście drzwi wolne.
- **Widoczność:** co najmniej 70% punktów każdej nowej rzeczy widać od drzwi i sprzed łóżka (promienie do trójkątów `room-props.glb`). **Zagęszczenie (§14):** co najmniej dwa skupiska i 75% drobiazgu w skupiskach, osobno dla pokoju cudzego, po nocy i dla każdego zakończenia.
- **Mutacje:** promień ×0,5 i ×3, 8 h ×0,5 i ×3, `openTalk` w gałęzi łóżka, brak warunku flagi, `capsule_slept` przy zwykłym czekaniu, `rest` pod limitem 60 s, wymiana bez czerni, zamiana wierszy. **Zrzuty** od drzwi i sprzed łóżka: cudzy, po nocy, trzy warianty półeczki, skan, AYA, kwiaty, herbata; high i low.

## Czego nie robimy
- **Skrytki w skrzyni:** pojemniki gubią stan przedmiotu (`core/src/items/loot.ts:301`), więc wymaga nowego schematu zapisu, okna w dwie strony i zmiany numeru w złotym hashu (L), a torba ma 24–36 pól i skupy w mieście. Zostaje długiem w `docs/pomieszczenia/capsule.md`, wracamy, gdy graczowi zacznie brakować miejsca. Nie robimy też szafy (ubranie zmienia się w menu postaci; wraca ze strojami z generatora, ADR-0132 E10–E12), czynszu i długu za kapsułę, meblowania, gości, okna, szybkiej podróży, zamykania drzwi przed pościgiem, śladu po wyborze z aktu III.

## Ryzyka
- **Bez leczenia** łóżko daje klimat, zmianę pokoju i pewny zapis. Poza tym robi to samo co „Czekaj”. **Minimapa:** `app/src/minimap.ts:51` pomija bryły z `mechanism`, więc `bed` trzeba tam przepuścić. Rysunek półeczki sprawdzono tylko promieniami, bez zrzutu. Zapis w fazie szukania zostawia ją w ślepym zaułku, jak dziś.

## Krytyka
- Dwóch krytyków, 20 uwag, każda sprawdzona w kodzie. **Wdrożone:** własna gałąź klawisza bez `openTalk`; `reported_back` zamiast `capsule_key`; leczenie w PR z łóżkiem i jawny skutek jego braku; ślad po `mori_module` i po `ending:seki`, herbata po epilogu dla street i hebi; imię na kartce w głębi, regulamin bez zmian; koniec z długiem; rzeczy fabularne dopiero u siebie, z wyjątkiem po epilogu; czerń i ten sam stan po śnie i po wczytaniu; neutralna kwestia dla starszych zapisów; pełne teksty okna; warunek autozapisu w celu i w oknie; „Twoja kapsuła” także na mapie miasta; kawałek pasa; skrytka przeniesiona; kolejność PR-ów; próg 75% z §14.
- **Półka regału odpada**, wchodzi półeczka na wschodniej ścianie (pomysł krytyka). Własny pomiar na `room-props.glb`, oko na 1,6 m: od drzwi widać 2 z 18 punktów, sprzed łóżka 2–6, prześwit 0,26 m. Półeczka nad skrzynią, wieko skrzyni i blat mają 18 z 18 z pięciu miejsc. Dno zlewu ma 9 z 18, stąd kwiaty ponad blatem. **Zmienione:** zamiast ustawiać flagę snu osobną komendą robi to `rest` w `wait`, więc flaga, zapis i wymiana mają jeden znacznik. **Odrzucone:** potrącenie za kapsułę (nowy koszt bez powodu w decyzji); kwestia Kaito jako pierwsza linijka `after` (psuje test); ślad po wyborze z aktu III (trzy modele więcej, a każde zakończenie ma już ślad po epilogu).

## Do użytkownika
1. **Dom od Kaito po pierwszej wypłacie, za darmo?** To nowy fakt w fabule: Kaito daje adres i płaci z góry, bo żywa Seki jest mu więcej warta. Rekomendacja: tak, bez potrącenia i bez czynszu.
2. **Czy sen leczy?** Rekomendacja: tak, od 6 godzin do pełna. Dziś zdrowie wraca z apteczek i jedzenia. Bez leczenia łóżko daje klimat, zmianę pokoju i zapis, a czas przesuwa też zwykłe „Czekaj”.
3. **Sen przesuwa zegar o 1–24 godziny i od razu robi autozapis?** Zapis idzie do slotu autozapisu, także tuż po zapisie z wejścia. Przy wyłączonym autozapisie sen nie zapisuje, a okno o tym mówi. Rekomendacja: tak.
4. **Rzeczy poprzedniego lokatora znikają dopiero po pierwszej nocy?** Ekran na chwilę gaśnie i Seki budzi się u siebie. Rekomendacja: tak, bo gracz widzi wtedy, że zmienił to sam.
