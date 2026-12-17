# ADR-0125: Walka wręcz z klipów Mixamo (pięści na slocie 3)

Status: Przyjęty (16.12, etap 1; 17.12 etap 2: broń biała; 17.12 etap 3 cz. 1: pięści w FPP, obrót, parowanie). Dotyczy ADR-0019 (broń biała, blok, parowanie), ADR-0015 (sloty broni), ADR-0090 (klipy Mixamo, narzędzie `tools/animations`). Decyzja użytkownika z 16.12 w `docs/decyzje.md`.

## Kontekst
- Użytkownik dał 19 klipów walki Mixamo (`/root/mixamo/combat`, poza repo) i prosi: walka wręcz z tych animacji, domyślnie na trzecim slocie broni, dopóki Seki nie znajdzie i nie założy broni białej; pozostałe klipy dopasować do istniejących zdarzeń albo utworzyć brakujące. Dopisek: „Fight Idle” jako postawa bojowa („immersja”).
- Dziś pusty slot 3 jest pomijany (klawisz 3 i kółko myszy nic nie robią), a ADR-0019 zna tylko pałkę i ostrze: combo trzech ciosów, blok i parowanie na przycisku celowania, ogłuszenie trafieniem. Rig gra zamach proceduralnie, trafienie gra klip „hit reaction” (ADR-0090 p. 5).
- Licencja Mixamo (ADR-0090): w repo tylko dane przeniesione na nasz szkielet, nigdy FBX.

## Decyzja
1. **Pięści to broń bez przedmiotu.** `WeaponId`, `WeaponClass` i `WeaponLook` dostają `fists` (katalog w `core`, nazwa i opis w i18n, ikona `fist`). Pięści nie mają instancji, ceny ani łupu: `syncPlayerWeapon` daje statystyki pięści, gdy aktywny jest slot `melee` bez broni. Klawisz 3 i kółko myszy zawsze sięgają slotu 3. Założona pałka albo ostrze zastępuje pięści, zdjęta oddaje je z powrotem. Zapis bez zmiany: slot 3 dalej trzyma `null`.
2. **Cios lekki i mocny bez nowego wejścia.** Combo pięści (ten sam `meleeSystem` co ADR-0019): dwa lekkie proste (×1, zamach 0,12 s, ogłuszenie 0,3 s) i mocny sierpowy na koniec (×1,8, zamach 0,3 s, ogłuszenie 0,7 s). Obrażenia 14, zasięg 1,5 m, łuk 0,8 rad. Osobny przycisk ciężkiego ciosu zmieniałby `InputFrame` (kontrakt), więc idzie do etapu 4, jeśli użytkownik go zechce.
3. **Garda pięściami** na przycisku celowania jak w ADR-0019: cios wręcz ×0,4 (pałka ×0,25), kula ×1 (ręce nie zatrzymują kul), chód ×0,6, parowanie w 0,15 s, ogłuszenie sparowanego 0,9 s.
3a. **Pięści neutralne do pierwszego ciosu (decyzja użytkownika 16.12).** Podniesione pięści nie są dobytą bronią dla przebrania (`forbiddenAct`), ostrzeżenia gangu na jego terenie, świadka z telefonem (zastraszenie celem) ani technika Tessenu. Od ciosu działają w tych systemach jak broń biała przez `FIST_COMBAT_TIME` = 15 s od ostatniego ciosu (propozycja użytkownika 17.12; `Combatant.fistFight`, ustawiane przy zamachu gracza, każdy cios odnawia), potem znów są neutralne; opuszczenie pięści albo zmiana broni kończy walkę od razu. Jedno miejsce decyzji: `weaponShown` w `player-weapon.ts`. Postawa w rendererze idzie za walką: w walce (okno po ciosie, garda, zamach) Seki stoi w „Fight Idle” z pięściami w górze, neutralna ma ręce opuszczone (`render-sync` wysyła rigowi pięści jako broń dobytą albo schowaną; cios podnosi je od razu). Stan jest przejściowy: wczytana gra startuje z pięściami neutralnymi. Garda pięściami nie spotyka kul (`guardOutcome`: `block.projectile >= 1` to brak bloku), więc nie ma efektu bloku ani odbicia kul implantem Tsubame.
4. **Import.** Klipy walki to wpisy sekcji `body` w `tools/animations/manifest.json` (`combat/<plik>.fbx`), importowane z `--only <nazwy>`: narzędzie przepisuje tylko je, a pozostałe klipy zostają w tablicy co do znaku (paczek z poprzednich importów nie ma w kontenerze). Tablica `body-clips.generated.ts` rośnie o ok. 63 KB (etap 1, pięć klipów).
5. **Renderer (`clips/fist-clips.ts`).** `rig.fists` (aktywny slot 3 bez broni w wyglądzie). Postać Mixamo stoi bokiem (tułów ok. 60° od przeciwnika), więc każdy klip obracam wokół pionu tak, by głowa patrzyła średnio w +Z postaci. Z dobytymi pięściami postać stoi w „Fight Idle”; nad nią garda („Body Block” w klatce, w której obie pięści są najwyżej) z wagą `rig.guard`, nad nią cios. Cios ląduje, gdy kończy się zamach symulacji: zamach gra 0,35 s klipu przed klatką, w której pięść sięga najdalej, reszta ciosu 0,5 s po niej. Stojąc, postawa bierze też nogi; w ruchu nogi zostają z klipów chodu, a postawa trzyma górną część ciała. Proceduralny skręt tułowia przy zamachu broni białej nie działa przy pięściach.
6. **Trafienie u celu.** Trafienie, które przyszło z ogłuszeniem (cios bez gardy), gra „Taking Punch” (1,75 s klipu od 0,25 s, wygaszane w ostatnich 0,5 s) zamiast krótkiego „hit reaction”: głowa i tułów odchylają się w tył.

