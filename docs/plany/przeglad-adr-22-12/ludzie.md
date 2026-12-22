# Ludzie, dialogi, postacie: ADR 0101, 0102, 0124, 0081, 0060, 0076, 0132, 0086

Stan kodu: /home/user/SpinalTap @ 1429e6f0 (zawiera 89ce3401). Tylko odczyt, bez uruchamiania gry i testów.
Liczby oznaczone „propozycja” nie są zmierzone; do zatwierdzenia albo pomiaru.

## Wniosek dla całego obszaru

1. Trzy ADR-y (0060 etap 4, 0081, 0101 etap 2c) opisują to samo z trzech stron: miasto ma reagować na Seki słowami. Żaden nie ruszył, bo 0060 czeka na syntezę mowy, a 0081 na duży symulator 1200 osób.
   Mechanizm już jest: storylety metra (`packages/core/src/world/metro-scene.ts`, 38 scenek, reguły na faktach: akt, flagi, reputacja, poziom poszukiwania, pogoda, godzina) i odzywki strażników jako napis (`packages/app/src/presenters/contract-intel.ts`).
   Propozycja: jeden nowy ADR „Miasto o niej mówi”, sam tekst, bez głosów i bez 1200 osób.
2. 0124 i 0102 są praktycznie skończone, do archiwum.
3. 0076 został przejęty przez 0132. 0132 potrzebuje krótszej drogi do pierwszej postaci w grze.
4. 0086 stoi na plikach, które musi pobrać człowiek. Własny Blender usuwa ten bloker.

## Pomysł: ulica nadaje jej imię

Fabuła: bohaterka nie pamięta imienia, Kaito nazywa ją Seki Senshi, bo „ulica nie lubi pustych miejsc” (`packages/narrative/ink/pl/m0.ink:58-61`), a w akcie I może odzyskać imię Aya (`m3-echo.ink:154`, `set_alias("Aya")`). Kagami skupuje wspomnienia.

- Ulica nadaje jej przydomek z tego, co gracz naprawdę zrobił i co ktoś widział. Przydomek mówią przechodnie, sprzedawcy, pasażerowie metra i radio. `alias` zostaje imieniem dla bliskich (Kaito, Oyaji, Hana), przydomek jest dla obcych.
- Przydomków jest 6 (propozycja), liczonych jako czysta funkcja z faktów już obecnych w zapisie: przemoc wobec cywilów, zabici Hebi, zlecenia bez alarmu, pomoc ofiarom, kradzieże aut, brak wyraźnego stylu. Gotowe źródło: `styleShares` z ostatnich 50 walk (`packages/core/src/progression/style.ts`): broń, broń biała, hakowanie, skradanie; do tego flagi `killed:` i `down:`, reputacja i poziom poszukiwania. Próg propozycja: styl z udziałem co najmniej 40% przy co najmniej 10 walkach, inaczej przydomek neutralny. Pomoc ofiarom i kradzieże aut: licznika nie sprawdziłem.
- Krok 1: brak nowego pola zapisu, `SAVE_SCHEMA_VERSION` zostaje 69. Zmiana przydomka: najwyżej raz na dobę gry.
- Krok 2 (osobna decyzja): plotka ma świadka. Gracz może go znaleźć i zapłacić, zastraszyć albo zostawić; Kagami może kupić od niego to wspomnienie, a wtedy ulica zapomina czyn, ale Kagami o nim wie. Wymaga migracji zapisu.
- Dlaczego to odróżnia grę: łączy główny wątek (kim jestem) z pętlą sandboxa. Miasto daje jej tożsamość z czynów, fabuła oddaje jej tożsamość z pamięci.

