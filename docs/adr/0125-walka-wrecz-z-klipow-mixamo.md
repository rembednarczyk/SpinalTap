# ADR-0125: Walka wręcz z klipów Mixamo (pięści na slocie 3)

Status: Przyjęty (16.12), etapy 1–4b1 w main (1 #1768, 2 #1778, 3a #1781 i #1788, 3b i 3c #1799, 4a #1964, 4b1 #1974). Etap 4b2a (obraz nowych ruchów) w main (#2028), 4b2b1 i 4b2c zbudowane (23.12), zostaje 4b2b2. Dotyczy ADR-0019 (broń biała, blok, parowanie), ADR-0015 (sloty broni), ADR-0090 (klipy Mixamo, narzędzie `tools/animations`). Decyzja użytkownika z 16.12 w `docs/decyzje.md`. Plan reszty: „Dane do budowy (22.12)”.

## Kontekst
- Użytkownik dał 19 klipów walki Mixamo (`/root/mixamo/combat`, poza repo) i prosi: walka wręcz z tych animacji, domyślnie na trzecim slocie broni, dopóki Seki nie znajdzie i nie założy broni białej; pozostałe klipy dopasować do istniejących zdarzeń albo utworzyć brakujące. Dopisek: „Fight Idle” jako postawa bojowa („immersja”).
- Dziś pusty slot 3 jest pomijany (klawisz 3 i kółko myszy nic nie robią), a ADR-0019 zna tylko pałkę i ostrze: combo trzech ciosów, blok i parowanie na przycisku celowania, ogłuszenie trafieniem. Rig gra zamach proceduralnie, trafienie gra klip „hit reaction” (ADR-0090 p. 5).
- Licencja Mixamo (ADR-0090): w repo tylko dane przeniesione na nasz szkielet, nigdy FBX.

## Decyzja
1. **Pięści to broń bez przedmiotu.** `WeaponId`, `WeaponClass` i `WeaponLook` dostają `fists` (katalog w `core`, nazwa i opis w i18n, ikona `fist`). Pięści nie mają instancji, ceny ani łupu: `syncPlayerWeapon` daje statystyki pięści, gdy aktywny jest slot `melee` bez broni. Klawisz 3 i kółko myszy zawsze sięgają slotu 3. Założona pałka albo ostrze zastępuje pięści, zdjęta oddaje je z powrotem. Zapis bez zmiany: slot 3 dalej trzyma `null`.
2. **Cios lekki i mocny bez nowego wejścia.** Combo pięści (ten sam `meleeSystem` co ADR-0019): dwa lekkie proste (×1, zamach 0,12 s, ogłuszenie 0,3 s) i mocny sierpowy na koniec (×1,8, zamach 0,3 s, ogłuszenie 0,7 s). Obrażenia 14, zasięg 1,5 m, łuk 0,8 rad. Osobny przycisk ciężkiego ciosu zmieniałby `InputFrame` (kontrakt), więc idzie do etapu 4, jeśli użytkownik go zechce.
3. **Garda pięściami** na przycisku celowania jak w ADR-0019: cios wręcz ×0,4 (pałka ×0,25), kula ×1 (ręce nie zatrzymują kul), chód ×0,6, parowanie w 0,15 s, ogłuszenie sparowanego 0,9 s.
3a. **Pięści neutralne do pierwszego ciosu (decyzja użytkownika 16.12).** Podniesione pięści nie są dobytą bronią dla przebrania (`forbiddenAct`), ostrzeżenia gangu na jego terenie, świadka z telefonem (zastraszenie celem) ani technika Tessenu. Od ciosu działają w tych systemach jak broń biała przez `FIST_COMBAT_TIME` = 15 s od ostatniego ciosu (propozycja użytkownika 17.12; `Combatant.fistFight`, ustawiane przy zamachu gracza, każdy cios odnawia), potem znów są neutralne; opuszczenie pięści albo zmiana broni kończy walkę od razu. Jedno miejsce decyzji: `weaponShown` w `player-weapon.ts`. Postawa w rendererze idzie za walką: w walce (okno po ciosie, garda, zamach) Seki stoi w „Fight Idle” z pięściami w górze, neutralna ma ręce opuszczone (`render-sync` wysyła rigowi pięści jako broń dobytą albo schowaną; cios podnosi je od razu). Stan jest przejściowy: wczytana gra startuje z pięściami neutralnymi. Garda pięściami nie spotyka kul (`guardOutcome`: `block.projectile >= 1` to brak bloku), więc nie ma efektu bloku ani odbicia kul implantem Tsubame.
4. **Import.** Klipy walki to wpisy sekcji `body` w `tools/animations/manifest.json` (`combat/<plik>.fbx`), importowane z `--only <nazwy>`: narzędzie przepisuje tylko je, a pozostałe klipy zostają w tablicy co do znaku (paczek z poprzednich importów nie ma w kontenerze). Tablica `body-clips.generated.ts` rośnie o ok. 63 KB (etap 1, pięć klipów). Palce każdego klipu (także `walk`, `run` i reszty nóg) idą do osobnej tablicy `finger-clips.generated.ts` (G-2017): zgięcie palców obu dłoni od pozy spoczynkowej w procentach pięści, klucze co tyle klatek, ile pozwala 5° błędu. Nasada kciuka ma osobną wartość, dobraną tak, żeby czubek kciuka modeli gry leżał tak daleko w bok od osi dłoni jak w klipie (`thumbRoot`; samo zgięcie dwóch dalszych stawów tego nie mówi). Paczki z bronią palną palców nie dają (`GUN_PACK`), dłoń jest w nich odprężona; chwyt przedmiotu (`rig.hands.hold`) ma pierwszeństwo przed klipem.
5. **Renderer (`clips/fist-clips.ts`).** `rig.fists` (aktywny slot 3 bez broni w wyglądzie). Postać Mixamo stoi bokiem (tułów ok. 60° od przeciwnika), więc każdy klip obracam wokół pionu tak, by głowa patrzyła średnio w +Z postaci. Z dobytymi pięściami postać stoi w „Fight Idle”; nad nią garda („Body Block” w klatce, w której obie pięści są najwyżej) z wagą `rig.guard`, nad nią cios. Cios ląduje, gdy kończy się zamach symulacji: zamach gra 0,35 s klipu przed klatką, w której pięść sięga najdalej, reszta ciosu 0,5 s po niej. Stojąc, postawa bierze też nogi; w ruchu nogi zostają z klipów chodu, a postawa trzyma górną część ciała. Proceduralny skręt tułowia przy zamachu broni białej nie działa przy pięściach.
6. **Trafienie u celu.** Trafienie, które przyszło z ogłuszeniem (cios bez gardy), gra „Taking Punch” (1,75 s klipu od 0,25 s, wygaszane w ostatnich 0,5 s) zamiast krótkiego „hit reaction”: głowa i tułów odchylają się w tył.

7. **Broń biała z klipów (etap 2, decyzja użytkownika 16.12).** Pałka i ostrze (`clips/melee-clips.ts`, `poseMelee` obok `poseFists`): postawa z dobytą bronią to „standing idle” z paczki Pro Melee Axe, garda (`rig.guard`) jej „standing block idle”. Ciosy pałki to zamachy tej paczki: w poprzek („standing melee attack horizontal”), od dołu („… backhand”) i z góry na koniec combo („… downward”). Cięcia ostrza są z paczki Pro Sword and Shield: z góry w poprzek („slash”), od dołu z powrotem („slash (3)”) i szerokie cięcie na koniec („slash (5)”), bez lewej ręki (w klipach trzyma tarczę), więc lewa ręka zostaje z postawy. Cios ląduje na końcu zamachu symulacji jak przy pięściach; za klatkę trafienia uznaję tę, w której czubek broni sięga najdalej przed postać. Klipy broni nie są obracane (`fightFrame` bez skrętu): postać patrzy w +Z jak w pliku, a zamachy obracają głowę, więc średni kierunek głowy kłamie. Wyjście z ciosu trwa 0,2 s (klipy kończą zamach daleko z boku). Importowane są tylko okna 1,2 s wokół trafienia (pole `window`), tablica rośnie o ok. 87 KB (8 klipów).
8. **Broń w pięści z klipu.** Importer czyta przy klipach z `"grip": true` knykcie prawej dłoni (palec wskazujący i mały): rękojeść leży wzdłuż ich linii, ostrze w stronę dłoni (`BodyClip.grip`, kierunek w układzie klatki). Renderer obraca broń w ręce o `rig.meleeGrip` (w układzie przedramienia, z wagą klipu), zamiast proceduralnego nachylenia nadgarstka; w powietrzu, na drabinie i po ciosie powalającym zostaje poza proceduralna (ADR-0019). Symulacja bez zmian: `MeleeSwing` (cios, zamach, powrót) wystarcza, złoty hash nie zmienia się. Widok z pierwszej osoby bez zmian (etap 3).
9. **Etap 3, część 1 (17.12): pięści w FPP, obrót w gardzie, parowanie.** W walce (pięści dobyte, p. 3a) obie pięści stoją w kadrze FPP: viewmodel stoi między nimi i się nie zamachuje, każda pięść ma własny ruch (`camera/view-fists.ts`, czas z `swingPhase`): cios 1 to lewy prosty, cios 2 prawy prosty, cios 3 prawy sierpowy w poprzek kadru; garda podnosi pięści przed twarz i zbliża je do siebie; ręce z modelu Seki (`FppHands`, `fistHands`). Pięści neutralne wychodzą z kadru jak dotąd. W TPP postać z dobytymi pięściami, która stojąc obraca się szybciej niż 0,5 rad/s, robi obrót na wykrocznej nodze z „Pivot” (`clips/pivot-clips.ts`): odcinek 0–0,85 s okna obraca w prawo, 2,25–3,1 s w lewo, faza idzie z kątem (jeden obrót klipu na 1,75 rad), biodra zostają nad korzeniem. Cios sparowany pięściami (efekt `block` z `parried`) gra „Outward Block” od 0,1 s przed klatką, w której wiodąca ręka jest najdalej z boku, zamiast odruchu trafienia (`rig.parriedAt`); pałka, ostrze i blok bez parowania bez zmian. Symulacja, zapis i złoty hash bez zmian. Tablica klipów rośnie o ok. 22 KB (dwa wpisy z oknami). Na etap 3b zostają: trafienie ciosem kończącym, powalenie i wstawanie, obezwładnienie z klipu, parowanie w kadrze FPP.
10. **Etap 3, część 2 (17.12): cios kończący, powalenie i wstawanie, parowanie w kadrze FPP.** Cios kończący combo przyjęty bez gardy gra „Receive Uppercut To The Face” (od początku, 1,23 s, wygaszany w ostatnich 0,4 s) zamiast „Taking Punch”; renderer poznaje go po ogłuszeniu co najmniej `HEAVY_STAGGER` = 0,6 s (ciosy kończące 0,7–0,8 s, lekkie 0,3–0,45 s), bez zmiany zdarzeń. Powalenie to reguła symulacji: cios bez gardy w NPC ogłuszonego parowaniem (`stunned`) daje ogłuszenie `MELEE_KNOCKDOWN` = 5 s (to samo `Staggered`, cause „hit”), gracza cios nie powala (kamera FPP nie leży). Renderer (`clips/knockdown-clips.ts`, `rig.knockedAt`) gra upadek na plecy z „Knocked Out” (okno 0,6–2,6 s, od klatki ciosu) i wstawanie ze „Stand Up” (klip budzenia, też z pleców, x1,6, by zdążyć w 5 s); „Getting Up” zaczyna na brzuchu, więc nie pasuje do upadku na plecy (zostaje do wstawania po obezwładnieniu, które leży na piersi). Przesunięcie bioder po ziemi do 0,9 m, przy wstawaniu wraca nad korzeń. W FPP sparowany cios wypycha lewe przedramię w bok dłonią na zewnątrz (0,1 s na zewnątrz, do 0,55 s z powrotem, `view-fists.ts`). Złoty hash bez zmian (skrypt podłogi nie bije ogłuszonego parowaniem), zapis bez zmian (`stagger` i `stunned` już są w zapisie). Tablica klipów rośnie o 10,9 KB. Do etapu 3c zostaje obezwładnienie z klipu: „Stealth Assassination” to ruch ofiary (chwyt od tyłu, kolana, upadek na twarz), pasuje do roli `held` chwytu ADR-0075 i do wstawania z „Getting Up” po przebudzeniu, które wymaga, by symulacja dała obudzonemu czas na wstanie.
11. **Etap 3c (17.12): obezwładnienie i wstawanie z klipu.** Cel w chwycie (rola `held` ADR-0075) gra „Stealth Assassination” (`clips/takedown-clips.ts`, okno 1,3–5,8 s) zamiast proceduralnej `heldPose` (usunięta): w chwycie od klatki chwytu szarpie się pochylony (dalej tam i z powrotem po 0,6–1,6 s okna, tak długo, jak gracz wybiera), duszenie i zabicie sprowadzają go na kolana w czasie fazy (1,2 s, Quick Takedown urywa wcześniej, a upadek idzie od klatki na kolanach), po końcu pada na twarz (0,85 s) i w 0,4 s oddaje ciało pozie leżenia ogłuszenia. Do upadku szyja zostaje tam, gdzie u stojącego (na niej leżą ręce gracza z IK), klatka patrzy w +Z (klip obraca tułów w szarpaninie), a pochylenie klipu jest połowiczne, żeby biodra przy trzymanej szyi nie weszły w graczkę; upadek obraca ciało tak, by leżało wzdłuż +Z, biodrami nad korzeniem, jak `prone`. Skręt karku przy zabiciu jak dotąd (0,9 rad od `SNAP`); pozy gracza bez zmian. Obudzony, który leży na piersi, wstaje z „Getting Up” (okno 1,2–6,2 s, od 0,3 s okna, x1,74): z twarzy na czworaki, na kolano i na nogi, biodra z miejsca leżenia wracają nad korzeń, a na końcu stoi zwrócony w +Z. Powalony na plecy (p. 10), a potem ogłuszony, wstaje dalej po swojemu. Symulacja daje obudzonemu czas na wstanie: `wake()` w `body-watch` dodaje komponent `rising` = `WAKE_RISE` = 3 s (w zapisie od v67: `EntitySnapshot.rising`, sekundy do końca), w tym czasie postać jest `incapacitated` (nie widzi, nie słyszy, nie działa, stoi; dalej jest celem kul), potem szuka gracza jak dotąd. Wspólne kładzenie klipu całego ciała (obrót wokół pionu, mieszanie klatek, nałożenie na rig) wyszło z powalenia do `clips/lay-frame.ts`. Zapis: `SAVE_SCHEMA_VERSION` 66 → 67 (na v66 z ADR-0119 E4, PR #1796, scalonym do tej gałęzi), migracja 66 → 67 zmienia tylko wersję (obudzeni ze starszego zapisu stoją), bo gra wczytana w trakcie wstawania ruszała od razu i rozjeżdżała się z zapisaną (sonda weryfikatora, test `save-load-rising`). Złote hashe zmieniają się tylko przez wersję (skrypty nikogo nie budzą; z wersją 66 bez zmian): `determinism` b260047d → 6d2fa43a, `reinforcement-sidestep` seed 21 a1d9ea00 → 3dd20431 i seed 5 9c07eeba → d612a4fb, do zatwierdzenia przez użytkownika. Tablica klipów rośnie o 42,7 KB.

### Klip → zdarzenie
| Klip | Zdarzenie | Etap |
|---|---|---|
| Fight Idle | postawa z dobytymi pięściami | 1 |
| Punching | prosty, ciosy 1 i 2 combo (`MeleeSwing`, strike 0–1) | 1 |
| Cross Punch | sierpowy, cios 3 combo (strike 2) | 1 |
| Body Block | garda pięściami (`guard`) | 1 |
| Taking Punch | trafienie ciosem bez gardy (`flinch` z `stagger`) | 1 |
| Outward Block | parowanie (`AttackBlocked`, `parried`) | 3 |
| Dodging | unik: krok w bok przy gardzie (`Transform.moves.dodge`) | 4b2a |
| Receive Uppercut To The Face | trafienie ciosem kończącym (strike 2) | 3 |
| Knocked Out, Stand Up | ogłuszenie sparowanego i powalenie wręcz (`Staggered` ≥ 0,9 s), wstawanie z pleców | 3 |
| Boxing, Fist Fight A | ciosy NPC bez broni (bijatyka, osiłek Hebi) i strzelca bez amunicji | 4b2b1 |
| Knee Jabs To Uppercut | ciężki cios z przytrzymania (`MeleeSwing.move` = `heavy`) | 4b2a |
| Knee Kick Lead, Roundhouse Kick, Flying Kick | kopnięcie w sprincie, kopnięcie NPC, kopnięcie w powietrzu (`move` = `kick`) | 4b2a |
| Stealth Assassination, Getting Up | obezwładnienie od tyłu (`takedown`, rola `held` chwytu), wstawanie z brzucha po przebudzeniu (`rising`) | 3c |
| Taunt | prowokacja NPC przed bijatyką (w tabeli od 4b2b1, bez użycia) | 4b2b2 |
| Pivot | obrót w gardzie (pięści, obrót w miejscu) | 3 |
| standing idle (Pro Melee Axe) | postawa z dobytą pałką albo ostrzem | 2 |
| standing block idle (Pro Melee Axe) | garda bronią białą (`guard`) | 2 |
| standing melee attack horizontal, backhand, downward | ciosy pałki 1–3 combo (`MeleeSwing`, strike 0–2) | 2 |
| sword and shield slash, slash (3), slash (5) (Pro Sword and Shield) | cięcia ostrza 1–3 combo, bez lewej ręki | 2 |

### Etapy (każdy osobnym PR-em, ok. 80 tur)
- **Etap 1:** import, pięści na slocie 3, prosty i sierpowy, garda, trafienie u celu, postawa.
- **Etap 2 (decyzja 16.12):** broń biała z klipów: postawa i garda z paczki Pro Melee Axe, ciosy pałki z jej zamachów, cięcia ostrza z paczki miecza bez lewej ręki, broń w pięści wzdłuż knykci klipu (p. 7 i 8).
- **Etap 3:** parowanie, trafienie ciosem kończącym, powalenie i wstawanie, obezwładnienie z klipu, obrót w gardzie, widok z pierwszej osoby (pięści w kadrze FPP). Część 1 (p. 9): pięści w FPP, obrót w gardzie, parowanie; część 2 (p. 10): cios kończący, powalenie i wstawanie, parowanie w FPP; część 3c (p. 11): obezwładnienie z klipu i wstawanie z brzucha.
- **Etap 4:** NPC bez broni, kopnięcia, unik, ciężki cios. Reguły w „Etap 4a i 4b1”, reszta w „Dane do budowy (22.12)”.

## Etap 4a i 4b1: reguły w grze
Obie części są w main (#1964, #1974). Obowiązują, dopóki użytkownik nie zgłosi uwag (przegląd ADR-ów 22.12).
1. **Bijatyka NPC (4a).** Typ `hebi_thug` („Osiłek Hebi”, 90 PŻ, broń `fists`) bije tylko pięściami. Ganger z pustym magazynkiem bije pięścią z 1,2 m zamiast stać w przeładowaniu; cios przerywa przeładowanie, które potem rusza od nowa. Cywil nie oddaje, ucieka. Ciosy NPC nie trafiają innych NPC.
2. **Garda NPC (4a).** Walczący pięściami podnosi gardę na zamach graczki z jej zasięgu i nie paruje, bo parowanie szybkich prostych byłoby nie do przejścia.
3. **Jedna ścieżka ciosu.** `MeleeProfile` ma opcjonalne `heavy` i `kick`, `MeleeState.move` mówi, który ruch trwa. Tylko pięści mają te ruchy. Pięści NPC idą przez poziom wroga jak jego broń (G-1844).
4. **Ciężki cios.** Przycisk ciosu trzymany 0,3 s (`HEAVY_HOLD`): po prostym idzie cios ×2,4, zamach 0,45 s, powrót 0,7 s, ogłuszenie 0,8 s. Kolejny cios combo daje tylko nowe wciśnięcie.
5. **Kopnięcie.** Cios rozpoczęty w sprincie albo w powietrzu: ×2, zasięg 1,9 m, zamach 0,3 s, powrót 0,65 s, ogłuszenie 0,8 s. NPC kopie, gdy graczka stoi przed nim w gardzie.
6. **Unik.** Skok przy gardzie z drążkiem w bok: 1,2 m w 0,35 s, przez pierwsze 0,25 s mijają ją ciosy wręcz (kule nie), następny po 0,8 s. Ruch ma zwykłe kolizje.
7. **Wejście i zapis.** `InputFrame` bez zmian: wszystkie ruchy wynikają z istniejących wejść. Zapis v69 trzyma `move`, `hold` i `dodge`.

## Konsekwencje
- Kółko myszy z samym pistoletem przełącza teraz między pistoletem a pięściami (wcześniej nic). Testy `weapon-system` opisują nowe zachowanie.
- `WeaponLook` w `AppearanceDescriptor` i `ShotFired` może przyjąć `fists` (typ szerszy, pola i granice bez zmian); wygląd gracza z pustym slotem 3 dalej ma `melee: null`, renderer sam rozpoznaje pięści.
- Złoty hash podłogi (`determinism.test.ts`) nie zmienia się: skrypt ma pałkę w slocie 3. Skrypt miasta wybiera slot 3 bez broni, ale nie ma złotego hasha.
- Do etapu 3 (p. 9) pięści nie były widoczne w kadrze FPP: w domyślnym FPP cios było słychać, ale nie widać. Zgłoszenie 17.12 („nie działa w grze”): w TPP rig gracza brał pięści za pustą rękę (`emptyHand`), więc klipy walki miały wagę 0; poprawione w `CharacterKit.holdInView`.
- Etap 2: każda postać z pałką albo ostrzem (także NPC gangów) stoi i uderza z klipów; proceduralne pozy `melee-poses.ts` zostają pod klipami (w powietrzu, na drabinie, w FPP) i dają nachylenie broni, gdy klip nie trzyma jej w pełni.

## Etap 4b2a: obraz ruchów (22.12)
Tylko obraz graczki i NPC: symulacja, zapis i złoty hash bez zmian.
1. **Kontrakt.** `MeleeSwing` dostaje opcjonalne `move` (`"heavy"` albo `"kick"`, brak przy ciosie combo), tak samo efekt `melee` w `RenderPort`. `Transform` ma jedno pole złożone `moves` (`BodyMoves`): `dodge` (`t` w sekundach i `side`: 1 w prawo, -1 w lewo od jej zwrotu) i `roll` z ADR-0126, przeniesiony tam z samego typu, więc pól jest 27, tyle co przed etapem. `move` i `dodge` powstają ze stanu, który już jest w zapisie (`MeleeState.move`, `Entity.dodge`).
2. **Klipy** (wycięte do samego ciosu, `tools/animations/manifest.json`): ciężki cios to koniec „Knee Jabs To Uppercut”, kopnięcie graczki ze sprintu „Knee Kick Lead”, kopnięcie z powietrza „Flying Kick”, kopnięcie NPC z miejsca „Roundhouse Kick”, unik „Dodging” (w lewo odbity). `body-clips.generated.ts` rośnie o 31,0 KB (budżet 80 KB).
3. **Chwila trafienia** jest zmierzona z klipu (`MOVE_IMPACT`: kolano, stopa albo pięść najdalej z przodu; w locie bez własnego ruchu bioder pliku, bo skok prowadzi symulacja), a zamach profilu rozciąga klip do niej, więc trafienie wypada w chwili ciosu symulacji (test: do jednej klatki gry, 1/60 s, także przy dłuższym zamachu NPC). Unik jest rozciągnięty na `DODGE_TIME` i ma wagę 0 w chwili jego końca.
4. **Nogi i ręce.** W biegu klip ma tylko nogę kopiącą, druga biegnie dalej, a odchylenie tułowia zostaje w 35%. W uniku stopy rozchodzą się w kroku i wracają, bo sam klip schyla się w miejscu. W bójce zaciśnięte są obie dłonie. Na ziemi niższa stopa zostaje na podłożu (`plant`). Strzelec bez naboi kopie z bronią w rękach.
5. **FPP.** Jej lewa noga (z tego samego modelu co ręce, `fpp-leg.ts`) wchodzi w kadr od dołu tylko na czas kopnięcia, podbródkowy idzie od dołu w górę, unik obniża oko o 16 cm i przechyla je w stronę kroku (przy wyłączonym ruchu kamery nie). Kolano wchodzi z lewego dolnego rogu, najwyżej do ćwierci wysokości kadru: noga jest odwrócona od klipu do środka (43°) i uniesiona (20°), więc udo wychodzi dolną krawędzią, a pod kolanem widać goleń ze skarpetą; zgięcie w kadrze kończy się na 80°, bo dalej skóra stawu składa się w szpic; lewa ręka schodzi kolanu z drogi. Noga kopnięcia z powietrza jest uniesiona o 9° wokół stopy, więc koniec, w którym jest odcięta od figury, zostaje pod kadrem od pionowego telefonu przez 4:3 do 32:9. Nic z tego nie zależy od materiału, noga w spodniach działa tak samo.
6. **Przerwanie.** `Transform.moves.blow` mówi, czy w symulacji trwa cios; `false` kończy jego obraz w figurze i w FPP, cokolwiek go skasowało (rozmowa, sklep, schowanie broni, drabina, chwyt, ogłuszenie, śmierć, potrącenie). Nowa przyczyna w `melee-system` nie wymaga nic po stronie obrazu, tylko wiersza w `melee-blow-ends.test.ts`.
7. **Spódnica.** Spódnica wisi na udach, więc wysokie kopnięcie otwiera ją z przodu i od dołu, niezależnie od sprężyn. Seki ma pod nią szorty (`model-shorts.ts`, pole `shorts` w `models/manifest.json`): trójkąty jej własnych bioder i górnej części ud, 3 mm nad skórą, w materiale spódnicy, zakończone nad jej rąbkiem. Bez nowego pliku, jedno wywołanie rysowania więcej; model bez spódnicy ich nie dostaje.
8. **Odległość przy trafieniu** (pomiar w symulacji, sprint, do powierzchni ciała celu o promieniu 0,38 m; przez zamach przebiega 1,88 m). Kolano sięga 0,59 m przed jej środek, stopa kopnięcia z powietrza 0,95 m. Na granicy zasięgu 1,9 m kolanu brakuje 1,31 m, stopie 0,95 m. Kopnięcie zaczęte 2,5 m od środka celu albo bliżej dochodzi (kolano 0,21 m za powierzchnią), z 3 m brakuje 0,15 m, z 3,5 m 0,65 m. Zasięg bez zmian, decyzja w 4b2b.

## Etap 4b2b1 i 4b2c: ciosy NPC i G-1366 (23.12)
Tylko obraz: symulacja, zapis i złoty hash bez zmian.
1. **Klipy.** `npcJab` („Boxing” 0,1-0,7 s, lewy prosty), `npcHook` („Fist Fight A” 1,233-1,8 s, lewy sierp; na ekranie pięść idzie od prawej na zewnątrz, więc w dzienniku zmian to „zamach”), `taunt` („Taunt” 0,35-2,45 s, 15 kl./s, dla 4b2b2). `body-clips.generated.ts` rośnie o 20,3 KB (budżet 45 KB), palce do 14 933 B po gzip (limit 15 000 B).
2. **Trzeci cios.** Symulacja rzuca NPC tylko ciosy 0 i 1 combo na zmianę, więc renderer liczy ciosy NPC (`Swing.nth`): dwa proste, potem sierp. Kopnięcie się nie liczy. Obrażenia każdego są równe, bo tak liczy je symulacja.
3. **Chwila trafienia** jest mierzona z biodrami i barkiem (`npcImpactOf`), bo NPC robi wypad. Wchodzi w cios w 0,1 s, oddaje go od trafienia do końca powrotu. Niższa stopa stoi na ziemi także po dojściu i w ruchu: biodra klipu schodzą od razu, a nogi dopiero z zatrzymaniem, więc wysokość jest liczona ze stóp, a podskok klipu prostego (7 cm) schodzi na ziemię.
4. **Strzelec bez amunicji** bije lewą pięścią, prawa trzyma broń. NPC w walce celuje cały czas (`aim` = 1), a cios skręca tułów o 52-72 stopnie, więc na czas ciosu broń schodzi do niskiej gotowości i wraca do celu z jego końcem. Przerwane przeładowanie kończy się na ekranie w 0,25 s.
5. **Tłum z daleka** (`crowd-pose`) bez zmian: mieszkańcy tłumu nie biją, a walczący NPC jest zawsze pełną postacią.
6. **G-1366.** Podbródek przyjęty gra tylko, gdy ogłuszenie przyszło z tym trafieniem (pkt 1). Ragdoll kończy powalenie (pkt 3). O klipie śmierci decyduje, jak daleko w powaleniu postać była ostatnio widziana żywa (pkt 4). Pkt 2 (wczytanie) czeka na podbicie wersji zapisu.
7. **Postawy na ziemi (G-2035, G-2051, G-2052, 23.12).** Mężczyźni stoją w klipach zwróconych do przodu, a biodra klipów stania są liczone od pozy stojącej (`hipsFrom: "stand"`). Niższa stopa stoi na ziemi po wszystkich warstwach (`clips/ground.ts`), a klip całego ciała i postawa walki zajmują miejsce klipu stania, zamiast się z nim sumować. Pięściarz stoi bokiem, klatka 39-51 stopni od celu, głowa na nim. Kucając z postawy, biodra idą od jej wysokości do pełnego kucnięcia razem z kucaniem, a różnicę długości nóg biorą kolana (`crouchStance`), więc postać nie podskakuje. Za niską osłoną (ADR-0129) klipy są obrócone tak, że klatka patrzy na osłonę, głowa patrzy przed siebie, biodra są na wysokości pełnego kucnięcia, a stopy leżą płasko na ziemi (`plantFeet`, a `levelToes` zadziera palce w kostce o pochylenie podudzia, bo stopa modelu jest na nim sztywna). Z karabinem klip stania skręca klatkę najwyżej o 0,5 rad ponad skręt chwytu. Cios przerwany ogłuszeniem gaśnie z ostatniej pozy (`cut-blow.ts`): 0,1 s, dłużej tylko, gdy staw szedłby szybciej niż 8,4 m/s (strzelec i kopnięcie do 0,18 s). Tabela ciała po obu PR-ach +16,6 KB, palce 14 975 B po gzip.

## Dane do budowy (22.12)

### Stan na main
- `hebi_thug` jest w `core/src/items/enemies.ts:66` i ma nazwę w skanerze, ale nie stoi nigdzie na mapie. `NpcReaction` to `warn`, `flee`, `reload`, `flank` (`domain-events.ts:328`), bez zaczepki.
- Etap 4b2a jest w main (#2028, 22.12), z kontraktem opisanym niżej.
- Ruchy graczki i kopnięcie NPC mają własny obraz (etap 4b2a wyżej).

### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| 4b2b2 | osiłek w trzech miejscach i zaczepka „Taunt” | M | zrobione (wyżej, p. 7) | `core/src/events`, `sim/src/content/territory-groups.ts`, `sim/src/content/kanal-patrols.ts`, `sim/src/systems/ai`, `app/src/presenters`, `i18n/{pl,en}` |

Klip „Taunt” jest już w tabeli, więc 4b2b2 nie potrzebuje plików źródłowych.

### Wartości
| Wartość | Liczba | Źródło |
|---|---|---|
| kontrakt ruchu | `MeleeSwing.move?: "heavy" \| "kick"`, to samo w efekcie `melee` | przyjęte 22.12, zbudowane w 4b2a |
| kontrakt uniku | `Transform.moves.dodge?: { t, side }`, `t` w sekundach, `side` 1 w prawo, −1 w lewo | jak wyżej, wzór `Transform.moves.roll` |
| uppercut: pięść najdalej | 3,54 s klipu (najdalej w przód, w drodze w górę; najwyżej 3,64 s), okno 3,1–3,74 s | pomiar tabeli klipu w 4b2a |
| kopnięcie w sprincie (Knee Kick Lead) | 0,83 s, okno 0,53–1,4 s | jak wyżej |
| kopnięcie NPC (Roundhouse Kick) | 1,00 s, okno 0,6–1,5 s | jak wyżej |
| kopnięcie w powietrzu (Flying Kick) | 0,43 s, okno 0,13–0,9 s; biodra w pliku lecą 2,1 długości nogi w przód, więc ruch korzenia zdjąć | jak wyżej |
| unik (Dodging) | głowa schodzi o 0,53 długości nogi do 0,87 s; w tabeli klip jednej strony, druga z `mirrorFrame` | jak wyżej |
| Boxing / Fist Fight A | lewa pięść 0,43 s / pięści 1,57 i 2,73 s | jak wyżej |
| przyrost tabeli klipów | 4b2a do 80 KB (wyszło 31 KB), 4b2b razem do 45 KB | 298 B na klatkę; 45 KB to ok. 150 klatek, propozycja bez pomiaru |
| miejsca osiłka | podwórze za myjnią (405; −25), Rynek, stoiska przy Dworcu (801,4; 386,4), po jednym | przyjęte 22.12 |
| zaczepka | raz na walkę, z 2–6 m, 1,5 s, przerywa ją cios; `NpcReaction` dostaje `"taunt"` | przyjęte 22.12, bez pomiaru |
| tekst zaczepki | „No chodź. Bez zabawek.” / „Come on then. No toys.” | propozycja: krótka i mówi, że to walka na pięści |

### Test przyjęcia
- **4b2b1:** cios 1 i 2 osiłka gra „Boxing”, cios 3 „Fist Fight A”, moment trafienia ±1 klatka przy `npcWindup` 0,45 s.
- **4b2b2:** na ziarnach 1–5 w każdym z trzech miejsc stoi dokładnie jeden `hebi_thug` i liczba członków grupy się nie zmienia; w walce pada jedna zaczepka, cios w jej trakcie ją kończy, a poza 2–6 m zaczepki nie ma. Dziś pada: 0 osiłków.
- **4b2c:** cztery testy z karty G-1366 bez punktu o wczytaniu.

### Przypadki brzegowe
- Trafienie, śmierć, chwyt albo wejście do auta w trakcie ruchu: klip gaśnie jak przy zwykłym ciosie, bez pozy zostającej na rigu.
- Wczytanie w trakcie ruchu: `move` i `dodge` są w zapisie, a klip rusza od następnego zdarzenia; unik gra od zapisanego `t`.
- Pauza zatrzymuje klip, bo jego czas liczy zegar gry. Dotyk i pad bez zmian, bo wejścia są te same.
- Osiłek zajmuje miejsce zwykłego członka grupy. Na Rynku nie ma wpisu w `TERRITORY_GROUPS`, stoją tam patrole z `kanal-patrols.ts` (ADR-0048), więc zamiana idzie w tym pliku, na jednym z patrolu.

### Zapis i złoty hash
- 4b2a, 4b2b1 i 4b2c: zapis i hash bez zmian; zmiana oznacza błąd i stop.
- 4b2b2: „raz na walkę” trzyma się pamięci prezentacji agenta, jak odzywki ADR-0089, więc zapis bez zmian. Podłoga testowa nie ma terytoriów, więc hash powinien zostać. Jeśli się ruszy, potrzebna jest zgoda użytkownika.
- G-1366 pkt 2 (wczytanie w powaleniu) wymaga pola w zapisie, więc czeka na najbliższe podbicie wersji (ADR-0135 etap 2).

### Czego nie wiadomo
- Czy kopnięcie w sprincie wygląda dobrze w FPP przy polu widzenia telefonu: zrzuty 4b2a, potem użytkownik w grze.
- Czy osiłek 90 PŻ na Rynku nie jest za trudny na poziomie 1: pomiar w 4b2b2, próg to mediana straty w walce do 60 PŻ na ziarnach 1–5.
- Pojedynek na pięści (gang odpuszcza, gdy graczka pokona osiłka bez broni) to pomysł bez decyzji użytkownika, poza etapami.
