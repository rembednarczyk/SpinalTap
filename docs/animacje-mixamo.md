# Animacje z Mixamo: lista do pobrania

Decyzja użytkownika 12.11: źródłem animacji ruchu jest Mixamo (konto Adobe użytkownika). Zmiana 13.11: plików z Mixamo chwilowo nie będzie, zaczynamy od Quaternius UAL (CC0) i CMU mocap; ta lista zostaje jako spis potrzebnych klipów dla każdego źródła. Pozycja w [backlogu](backlog.md) „Animacje ruchu”, realizacja po mapowaniu, pierwszy priorytet; szczegóły techniczne trafią do ADR-u.

Nazwy to hasła do wyszukania w Mixamo: biblioteka bywa zmieniana, więc jeśli dokładnej nazwy nie ma, bierzemy najbliższy wariant i zapisujemy, co pobrano (plik `tools/animations/manifest.json` przy imporcie). Licencja: animacje wolno używać w grze, nie wolno udostępniać samych plików animacji; przy imporcie sprawdzamy aktualny regulamin Adobe i trzymamy pliki wyłącznie w buildzie gry.

## Gdzie leżą pliki
Wszystkie pobrane animacje (FBX i paczki zip) są na Dysku Google użytkownika, w folderze https://drive.google.com/drive/folders/19eJMIvwtfzkuniHPTWJoTWVk4B0wn6eW (decyzja użytkownika 16.12). Od 01.01.2027 broń leży w podfolderze `weapons` (dawne `rifle`).
Stan 01.01.2027, 111 plików:
- `weapons` (63): `Rifle Put Away`, `Drawing Gun`, pojedyncze klipy karabinu i pistoletu, paczki `Pro Rifle Pack`, `Rifle 8-Way Locomotion Pack`, `Shooter Pack`, `Basic Shooter Pack`, `Pistol_Handgun Locomotion Pack`, `Pro Melee Axe Pack`, `Sword and Shield Pack`, `Pro Sword and Shield Pack`, `Magic Spell Pack` i cztery łuku. 13 nazw leży podwójnie z tym samym rozmiarem (`Crouch To Stand` i 12 klipów `Pistol …`), po połączeniu dawnych `pistol` i `rifle`.
- `combat` (19): ciosy, kopnięcia, bloki, `Knocked Out`, `Getting Up`, `Stealth Assassination`.
- `locomotion ` (7, spacja na końcu nazwy): cztery wspinaczki, `Female Locomotion Pack`, `Female Basic Locomotion Pack`, `Gestures Pack Basic`.
- `car` (6): prowadzenie, wsiadanie, wysiadanie, klakson, potrącenie, wyciągnięcie kierowcy.
- folder główny (16): `Action Adventure Pack (1)`, `Farming Pack`, `Male Drunk Pack`, `Male Injured Pack (1)`, telefon, tablet, palenie, trzy upadki `Death…`, `Hook Punch`, `Jumping Down`, dwa `Stand Up`.
- Łącznik Dysku nie przenosi cudzych plików (próba 01.01: zakres zgody łącznika na to nie pozwala, udostępnienie folderu tego nie zmienia), więc porządek w folderach robi użytkownik.
- W `tools/animations/manifest.json` zostają dawne przedrostki: to nazwy katalogów w `/root/mixamo`, a nie na Dysku. `rifle/…` i `pistol/…` bierze się teraz z `weapons` na Dysku i kładzie lokalnie pod starą nazwą; `Basic Shooter Pack/…` i inne paczki to rozpakowane zipy.
- Pliki nie trafiają do repozytorium (licencja Mixamo); do gita idą tylko tabele generowane przez `tools/animations`.
- Kontener sesji jest tymczasowy: pliki pobiera sesja główna albo agent ogólny (narzędzia Google Drive) do `/root/mixamo/<podfolder>` i stamtąd czyta je `node tools/animations/src/import.ts <katalog>`.
- Agenci budujący nie mają dostępu do Dysku: brakujący klip zgłaszają w raporcie, orkiestrator go pobiera.

## Ustawienia pobierania
- Postać w Mixamo: domyślna **Y Bot** (wszystkie klipy na tym samym szkielecie; retarget na VRM robimy raz u nas).
- **Format:** FBX Binary (.fbx). **Skin:** pierwszy plik „With Skin” (wzorzec szkieletu), wszystkie kolejne „Without Skin”. **Frames per second:** 30. **Keyframe Reduction:** none.
- **In Place:** zaznaczone dla wszystkich klipów chodu i biegu (gra sama przesuwa postać; animacja nie może jej przesuwać).
- Nazwa pliku: grupa_nazwa, np. `ruch_walk_strafe_left.fbx`.