7. **Broń biała z klipów (etap 2, decyzja użytkownika 16.12).** Pałka i ostrze (`clips/melee-clips.ts`, `poseMelee` obok `poseFists`): postawa z dobytą bronią to „standing idle” z paczki Pro Melee Axe, garda (`rig.guard`) jej „standing block idle”. Ciosy pałki to zamachy tej paczki: w poprzek („standing melee attack horizontal”), od dołu („… backhand”) i z góry na koniec combo („… downward”). Cięcia ostrza są z paczki Pro Sword and Shield: z góry w poprzek („slash”), od dołu z powrotem („slash (3)”) i szerokie cięcie na koniec („slash (5)”), bez lewej ręki (w klipach trzyma tarczę), więc lewa ręka zostaje z postawy. Cios ląduje na końcu zamachu symulacji jak przy pięściach; za klatkę trafienia uznaję tę, w której czubek broni sięga najdalej przed postać. Klipy broni nie są obracane (`fightFrame` bez skrętu): postać patrzy w +Z jak w pliku, a zamachy obracają głowę, więc średni kierunek głowy kłamie. Wyjście z ciosu trwa 0,2 s (klipy kończą zamach daleko z boku). Importowane są tylko okna 1,2 s wokół trafienia (pole `window`), tablica rośnie o ok. 87 KB (8 klipów).
8. **Broń w pięści z klipu.** Importer czyta przy klipach z `"grip": true` knykcie prawej dłoni (palec wskazujący i mały): rękojeść leży wzdłuż ich linii, ostrze w stronę dłoni (`BodyClip.grip`, kierunek w układzie klatki). Renderer obraca broń w ręce o `rig.meleeGrip` (w układzie przedramienia, z wagą klipu), zamiast proceduralnego nachylenia nadgarstka; w powietrzu, na drabinie i po ciosie powalającym zostaje poza proceduralna (ADR-0019). Symulacja bez zmian: `MeleeSwing` (cios, zamach, powrót) wystarcza, złoty hash nie zmienia się. Widok z pierwszej osoby bez zmian (etap 3).
9. **Etap 3, część 1 (17.12): pięści w FPP, obrót w gardzie, parowanie.** W walce (pięści dobyte, p. 3a) obie pięści stoją w kadrze FPP: viewmodel stoi między nimi i się nie zamachuje, każda pięść ma własny ruch (`camera/view-fists.ts`, czas z `swingPhase`): cios 1 to lewy prosty, cios 2 prawy prosty, cios 3 prawy sierpowy w poprzek kadru; garda podnosi pięści przed twarz i zbliża je do siebie; ręce z modelu Seki (`FppHands`, `fistHands`). Pięści neutralne wychodzą z kadru jak dotąd. W TPP postać z dobytymi pięściami, która stojąc obraca się szybciej niż 0,5 rad/s, robi obrót na wykrocznej nodze z „Pivot” (`clips/pivot-clips.ts`): odcinek 0–0,85 s okna obraca w prawo, 2,25–3,1 s w lewo, faza idzie z kątem (jeden obrót klipu na 1,75 rad), biodra zostają nad korzeniem. Cios sparowany pięściami (efekt `block` z `parried`) gra „Outward Block” od 0,1 s przed klatką, w której wiodąca ręka jest najdalej z boku, zamiast odruchu trafienia (`rig.parriedAt`); pałka, ostrze i blok bez parowania bez zmian. Symulacja, zapis i złoty hash bez zmian. Tablica klipów rośnie o ok. 22 KB (dwa wpisy z oknami). Na etap 3b zostają: trafienie ciosem kończącym, powalenie i wstawanie, obezwładnienie z klipu, parowanie w kadrze FPP.

