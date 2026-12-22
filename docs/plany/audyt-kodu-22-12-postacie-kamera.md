# Audyt kodu: postacie, kamera, wejście, dźwięk (K)

Kod: `main` 021e05fd027a64ab76e6c73906a0825cef956b21, tylko odczyt. Data: 22.12.2026. Ścieżki względem `/home/user/SpinalTap/packages`.

## Podsumowanie
Nie znalazłem niczego na S1 ani S2. Nowych znalezisk jest 12: trzy S3 i dziewięć S4. Wszystkie trzy S3 (K1–K3) i dwa S4 dotykowe (K4, K5) potwierdziły sondy.
Najpierw warto naprawić K1: śmierć, wczytanie albo nowa gra w czasie overdrive'u zostawia odbarwiony ekran z liniami prędkości do następnego użycia wszczepu. To ta sama klasa co Z4 (stan, którego `clear()` nie zeruje).
K2: jedno nieudane pobranie pliku modelu zostawia postacie tła bez modelu do końca sesji, a każde ponowienie dokłada w punkcie (0, 0, 0) zgubiony model.
K3: za przezroczystym menu pauzy obraz w ruchu drży o krok symulacji, a kroki bohaterki słychać dalej.
Poza overdrive'em stan postaci, tłumu, laserów, ragdolli i klipów przy wczytaniu znika poprawnie (pamięć klipów jest w `WeakMap` po rigu).
Kamera w ścianie to znane G-291 i nadal występuje. Klawisze, mysz i pad są zerowane przy utracie fokusu i rozłączeniu; lukę ma tylko przycisk „Użyj” na dotyku (K4).

## Znaleziska

| ID | Waga | Pewność | Plik:linia | Co | Właściciel |
|---|---|---|---|---|---|
| K1 | S3 | sonda | engine/src/renderer/screen-fx.ts:495 | wygląd overdrive'u zostaje po śmierci i wczytaniu | Rendering |
| K2 | S3 | sonda | engine/src/renderer/character-models.ts:185, 272–292 | jedna awaria sieci: postacie tła bez modelu na stałe, przecieki modeli | Rendering |
| K3 | S3 | sonda | app/src/session-loop.ts:58–66, app/src/main.tsx:273–282 | w pauzie obraz drży, kroki grają, lasery wygasają | Infra (app), Simulation |
| K4 | S4 | sonda | ui/src/touch/action-arc.tsx:132–158 | „Użyj” znika pod palcem i zostaje wciśnięte | UI |
| K5 | S4 | sonda | ui/src/touch/touch-controls.tsx:125, 138 | po wysiadce przycisk kucania świeci bez kucania | UI |
| K6 | S4 | ślad w kodzie | engine/src/audio/ambience.ts:262 | pojedyncze krople i syk aut omijają ściszenie pod dachem | Audio |
| K7 | S4 | ślad w kodzie | engine/src/camera/camera-rig.ts:387–399 | w bezruchu trafienie przechyla kamerę zamiast nią trząść | Camera |
| K8 | S4 | ślad w kodzie | engine/src/renderer/view-weapon.ts:54–63 | po nieudanym pobraniu broni w FPP brak ponowienia | Rendering |
| K9 | S4 | prawdopodobne | engine/src/input/browser-input.ts:205–212 | odmowa blokady kursora wyłącza ją do przeładowania strony | Input |
| K10 | S4 | ślad w kodzie | engine/src/camera/car-chase.ts:54–58 | skok FOV po wczytaniu lub przeniesieniu w aucie | Camera |
| K11 | S4 | ślad w kodzie | engine/src/camera/camera-rig.ts:355–363 | za kierownicą kamera pieszej liczy zbędne promienie | Camera |
| K12 | S4 | ślad w kodzie | engine/src/renderer/crowd-views.ts:85–88 | szablony wyglądów tłumu nigdy nie są zwalniane | Rendering |

## Szczegóły

### K1 (S3) Overdrive zostaje na ekranie po śmierci, wczytaniu i nowej grze
`ScreenFx.play` włącza wygląd na `AbilityActivated` (odbarwienie i linie prędkości, screen-fx.ts:221–223), a wyłącza go tylko `AbilityEnded` (app/src/presenters/combat.ts:95–99). `ScreenFx.clear()` nie zeruje ani `grading.setOverdrive`, ani `speedLines.active`, ani `rain.system.updateSpeed`.
- Scenariusz: gracz odpala wszczep (4 s) i ginie w walce. Ekran „dead” zatrzymuje symulację, więc `AbilityEnded` nie pada. Wczytany stan ma zwykle `activeTime` 0, więc zdarzenie nie padnie też później. To samo daje F9 albo nowa gra w ciągu tych 4 s.
- Sonda (`sondy/kn-overdrive.test.ts`, cały `BabylonRenderer` na `NullEngine`): minutę po `clear()` nasycenie jest -67 zamiast -12, gęstość tonu 30 zamiast 0, linie prędkości 1,0 zamiast 0.
- Ustępuje dopiero po następnym pełnym użyciu wszczepu. W wczytanej grze bez wszczepu nie ustąpi do przeładowania strony.
- Poprawka: w `clear()` wyłączyć overdrive od razu (bez zanikania) razem z tempem deszczu, a po wczytaniu z `activeTime` > 0 włączyć go ponownie.

