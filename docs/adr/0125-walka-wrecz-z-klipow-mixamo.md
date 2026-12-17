# ADR-0125: Walka wręcz z klipów Mixamo (pięści na slocie 3)

Status: Przyjęty (16.12, etap 1). Dotyczy ADR-0019 (broń biała, blok, parowanie), ADR-0015 (sloty broni), ADR-0090 (klipy Mixamo, narzędzie `tools/animations`). Decyzja użytkownika z 16.12 w `docs/decyzje.md`.

## Kontekst
- Użytkownik dał 19 klipów walki Mixamo (`/root/mixamo/combat`, poza repo) i prosi: walka wręcz z tych animacji, domyślnie na trzecim slocie broni, dopóki Seki nie znajdzie i nie założy broni białej; pozostałe klipy dopasować do istniejących zdarzeń albo utworzyć brakujące. Dopisek: „Fight Idle” jako postawa bojowa („immersja”).
- Dziś pusty slot 3 jest pomijany (klawisz 3 i kółko myszy nic nie robią), a ADR-0019 zna tylko pałkę i ostrze: combo trzech ciosów, blok i parowanie na przycisku celowania, ogłuszenie trafieniem. Rig gra zamach proceduralnie, trafienie gra klip „hit reaction” (ADR-0090 p. 5).
- Licencja Mixamo (ADR-0090): w repo tylko dane przeniesione na nasz szkielet, nigdy FBX.

## Decyzja
1. **Pięści to broń bez przedmiotu.** `WeaponId`, `WeaponClass` i `WeaponLook` dostają `fists` (katalog w `core`, nazwa i opis w i18n, ikona `fist`). Pięści nie mają instancji, ceny ani łupu: `syncPlayerWeapon` daje statystyki pięści, gdy aktywny jest slot `melee` bez broni. Klawisz 3 i kółko myszy zawsze sięgają slotu 3. Założona pałka albo ostrze zastępuje pięści, zdjęta oddaje je z powrotem. Zapis bez zmiany: slot 3 dalej trzyma `null`.
2. **Cios lekki i mocny bez nowego wejścia.** Combo pięści (ten sam `meleeSystem` co ADR-0019): dwa lekkie proste (×1, zamach 0,12 s, ogłuszenie 0,3 s) i mocny sierpowy na koniec (×1,8, zamach 0,3 s, ogłuszenie 0,7 s). Obrażenia 14, zasięg 1,5 m, łuk 0,8 rad. Osobny przycisk ciężkiego ciosu zmieniałby `InputFrame` (kontrakt), więc idzie do etapu 3, jeśli użytkownik go zechce.
3. **Garda pięściami** na przycisku celowania jak w ADR-0019: cios wręcz ×0,4 (pałka ×0,25), kula ×1 (ręce nie zatrzymują kul), chód ×0,6, parowanie w 0,15 s, ogłuszenie sparowanego 0,9 s.
3a. **Pięści neutralne do pierwszego ciosu (decyzja użytkownika 16.12).** Podniesione pięści nie są dobytą bronią dla przebrania (`forbiddenAct`), ostrzeżenia gangu na jego terenie, świadka z telefonem (zastraszenie celem) ani technika Tessenu. Od ciosu działają w tych systemach jak broń biała przez `FIST_COMBAT_TIME` = 15 s od ostatniego ciosu (propozycja użytkownika 17.12; `Combatant.fistFight`, ustawiane przy zamachu gracza, każdy cios odnawia), potem znów są neutralne; opuszczenie pięści albo zmiana broni kończy walkę od razu. Jedno miejsce decyzji: `weaponShown` w `player-weapon.ts`. Postawa w rendererze idzie za walką: w walce (okno po ciosie, garda, zamach) Seki stoi w „Fight Idle” z pięściami w górze, neutralna ma ręce opuszczone (`render-sync` wysyła rigowi pięści jako broń dobytą albo schowaną; cios podnosi je od razu). Stan jest przejściowy: wczytana gra startuje z pięściami neutralnymi. Garda pięściami nie spotyka kul (`guardOutcome`: `block.projectile >= 1` to brak bloku), więc nie ma efektu bloku ani odbicia kul implantem Tsubame.
4. **Import.** Klipy walki to wpisy sekcji `body` w `tools/animations/manifest.json` (`combat/<plik>.fbx`), importowane z `--only <nazwy>`: narzędzie przepisuje tylko je, a pozostałe klipy zostają w tablicy co do znaku (paczek z poprzednich importów nie ma w kontenerze). Tablica `body-clips.generated.ts` rośnie o ok. 63 KB (etap 1, pięć klipów).
5. **Renderer (`clips/fist-clips.ts`).** `rig.fists` (aktywny slot 3 bez broni w wyglądzie). Postać Mixamo stoi bokiem (tułów ok. 60° od przeciwnika), więc każdy klip obracam wokół pionu tak, by głowa patrzyła średnio w +Z postaci. Z dobytymi pięściami postać stoi w „Fight Idle”; nad nią garda („Body Block” w klatce, w której obie pięści są najwyżej) z wagą `rig.guard`, nad nią cios. Cios ląduje, gdy kończy się zamach symulacji: zamach gra 0,35 s klipu przed klatką, w której pięść sięga najdalej, reszta ciosu 0,5 s po niej. Stojąc, postawa bierze też nogi; w ruchu nogi zostają z klipów chodu, a postawa trzyma górną część ciała. Proceduralny skręt tułowia przy zamachu broni białej nie działa przy pięściach.
6. **Trafienie u celu.** Trafienie, które przyszło z ogłuszeniem (cios bez gardy), gra „Taking Punch” (1,75 s klipu od 0,25 s, wygaszane w ostatnich 0,5 s) zamiast krótkiego „hit reaction”: głowa i tułów odchylają się w tył.