## A. Ruch podstawowy (blend space, stojąco)
1. Idle (2–3 warianty: spokojny, rozglądanie się, przestępowanie z nogi na nogę)
2. Walking (do przodu)
3. Walking Backwards
4. Left Strafe Walking, Right Strafe Walking (w bok)
5. Walking diagonalnie, jeśli są (Walk Forward Left/Right, Walk Backward Left/Right); jeśli nie, mieszamy przód z bokiem
6. Standard Run, Running Backward, Left Strafe, Right Strafe (bieg w bok)
7. Fast Run / Sprint
8. Start Walking, Stop Walking, Run To Stop (przejścia, opcjonalnie)
9. Turn Left 90 / Turn Right 90 (obrót w miejscu), Left Turn / Right Turn w biegu (opcjonalnie)

## B. Kucanie i skradanie (ADR-0069)
1. Stand To Crouch, Crouch To Stand
2. Crouching Idle
3. Crouched Walking (przód), Crouch Walk Back
4. Crouched Sneaking Left / Right albo Crouch Strafe Left / Right (w bok w kucki)
5. Sneaking / Sneak Walk (skradanie na stojąco)
6. Crouch Turn Left / Right (opcjonalnie)

## C. Skok, upadek, drabiny, przeszkody (ADR-0021)
1. Jumping (w miejscu), Running Jump
2. Falling Idle, Falling To Landing / Hard Landing
3. Climbing Ladder, Climbing Up Wall (wejście na krawędź, opcjonalnie)
4. Climbing To Top (zejście z drabiny na górze)
5. Jumping Over / Vault Over Obstacle (opcjonalnie)

## D. Broń palna (ADR-0015, ADR-0019)
Pistolet:
1. Pistol Idle, Pistol Aim (celowanie)
2. Pistol Walk, Pistol Walk Backward, Pistol Strafe (lewo, prawo), Pistol Run
3. Pistol Crouch Idle / Pistol Kneeling Idle, Pistol Crouch Walk (jeśli jest)
4. Shooting (strzał z pistoletu), Reloading (pistolet)
5. Draw Pistol / Holster Pistol (wyciąganie i chowanie)

Karabin:
1. Rifle Idle, Rifle Aiming Idle
2. Rifle Walk, Walking Backwards (rifle), Strafe Left / Right (rifle), Rifle Run
3. Rifle Crouch Walk, Crouching Idle (rifle)
4. Firing Rifle, Reloading (rifle)
5. Draw Rifle / Put Away Rifle

Strzelba (jeśli osobna): Shotgun Idle, Shoot Shotgun, Shotgun Reload.

## E. Walka wręcz i obezwładnienie (ADR-0019, ADR-0075)
1. Punching (2–3 ciosy), Cross Punch, Hook
2. Melee: Stab / Knife Attack, Sword Slash (pod pałkę/ostrze), Kick
3. Block / Blocking, Dodge (unik w bok i do tyłu)
   - Przewrotka (ADR-0126, 17.12): „falling to roll” z `Action Adventure Pack (1)`, wpis `dodgeRoll` przycięty polami `from`/`to` manifestu do 0,1–1,17 s (sam przewrót, bez spadania); alternatywa „standing dive forward” z `Pro Longbow Pack` (szczupak).
4. Hit Reaction (trafienie z przodu, z tyłu), Big Hit / Knocked Down
5. Takedown / chwyt od tyłu: szukać haseł Choke, Grab, Stealth Kill (dwa klipy: atakujący i ofiara, jeśli są w parze)
6. Getting Up (wstawanie po powaleniu)
7. Dying / Death (2 warianty: do przodu i do tyłu); ragdoll zostaje (ADR-0075)

## F. Hakowanie i interakcje
1. Typing (klawiatura stojąco), Texting / Talking On Phone (telefon, ADR telefonu)
2. Button Pushing, Opening A Door / Opening (drzwi), Pick Up / Picking Up Object
3. Looting / Searching (przeszukanie ciała lub skrzynki)
4. Hand Raising / Waving (gest), Pointing
5. Drinking (bar Neon Koi), Eating (opcjonalnie)

## G. Rozmowa i emocje (dialogi, NPC)
1. Talking (3–4 warianty), Arguing, Agreeing / Head Nod Yes, Shaking Head No
2. Thinking, Looking Around, Waiting / Bored
3. Angry Gesture, Laughing, Surprised
4. Sad Idle, Injured Idle / Injured Walk (niski poziom zdrowia)