### K2 (S3) Jedno nieudane pobranie pliku modelu psuje postacie tła na całą sesję
`donorsOf` zapamiętuje obietnicę w `this.donors` (l. 292) także wtedy, gdy zostanie odrzucona. `ModelLibrary` o awarii zapomina i ponawia po 5, 10, 20, 40 i 60 s, ale `Promise.all` w `dress` (l. 185) dostaje ciągle starą odmowę. Gotowy egzemplarz z `library.instantiate` przepada wtedy bez zwolnienia.
- Scenariusz: jedna zgubiona odpowiedź serwera przy pierwszej postaci, której wygląd pożycza ubranie z innego pliku. Wszystkie postacie z tego pliku z pożyczanym ubraniem zostają przy zastępczej figurze, a w punkcie (0, 0, 0) mapy przybywa modeli.
- Sonda (`sondy/ka-donors.test.ts`): po jednej awarii `ganger.vrm` pięć prób co 70 s dało 0 ubranych postaci, a zgubionych, włączonych modeli 0 → 2 → 3 → 4 → 5 i siatek w scenie 2 → 77. Druga postać z tym wyglądem też nie dostała modelu.
- Z kodu, bez sondy: awaria samego pliku dawcy daje trwale krótszą listę dawców (`catch(() => null)`).
- Podobne, lecz inne: G-576.
- Poprawka: przy odmowie albo brakującym dawcy usuwać wpis z `donors`, a w `catch` zwalniać gotowy egzemplarz.

### K3 (S3) W pauzie obraz drży, a kroki grają
`FixedStepLoop` w pauzie nadal zbiera czas (jego `paused` ustawia tylko tryb debug). `SessionLoop.step` wraca bez kroku, ale `render(alpha)` dalej miesza `prevPosition` z `position` według zmiennej `alpha`.
- Drżenie: ruchome postacie, auta i kamera skaczą piłokształtnie o jeden krok symulacji. Menu pauzy jest półprzezroczyste, więc to widać. To samo dotyczy okna czekania i ekranu końca.
- Sonda (`sondy/kl-pause.test.ts`), pauza w sprincie 5,95 m/s, 0 kroków symulacji: 90 Hz średnio 4,4 cm na klatkę (najwyżej 6,6), 144 Hz średnio 4,8 cm (najwyżej 5,8), 60 Hz pojedynczy skok 9,9 cm w sekundzie. Auto przy 14 m/s z wyliczenia: do 23 cm.
- Kroki: transform zachowuje prędkość 5,95, więc `FootstepClock` odmierza 26 kroków na 10 s pauzy. Rzeczywistego dźwięku nie słuchałem.
- Z kodu, bez sondy: `renderer.frame(dt)` w pauzie dalej odlicza lasery snajperów (`renderer/lasers.ts`), przeładowanie i zamach. Po powrocie z pauzy w trakcie celowania strzał pada bez ostrzegawczego lasera.
- Znane i odliczone: drony i tłum w pauzie (G-254, decyzja użytkownika), dźwięki auta (G-1876), koszt rysowania (G-1747).
- Poprawka: gdy sesja nie biegnie, synchronizować ze stałą `alpha`, podawać postaciom i efektom walki `dt` 0, a słuchaczowi prędkość 0.

### K4 (S4) „Użyj” zostaje wciśnięte, gdy przycisk zniknie pod palcem
`UseButton` znika 600 ms po podpowiedzi. Element z palcem na sobie zostaje odmontowany, więc `pointerup` nie dociera i `VirtualPad` trzyma `interact`.
- Sonda (`sondy/kj-use.test.tsx`): po puszczeniu `interactHeld` = true, następne stuknięcie „Użyj” nic nie daje, dopiero kolejne działa.
- Poprawka: puszczać przycisk przy odmontowaniu `PadButtonView`.

### K5 (S4) Przycisk kucania po wysiadce
`pad.reset()` przy zmianie `driving` nie zeruje `crouchOn`.
- Sonda: po wysiadce `aria-pressed` = true, choć pad nie kuca. Pierwsze stuknięcie tylko gasi przycisk.
- Poprawka: `setCrouchOn(false)` obok `pad.reset()`.

### K6 (S4) Krople i syk aut pod dachem
`Ambience.schedule` wysyła pojedyncze krople i przejeżdżające auto prosto do `g.buses.ambience`, a `setStreetLevel` ścisza `ambience.out`. W metrze i pokojach słychać je z pełną głośnością (resztka po G-1048). Syk „po mokrym asfalcie” gra też przy suchej pogodzie.
- Poprawka: cel `this.ambience.out`, a syk zależny od deszczu.