### Klip → zdarzenie
| Klip | Zdarzenie | Etap |
|---|---|---|
| Fight Idle | postawa z dobytymi pięściami | 1 |
| Punching | prosty, ciosy 1 i 2 combo (`MeleeSwing`, strike 0–1) | 1 |
| Cross Punch | sierpowy, cios 3 combo (strike 2) | 1 |
| Body Block | garda pięściami (`guard`) | 1 |
| Taking Punch | trafienie ciosem bez gardy (`flinch` z `stagger`) | 1 |
| Outward Block | parowanie (`AttackBlocked`, `parried`) | 2 |
| Dodging | unik: krok w bok przy gardzie (nowe zdarzenie `Dodged`) | 3 |
| Receive Uppercut To The Face | trafienie ciosem kończącym (strike 2) | 2 |
| Knocked Out, Getting Up | ogłuszenie sparowanego i powalenie wręcz (`Staggered` ≥ 0,9 s), wstawanie | 2 |
| Boxing, Fist Fight A | ciosy NPC bez broni (bijatyka, nowy typ wroga) | 3 |
| Knee Jabs To Uppercut | kombinacja: ciężki cios z przytrzymania (nowe wejście, kontrakt) | 3 |
| Knee Kick Lead, Roundhouse Kick, Flying Kick | kopnięcie: cios w biegu i z doskoku | 3 |
| Stealth Assassination | obezwładnienie od tyłu (`takedown`, dziś proceduralne) | 2 |
| Taunt | prowokacja NPC przed bijatyką | 3 |
| Pivot | obrót w gardzie (pięści, obrót w miejscu) | 2 |

### Etapy (każdy osobnym PR-em, ok. 80 tur)
- **Etap 1 (ten):** import, pięści na slocie 3, prosty i sierpowy, garda, trafienie u celu, postawa.
- **Etap 2:** parowanie, trafienie ciosem kończącym, powalenie i wstawanie, obezwładnienie z klipu, obrót w gardzie, widok z pierwszej osoby (pięści w kadrze FPP).
- **Etap 3:** NPC bez broni (bijatyka, prowokacja), kopnięcia, unik, ciężki cios z przytrzymania (zmiana `InputFrame` po decyzji Architekta).

## Konsekwencje
- Kółko myszy z samym pistoletem przełącza teraz między pistoletem a pięściami (wcześniej nic). Testy `weapon-system` opisują nowe zachowanie.
- `WeaponLook` w `AppearanceDescriptor` i `ShotFired` może przyjąć `fists` (typ szerszy, pola i granice bez zmian); wygląd gracza z pustym slotem 3 dalej ma `melee: null`, renderer sam rozpoznaje pięści.
- Złoty hash podłogi (`determinism.test.ts`) nie zmienia się: skrypt ma pałkę w slocie 3. Skrypt miasta wybiera slot 3 bez broni, ale nie ma złotego hasha.
- W FPP pięści jeszcze nie są widoczne w kadrze (etap 3 po przesunięciu z 16.12): w domyślnym FPP cios słychać, ale nie widać. Zgłoszenie 17.12 („nie działa w grze”): w TPP rig gracza brał pięści za pustą rękę (`emptyHand`), więc klipy walki miały wagę 0; poprawione w `CharacterKit.holdInView`.