## H. Tłum i życie miasta (ADR-0040, ADR-0041, ADR-0058 etap 8)
1. Sitting Idle (ławka), Sit Down / Stand Up (siadanie i wstawanie)
   - Pobrane 17.12: `wybudzenie/Stand Up.fbx` (wstawanie z leżenia na plecach, 30 kl./s, 249 klatek) jako `standUp`, przycięte do 6,5 s (`"until"` w manifeście; po 7 s postać kładzie się z powrotem): pierwsze wybudzenie na materacu w klinice. Drugi wariant `Stand Up (1).fbx` zaczyna od siedzenia z biodrami 78 cm nad podłogą (wysoki stołek), nieużyty.
2. Sitting Talking, Sitting Drinking
3. Leaning On Wall (opieranie o ścianę), Smoking Idle (opcjonalnie, styl cyberpunk)
4. Standing Conversation (para), Phone Call
5. Dancing (2–3 warianty: klub, ulica), Bar Idle
6. Walking variations (zmęczony, pewny siebie, z torbą: Carrying), Old Man Walk (starsze postacie, ADR-0076)
7. Kneeling / Crouching Pick Up (zakupy, targ)

## I. Pojazdy i metro (opcjonalnie)
1. Sitting In Car / Driving (gdyby gracz albo NPC siedzieli w aucie)
2. Standing Idle trzymając się poręczy (wagon metra), Sitting (ławka w wagonie)

## Kolejność importu
Najpierw A i B (zgłoszenie: chód w bok, chód w kucki), potem D (broń w ruchu, bo dziś się z tym łączy), potem C, E, F; G i H wtedy, gdy etap tłumu i dialogów będzie gotowy na klipy.

## Kandydaci animacji
Klipy z Dysku (16.12), które pasowałyby do gry, a nie są jeszcze wdrożone. Zgłasza agent przy imporcie, decyzję podejmuje użytkownik.
1. Wdrożone w etapie B (ADR-0090 p. 16) dla postaci z pistoletem w ręce. `pistol/Pistol Kneel To Stand` (z `Pistol Kneeling Idle`): wstawanie zaczyna się od klęku na kolano, a „Crouch To Stand” z etapu A od głębszego przysiadu (biodra 11 cm wyżej, przeskok na początku wstawania); dla postaci z pistoletem także klęk z pistoletem.
2. Obraz wdrożony w ADR-0129 etap 1 (`Transform.cover`, podgląd `?cover=low|high`), w grze czeka na etap 2 (sim). `Action Adventure Pack (1)/stand to cover (2)` (wejście za osłonę niską), `cover to stand` (wyjście z niej), `left cover sneak`, `right cover sneak` (krok wzdłuż osłony wysokiej). Warianty `stand to cover` i `cover to stand (2)` (osłona wysoka) nie są w tablicy.
3. Wdrożone w etapie B (ADR-0090 p. 16). `Action Adventure Pack/falling to roll`: przewrót po lądowaniu z wysoka w biegu (dziś twarde lądowanie albo proceduralny przysiad).
4. `Farming Pack/holding idle`, `holding walk`, `holding turn left/right`: postój i chód z czymś w rękach (torba, skrzynka) dla przechodniów z zakupami (H6).
5. `Farming Pack/box idle`, `box walk arc`, `box turn`: postój, chód i obrót ze skrzynką przed sobą (tragarze na targu); wymaga czynności „carry” w ADR-0040 (core i sim).
6. `_root/Climbing To Top` i `_root/Jumping Down`: wyjście z drabiny górą (dziś krok z drabiny 0,6 s w symulacji, klip trwa kilka sekund) i zeskok; wymaga stanu wyjścia lub zeskoku w `Transform` (port renderera).
7. `rifle/Rifle Aim To Down`: opuszczenie karabinu z celowania do niskiej gotowości (dziś proceduralne).

## Broń: przegląd paczek z 01.01.2027
Wszystkie klipy z `weapons` zmierzone w Blenderze (długość, kierunek, prędkość, zapętlenie, droga dłoni). `Pro Rifle Pack` i `Rifle 8-Way Locomotion Pack` zawierają te same 50 ruchów (różnica położenia kości do 2 mm), wystarczy jedna. Kolejność według zysku w grze:

| Ruch | Dziś w grze | Klip | Uwaga |
|---|---|---|---|
| schowanie i dobycie karabinu | broń przeskakuje z pleców do ręki w jednej klatce | `Rifle Put Away` (2,3 s) | przekłada broń pod prawym ramieniem na plecy; dobycie to ten sam klip od tyłu; w 0,4 s zmieści się droga dłoni, bez przystanków |
| dobycie i schowanie pistoletu | jak wyżej | `Drawing Gun` (2,0 s) | dłoń sięga **za plecy, do paska**, a nie do kabury na udzie; wprost dla gangerów z bronią za paskiem, dla Seki i policji koniec drogi dłoni liczony do kabury |
| ostrze i pałka | jak wyżej | `Pro Melee Axe Pack`: `equip/disarm over shoulder`, `equip/disarm underarm` | za prawy bark i za plecy przy pasie |
| zgon po trafieniu w głowę od tyłu | każdy strzał w głowę gra upadek na plecy, także od tyłu (`deathClipOf`) | `death from back headshot` | pada na twarz; biodra niesie 0,98 m, limit 0,5 m (G-1153) |
| zgon po strzale z boku | wybierany przód albo tył | `death from right` i jego odbicie | niesie 0,90 m |
| zgon w kucki | te same upadki co ze stania | `death crouching headshot front` | niesie 0,97 m |
| obrót w kucki | od ADR-0145 5a: do 25 stopni obracają się same biodra, dalej postać przestępuje stopa po stopie | `crouching turn 90 left/right` | z klipu są drogi stóp i kolan; czas kroku liczy gra, wysokość bioder daje klęk |
| chód w kucki na boki i do tyłu | od ADR-0145 5a: osiem kierunków z tych klipów, mieszane po dwa sąsiednie | 8 kierunków `walk crouching …` | jedno tempo 2,05 m/s, biodra 0,70–0,74 m, więc mieszają się bez zmiany wysokości; w krokach na boki stopa na ziemi jest zatrzymana (`planted.ts`), bo w klipie jedzie ok. 9 cm |
| chód, bieg i sprint z długą bronią | nogi z ruchu bez broni | 8 kierunków `walk`, `run`, `sprint` | strażnicy i policja; u Seki po osobnym porównaniu na filmie |
| obrót na stojąco z długą bronią | nogi z obrotu bez broni | `turn 90 left/right` | mały zysk |
| skok z karabinem, ruszanie i zatrzymanie | ruch bez broni i kroki liczone | `jump up/loop/down`, `start/stop walking` | mały zysk; ruszanie trwa 1,5 s, gra reaguje od razu |

Etapy wdrożenia: dobycie i chowanie ADR-0132 E14j, kucanie, upadki i nogi z długą bronią ADR-0145 5a–5c.

Nadal brakuje: strzał i przeładowanie pistoletu, przeładowanie strzelby, dobycie z kabury na udzie. `toss grenade` bez użycia, bo w grze nie ma granatów.

## Kucanie bez broni (użytkownik, 02.01.2027)
Folder `locomotion/crouch` na Dysku, osiem klipów. Pomiar na X Bocie (biodra i głowa w metrach nad ziemią, pochylenie linii biodra-szyja od pionu):

| Klip | Czas | Tempo | Biodra | Pochylenie | Do czego |
|---|---|---|---|---|---|
| `Crouched Walking` | 1,03 s | 1,42 m/s | 0,81–0,93 | 35–39° | tułów i puste ręce w kucki (ADR-0145 5d); nogi zostają z `Pro Rifle Pack` |
| `Crouched Sneaking Left`, `Right` | 1,27 i 1,10 s | 1,06 i 1,13 m/s | 0,70–0,77 | 22–33° | tułów i ręce na boki (5d); inne pliki niż te z `Action Adventure Pack` |
| `Crouching Idle` | 2,50 s | stoi | 0,49, głowa 0,78 | 55° | niżej niż kucanie w grze, najwyżej układ rąk (5d) |
| `Standing To Crouched` | 0,63 s | stoi | 0,98 → 0,50 | 6–59° | kończy się w pozie `Crouching Idle`, jak wyżej |
| `Crouch Death` | 2,37 s | niesie 1,03 m | 0,50 → 0,17 | 14–93° | śmierć z kucania (5b) |
| `Crouched To Sprinting` | 0,50 s | 2,89 m/s | 0,50 → 0,92 | 30–72° | start biegu z kucania, bez etapu |
| `Cover To Stand` | 1,50 s | 0,98 m | 0,59 → 0,97 | 6–33° | wyjście zza niskiej osłony (ADR-0129), bez etapu |

Nadal brakuje bez broni: chodu w kucki do tyłu i obrotu w miejscu.