### K7 (S4) Wstrząs kamery w bezruchu
Wstrząs trafienia liczy sinusy z `bobPhase`, która rośnie tylko w ruchu (l. 371). Stojąca bohaterka po trafieniu dostaje stały przechył, który gaśnie, bez drgań.
- Poprawka: osobny zegar wstrząsu.

### K8 (S4) Broń bez ponowienia pobrania
`ViewWeapon.load` zapisuje `null` przed pobraniem. Gdy `mount` zwróci `null`, zapis zostaje i do końca sesji w FPP widać zastępczą bryłę. W `weapon-dress.ts` broń w dłoni jest wtedy niewidoczna do zmiany wyglądu, a `garment-wear.ts` też nie ponawia pobrania.
- Poprawka: przy niepowodzeniu usuwać wpis i ponawiać z odstępem, jak `ModelLibrary`.

### K9 (S4, prawdopodobne) Blokada kursora wyłączona po jednej odmowie
Odmowa inna niż brak gestu ustawia `lockUnavailable` na stałe. Według opisów w sieci Chromium odmawia ponownej blokady tuż po Esc. Wtedy szybkie Esc i „Wznów” zostawia rozglądanie z widocznym kursorem do przeładowania strony. W przeglądarce tego nie sprawdzałem.
- Poprawka: traktować odmowę jako chwilową i próbować przy następnym kliknięciu.

### K10–K12 (S4)
- **K10:** prędkość kamery pościgowej liczy się z różnicy położeń, więc przeniesienie auta o wiele metrów daje na ok. 1 s kąt szerszy o ok. 22%. Poprawka: `carChase.reset()` w `clear()` i odrzucanie skoków.
- **K11:** za kierownicą `CameraRig.update` liczy promień do sceny i zasłonę ramienia, po czym `CarChase` robi to samo dla siebie. Kosztu nie mierzyłem. Poprawka: pomijać pierwszą parę przy `seat`.
- **K12:** `templates` rośnie z każdym nowym wyglądem przechodnia i nie znika nawet po `clear()`. Rozmiaru nie mierzyłem. Poprawka: limit z usuwaniem nieużywanych.

## Znane (nie liczone jako nowe)
- **G-291:** punkt ramienia TPP (0,55 m w bok) nadal nie jest przycinany do ściany (camera-rig.ts:355).
- **G-1135:** dopisek o nowym skutku. Ragdoll zamrożony ponad budżet liczy się jako śpiący (character-views.ts:174, character-deaths.ts:98), więc ciało zabitego w locie może zostać w powietrzu. Ślad w kodzie.

## Poza zakresem
Nic nowego.

## Przejrzane i nieprzejrzane
- **Przejrzane w całości:** `camera/` (`viewmodel-poses` częściowo), większość `input/`, w `renderer/` postacie, modele, ubrania, broń, śmierć, aktywności, tłum, światła i dym aut, `ragdoll/ragdolls` i napęd, `drones/` (widoki, lot, planowanie), pętle i sceny dźwięku, radio, `room-scape`.
- **Przejrzane jako kontekst:** `main.tsx`, `session-loop`, `session-screen`, `session-flow`, `render-sync`, sterowanie dotykowe.
- **Tylko wyrywkowo:** `clips/` (pełne `wake`, `body-pose`, `air`; w reszcie sprawdziłem, gdzie trzymają stan), `two-hand-hold`, `patrol-air`, `drone-lanes`.
- **Nieprzejrzane:** `two-hand-grip`, `finger-curl`, `garment-fit`, `garment-cover`, `model-apron`, `model-shell-clip`, `arm-mesh`, `vrm-meta`, `grab-clip`, `crowd-pose`, `ragdoll/{torso,skeleton}`, `drones/{patrol-world,patrol-lanes,drone-lenses,drone-models,drone-rotors,patrol-models,patrol-paving}`, `audio/{room-sound-map,w3-sound-map,music,radio-stations,cues,samples,audio-graph,synth-voices,spatial,mixer,tick-timer,audio-probe}`, pliki `*.generated`, pliki z PR #1991.
- **Nie sprawdzano:** niczego w przeglądarce, na telefonie, na padzie ani ze słuchu.

## Sondy
`sondy/`: `kn-overdrive` (K1), `ka-donors` (K2), `kl-pause` (K3), `kj-use` (K4, K5), konfiguracja `zz.config.ts`, wyniki `wynik.txt` i `wynik-kl.txt`. Sondy uruchamiałem własną konfiguracją vitest, bo `globalSetup` repozytorium nie wstawał w moim worktree. Wynik `kl-pause` w `wynik.txt` (0 cm) jest nieważny: bohaterka stała już przy ścianie; ważny jest `wynik-kl.txt`.
Worktree sond usunięty, repozytorium bez zmian.