### Wymagania kroku 1 (propozycja gotowa do ADR-u)
- Zaczepka: przechodzień 3–6 m od Seki, przed nią w stożku 120 stopni, Seki pieszo, bez dialogu, walki, pościgu i menu.
- Napis nad mówiącym albo w pasku napisów, czas `max(1 s, znaki/20)` (ADR-0117).
- Najwyżej jedna naraz; przerwa globalna 25 s; ten sam człowiek najwyżej raz na 5 min; ostatnie 6 kwestii nie wraca (okno z metra).
- Ilość na start: 60 kwestii pl i en, czyli 6 przydomków x 6 + 24 ogólnych (pogoda, pora, dzielnica, radio).
- Losowość tylko z ziarna i ticku; logika czysta w `core`, wybór w `app`, więc złoty hash bez zmian. Pamięć zaczepek żyje w sesji i dostaje wpis w `SESSION_PARTS` z planu H1.
- Test przyjęcia: 10 min spaceru deptakiem w teście sesji daje 8–20 zaczepek, 0 podczas walki i dialogu, 0 powtórzeń w oknie 6; ta sama sesja z flagami innego stylu daje inny przydomek; po wczytaniu brak zaczepki z poprzedniej gry.
- Telefon: jeden element napisu; 0 nowych wywołań rysowania, jeśli napis jest w HUD.
- Czekać na H1 (sprzątanie sesji). 

## ADR-0101 Sprzedawcy Alchemii