### Klip → zdarzenie
| Klip | Zdarzenie | Etap |
|---|---|---|
| Fight Idle | postawa z dobytymi pięściami | 1 |
| Punching | prosty, ciosy 1 i 2 combo (`MeleeSwing`, strike 0–1) | 1 |
| Cross Punch | sierpowy, cios 3 combo (strike 2) | 1 |
| Body Block | garda pięściami (`guard`) | 1 |
| Taking Punch | trafienie ciosem bez gardy (`flinch` z `stagger`) | 1 |
| Outward Block | parowanie (`AttackBlocked`, `parried`) | 3 |
| Dodging | unik: krok w bok przy gardzie (nowe zdarzenie `Dodged`) | 4 |
| Receive Uppercut To The Face | trafienie ciosem kończącym (strike 2) | 3 |
| Knocked Out, Getting Up | ogłuszenie sparowanego i powalenie wręcz (`Staggered` ≥ 0,9 s), wstawanie | 3 |
| Boxing, Fist Fight A | ciosy NPC bez broni (bijatyka, nowy typ wroga) | 4 |
| Knee Jabs To Uppercut | kombinacja: ciężki cios z przytrzymania (nowe wejście, kontrakt) | 4 |
| Knee Kick Lead, Roundhouse Kick, Flying Kick | kopnięcie: cios w biegu i z doskoku | 4 |
| Stealth Assassination | obezwładnienie od tyłu (`takedown`, dziś proceduralne) | 3 |
| Taunt | prowokacja NPC przed bijatyką | 4 |
| Pivot | obrót w gardzie (pięści, obrót w miejscu) | 3 |
| standing idle (Pro Melee Axe) | postawa z dobytą pałką albo ostrzem | 2 |
| standing block idle (Pro Melee Axe) | garda bronią białą (`guard`) | 2 |
| standing melee attack horizontal, backhand, downward | ciosy pałki 1–3 combo (`MeleeSwing`, strike 0–2) | 2 |
| sword and shield slash, slash (3), slash (5) (Pro Sword and Shield) | cięcia ostrza 1–3 combo, bez lewej ręki | 2 |

### Etapy (każdy osobnym PR-em, ok. 80 tur)
- **Etap 1:** import, pięści na slocie 3, prosty i sierpowy, garda, trafienie u celu, postawa.
- **Etap 2 (decyzja 16.12):** broń biała z klipów: postawa i garda z paczki Pro Melee Axe, ciosy pałki z jej zamachów, cięcia ostrza z paczki miecza bez lewej ręki, broń w pięści wzdłuż knykci klipu (p. 7 i 8).
- **Etap 3:** parowanie, trafienie ciosem kończącym, powalenie i wstawanie, obezwładnienie z klipu, obrót w gardzie, widok z pierwszej osoby (pięści w kadrze FPP). Część 1 (p. 9): pięści w FPP, obrót w gardzie, parowanie; reszta w etapie 3b.
- **Etap 4:** NPC bez broni (bijatyka, prowokacja), kopnięcia, unik, ciężki cios z przytrzymania (zmiana `InputFrame` po decyzji Architekta).

## Konsekwencje
- Kółko myszy z samym pistoletem przełącza teraz między pistoletem a pięściami (wcześniej nic). Testy `weapon-system` opisują nowe zachowanie.
- `WeaponLook` w `AppearanceDescriptor` i `ShotFired` może przyjąć `fists` (typ szerszy, pola i granice bez zmian); wygląd gracza z pustym slotem 3 dalej ma `melee: null`, renderer sam rozpoznaje pięści.
- Złoty hash podłogi (`determinism.test.ts`) nie zmienia się: skrypt ma pałkę w slocie 3. Skrypt miasta wybiera slot 3 bez broni, ale nie ma złotego hasha.
- Do etapu 3 (p. 9) pięści nie były widoczne w kadrze FPP: w domyślnym FPP cios było słychać, ale nie widać. Zgłoszenie 17.12 („nie działa w grze”): w TPP rig gracza brał pięści za pustą rękę (`emptyHand`), więc klipy walki miały wagę 0; poprawione w `CharacterKit.holdInView`.
- Etap 2: każda postać z pałką albo ostrzem (także NPC gangów) stoi i uderza z klipów; proceduralne pozy `melee-poses.ts` zostają pod klipami (w powietrzu, na drabinie, w FPP) i dają nachylenie broni, gdy klip nie trzyma jej w pełni.