Zrobione: etap 1 (#954), sklep jako linia rozmowy (#1720). 44 sprzedawców, 19 tys. znaków pl w `sellers.ink`, z tematem „co słychać” i chłodem przy wrogiej reputacji.
Zostaje:
- 9 stojących figur bez rozmowy: 3 stragany (`deptak-stalls.ts:117`), kucharz nocnego wózka (`deptak-night.ts:202`), 2 kioski placu (`front-plaza-cafe.ts:51-54`), barista L2 (`front-rooms.ts:121`), barman i kucharz L3 (`front-l3.ts`). Dodatkowo 3 kioski deptaku (liczba z testu `alchemia-deptak.test.ts:58`); `deptak-stalls.ts` stawia figury tylko za straganami, więc kioski wymagają nowej postaci w okienku. Razem 12 stanowisk.
- Wygląd według branży: pula `vendor` w manifeście jest taka sama jak `civilian`.
- Kwestie przy podejściu: przenieść do „Miasto o niej mówi”.
- Godziny i handel: brak listy.
Propozycje: godziny 10–19 stragany i kioski, 7–22 barista, 17–3 bar i grill L3, 20–4 nocny wózek (sprawdzić z kartą deptaku); poza godzinami roleta i brak NPC. Handel tylko w 2: kwiaciarnia (bukiet do wręczenia Hanie albo Ume, drobna reputacja) i serwis telefonów (towar do ustalenia z istniejących przedmiotów). Plac Litewski zostaje tłem (decyzja 18.12). Figura zamieniona 1:1 na NPC.
Test: rozmowa z każdym z 12; o złej godzinie brak rozmowy; budżet scen `alchemia-tpp` i `alchemia-deptak` bez wzrostu ponad limit z `tools/perf-budgets.json`. Ryzyko: 12 modeli VRoid zamiast figur; figura w dali, NPC od 25 m (propozycja, do pomiaru).

## ADR-0102 Karty lokacji

Karty gotowe: `tools/rooms/test/locations-pending.json` ma puste listy. ADR nie ma kryterium końca.
Dług scen: ok. 170 punktów w ok. 28 kartach, ale spis jest częściowo nieaktualny. Sprawdzone przykłady wpisów „Zostaje”, które są już naprawione w #955: teksty o windzie do Rena (m0.ink:307 mówi o drabinie), haki o magazynie i dźwigu, bark „za myjnię”, telefon Genzō o nabrzeżu.
Najpilniejsze do sprawdzenia: przesmyk na dachu pawilonu. Karta mówi, że gracz nie dojdzie do obozu Rena ani torby. Zaplecze ma w kodzie dalej x 424,5–428,5 (`pavilion.ts:41`), a w rejestrze glitchy nie znalazłem wpisu. Nie wiem, czy blokada nadal występuje i czy rozmowa z Renem jest osiągalna z zasięgu. Test: przejście z głowicy drabiny do Rena i torby fizyką gracza.
Propozycja: zamknąć ADR. Jeden przebieg agenta oznacza punkty nieaktualne, reszta idzie do backlogu w paczkach: (1) blokady i błędy, (2) źródła dźwięku na zewnątrz jednym etapem według `w3-sound-map.ts`, (3) wyjścia postaci (Kurosawa do windy), (4) pomiary ujęć nocnych serią, (5) detal. Najpierw lokacje trasy 2 h; reszta detalu bez terminu.

## ADR-0124 Dialog kwestiami

E1 #1736, E3 #1992 w main. E2 (czas z nagrania, `#voice`) ma sens tylko z głosami. Archiwum, E2 dopisać do ADR-0060. Czas z długości tekstu działa (`line-pace.ts`), więc nic nie blokuje.

## ADR-0060 Głosy i dźwięk

Odłożony 16.12 decyzją użytkownika. Etap 1 w main (#360); `playLine` nie ma wywołań z treści. W kodzie doszły później: emitery pomieszczeń (#942), deszcz i grzmot (#1191, #1212), kroki zależne od statystyk (#1719), pogłos zaułka (`audio-graph.ts:119-122`).
Brak kroków według nawierzchni: tylko `step-concrete-000..004.ogg`, a `packages/engine/src/audio` nie zna nawierzchni.
Skala głosów: 1037 kwestii z mówcą, 68 189 znaków pl i 73 031 en (razem ok. 141 tys. znaków), z tego sprzedawcy 19 tys. pl. Regex po ink, bez napisów warunkowych w środku linii, więc to przybliżenie.
Propozycja podziału:
- A. dźwięk bez głosów: kroki na 4 nawierzchniach (bruk, metal, kałuża, wnętrze) po 4 próbki CC0, wybór według materiału pod stopą; źródła na zewnątrz wspólnie z 0102. Agent robi bez pytań.
- B. zaczepki tekstem: osobny ADR.
- C. synteza mowy: zostaje odłożona. Jeśli wróci, próbka 30 kwestii Kaita i Seki po polsku i odsłuch użytkownika przed resztą. Do czasu decyzji nie robić narzędzi.

## ADR-0081 Mieszkańcy

W kodzie nic: brak `residents`, `ResidentId`, `weekdayOf`. Założenia nieaktualne:
- pogoda jest już w main (`packages/core/src/world/weather.ts`), a tłum chowa się przed deszczem;
- mapa: 43 chunki i 1213 budynków zamiast 20 i 705; stałe 1200 osób to ok. 1,3 na budynek mieszkalny (891), mniej z każdą dzielnicą;
- rejestr z całej mapy kłóci się z kaflami ładowanymi wokół gracza (ADR-0114);
- schemat zapisu 38 to dziś 69.
Koszt jest duży (zapis, złoty hash, miejsce pracy sim), a gracz zobaczy głównie imię.
Propozycja: zamknąć jako zastąpiony. Zostawić dwie rzeczy: (1) imię, zajęcie i jedno zdanie w skanerze, liczone z ziarna, chunka i indeksu jak `residentOf` (`packages/sim/src/world/crowd.ts:137`), bez zapisu; (2) 12 stałych bywalców z ręki (propozycja: 2 na dzielnicę trasy 2 h), z planem dnia według ADR-0091, którzy pamiętają Seki flagą. Dwunastu ludzi, których gracz pozna, daje więcej niż 1200 anonimowych.

## ADR-0076 Modele NPC

W main 34 wpisy obsady, 7 plików VRM. Zostaje: własne pliki postaci (G-546 Kurosawa w bluzie), pula tła, tekstury 512 px (G-585, G-590), tłum z modelami.
Etapy z nowymi plikami przejął ADR-0132. Etap 5 można zrobić od razu: tło 512 px, limit w MiB zamiast w plikach. Liczba: dawcy 6 plików to ok. 260 MiB, plik `kurosawa.vrm` ok. 45 MiB; przy 512 px powierzchnia tekstur spada czterokrotnie, więc dawcy ok. 65 MiB. Limit propozycja: low 100 MiB, medium i high 300 MiB. Test: telefon low, 3 odejścia i powroty nie pobierają pliku ponownie. Dawcy ubrań są też plikami postaci nazwanych, więc potrzebny osobny plik 512 px dla tła albo sprawdzenie zbliżenia dialogu.
Etap 6 (8 na PC, 4 na telefonie w 15–20 m) po podziale CharacterRig (H11) i po pomiarze.

## ADR-0132 Generator postaci

E1 #1879, E2 #1883. W grze nie ma jeszcze żadnej postaci z generatora. Decyzje użytkownika z 19.12 kompletne.
Problemy:
- ok. 7 etapów przed pierwszą postacią widoczną w grze; próg 90% mierzy zgodność ze szkicem agenta, a nie czy postać się podoba;
- goły Mori ma 50 680 trójkątów, w stylu cyberpunk 69 124 (ADR linia 138), wobec celu 10–20 tys.;
- styl `wampiry` ma płaszcz z połami, a gra nie ma płaszczy (decyzja 20.11), gra używa tylko `cyberpunk`;
- CI nie ma Blendera.
Propozycja skrótu: jedna postać jednym stylem przez E3 (widoki), E4 (szkielet i eksport), E6 (kolor) i E7 (w grze), z redukcją trójkątów z K7 dołączoną do E4 oraz z dłońmi i włosami wziętymi z szablonu CC0 zamiast brył zastępczych. Potem ocena użytkownika na zrzutach, dopiero potem K1–K6. E5 (stały krok kości sprężystych, masy ragdolla) osobno, bo plik bez `extras` działa jak dziś (ADR linia 164). Pierwsza postać: Kurosawa w garniturze (zamyka G-546, występuje w akcie I i II), zamiast Moriego. Uwaga: Mori jest pilotem z decyzji użytkownika (pkt 12), więc zmiana pilota wymaga jego zgody.
Budżet propozycja: postać nazwana do 20 tys., tło do 10 tys. trójkątów, najwyżej 4 materiały, plik do 4 MiB. Trójkąty z ADR, reszta do pomiaru.
Test w grze: ładuje się tą samą drogą co VRM, 5 klipów Mixamo bez przenikania > 1 cm (propozycja), usta w dialogu działają.
Wyróżnik: starsi, tędzy, zgarbieni ludzie Lublina, których VRoid nie daje. Zastępuje to odmłodzoną Ume i Sabu (G-515).

## ADR-0086 Ubrania

W main: `vest-plate` i `jacket-techwear`. `GarmentMeshId` ma 4 wartości (`packages/core/src/items/types.ts:79`).
Zostaje: hełm z modelu, kamizelka jako plik, dalsze ubrania (etapy 4–6 ADR-u).
Bloker: pobranie VRM z VRoid Hub wymaga człowieka z kontem; siatka pancerza ma niepotwierdzone pochodzenie.
Propozycja: hełm i kamizelka z własnych skryptów Blendera w repo (`tools/blender`), wspólnie z częściami ubrań ADR-0132 K3. Hełm sztywny na kości głowy, do 1500 trójkątów; kamizelka do 2500, 1 materiał (propozycje). Koniec listy: hełm, kamizelka, jeden drugi krój kurtki; dalsze ubrania tylko przy nowych przedmiotach. Test: każdy wierzchołek ciała z wycinka leży za ubraniem w chodzie, siadzie i celowaniu, jak w etapie 0.
Pobranie z pixiv przestaje być potrzebne. Usunięcie jedynego wpisu NC (kurtka z `docs/assety-nc.md`) dałoby grę bez licencji NC w modelach; opcjonalne.

## Pytania do użytkownika
1. Zaczepki i plotki o Seki jako tekst, bez głosów, z przydomkiem od ulicy: tak czy nie.
2. Porzucić 1200 mieszkańców na rzecz 12 stałych bywalców.
3. Czy pierwszą postacią z generatora może być Kurosawa zamiast Moriego i czy odłożyć styl wampirów.
4. Czy handel w Alchemii rozszerzać o kwiaciarnię i serwis telefonów (rekomendacja: tak, tylko te dwa).

## Niesprawdzone
Czy przesmyk dachu blokuje gracza; liczniki pomocy ofiarom i kradzieży aut w zapisie; które z ok. 170 punktów długu są aktualne (sprawdzone tylko teksty ink); wydajność NPC zamiast figur.
