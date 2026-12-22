# Audyt kodu Seki Senshi, 22.12 (main dbc7ea91e, tylko odczyt)

## Podsumowanie
Nowych znalezisk: 14 (S1: 1, S2: 2, S3: 4, S4: 7). Sondą potwierdzone są Z1, Z4, Z5 i Z9, reszta ma ślad w kodzie; trzy (Z3, Z7, D6) są prawdopodobne, bo zależą od przeglądarki.
Najwięcej błędów daje jedna klasa: stan silnika albo app, którego nikt nie zeruje przy wczytaniu, nowej grze lub wyjściu do tytułu (Z4, Z5, Z8, Z9, D2, D3).
Druga słabość to zapis: walidator działa tylko przy wczytaniu, więc każda rozbieżność niszczy dobry slot bez słowa (Z1, Z2).
Symulacja wypadła dobrze: fuzz (ruch, walka, auta, zapis i wczytanie w biegu) oraz 48 tys. kroków pościgu z walidacją migawki nie dały wyjątku, NaN ani zepsutego zapisu poza Z1.
Core i narrative: w przeczytanych plikach bez błędów. Granice pakietów i zakazy (Math.random, Date.now, any) czyste.

## Tabela
| ID | Waga | Pewność | Gdzie | Co |
|---|---|---|---|---|
| Z1 | S1, wąskie okno | sonda | sim/src/systems/police-call-system.ts:319 + persistence/src/validate-police.ts:28 | zapis w jednym kroku wezwania policji nie da się wczytać |
| Z2 | S2 | ślad | persistence/src/storage.ts:22 | zapis nadpisuje slot bez walidacji |
| Z4 | S2 | sonda | engine/src/renderer/babylon-renderer.ts:533 | drony-duchy po wczytaniu w pościgu na 3 gwiazdkach |
| Z8 | S3 | ślad | app/src/main.tsx (render, carAudio.frame) | silnik, pisk opon i czujnik parkowania grają w pauzie i na tytule |
| Z9 | S3 | sonda | app/src/session-screen.ts closePanels | ekran końca gry zostaje po F9 i kasuje się w innym zapisie |
| Z3 | S3 | prawdopodobne | persistence/src/indexed-db-store.ts:14 | jeden błąd IndexedDB psuje zapisy do przeładowania |
| Z7 | S3 | prawdopodobne | engine/src/audio/audio-context-host.ts resume() | iOS: cisza po rozmowie (stan "interrupted") |
| Z5 | S4 | sonda | sim/src/systems/traffic-system.ts:464 | wyciek nasłuchu przy każdym wczytaniu |
| D1-D6 | S4 | ślad, D6 prawdopodobne | niżej | drobne |

## Szczegóły
**Z1.** Jednostka kończy wezwanie na pasie własnego patrolu: wayBack() daje drogę z jednego punktu (police-lanes.ts:230), długość 0. Walidator wymaga lineLength > 0, więc zapis z tego kroku daje przy wczytaniu CorruptSaveError "police unit path". Sonda: 6 z 6 wezwań (3 ziarna, blisko i daleko) ma dokładnie 1 taki krok (1/60 s). Fuzz pościgu (4 ziarna) go nie trafił. Poprawka: droga zerowa w next() kończy powrót od razu, albo walidator dopuszcza 0 w etapie return. Sim lub Persistence.

**Z2.** SavePersistence.save robi encodeSave i put bez findSchemaError. Każda rozbieżność stan-walidator (jak Z1) nadpisuje dobry slot, a gracz widzi "zapisano"; strata wychodzi dopiero przy wczytaniu. Poprawka: walidacja przed put, przy błędzie stary slot zostaje i idzie toast błędu. Persistence.

**Z4.** clear() czyści postacie, tłum i auta, ale nie DroneViews.scouts (drone-views.ts:132), a RenderSync.reset polega na clear(). Pościg na 3 gwiazdkach, śmierć i wczytanie, F9 lub nowa gra: do dwóch dronów z reflektorem wisi w starym miejscu do przeładowania strony. SCOUT_SLOTS = 2 bierze najbliższe, więc duchy mogą zabrać miejsca prawdziwym. Skutek uboczny: despawn(id) kończy się na duchu i postać o tym samym id zostaje na scenie (sonda: "char left after despawn true"). Poprawka: wyczyścić scouts w clear(), z testem. Engine.

**Z8.** main.tsx w render() woła carAudio.frame(session.sim, dt) bez względu na ekran, a quitToTitle nie zmienia symulacji. Pauza w jeździe: pętla silnika na stałych obrotach, a przy poślizgu lub tarciu także ciągły pisk. Pauza na wstecznym przy ścianie: czujnik pika bez końca (liczy czas klatki). Po wyjściu do tytułu to samo w menu. W menu postaci render kończy się przed carAudio.frame, więc zostaje ostatni dźwięk. Poprawka: gdy sesja nie działa (screen.running fałszywe), engine.set(null) i bez sensora. App.

**Z9.** closePanels() nie zamyka endScreen. Ekran końca otwarty, F9, wczytuje się wcześniejszy zapis: ekran z wynikami starej gry nadal zasłania, gra stoi (sonda: 0 ticków w 60 krokach). Zamknięcie wpisuje seen:end_screen do wczytanej gry, więc przy prawdziwym zakończeniu ekran już się nie pokaże (sonda: "real ending later: end screen up false"). Poprawka: closeSilently() w EndScreenController wołane z closePanels(). App.

**Z3.** this.db ??= openDB(...) zapamiętuje odrzuconą obietnicę, brak terminated. Po jednym błędzie lub zerwaniu połączenia (Safari w tle) każdy zapis i odczyt pada do przeładowania, a refreshSlots pokazuje "brak zapisów". Poprawka: zerować this.db przy błędzie i w terminated, ponowić raz. Persistence.

**Z7.** resume() działa tylko przy stanie "suspended". Safari na iOS po rozmowie lub Siri daje "interrupted", więc dotknięcie nie wznawia dźwięku. Poprawka: wznawiać przy każdym stanie poza running i closed. Do sprawdzenia na telefonie. Engine (Audio).

**Z5.** System ruchu robi bus.on("Disturbance") na wspólnym busie sesji i nie zdejmuje nasłuchu. Sonda: 6 nasłuchów po 5 wczytaniach, każdy trzyma encje starego ruchu i rosnącą tablicę strzałów. Pamięć mała. Poprawka: dispose systemów albo strzały z kontekstu kroku. Sim.

**Drobne (S4).**
- D1 autosave-controller.ts flush(): po błędzie zapisu wyzwalacz przepada, sinceTick już przesunięty, więc następna próba dopiero po interwale lub nowym zdarzeniu; błąd przy hidden() jest połknięty. App.
- D2 session-flow.ts:151: toast "wczytano" ginie, gdy kafle mapy dochodzą asynchronicznie (toast idzie przed replaceSimulation, które kasuje toasty). App.
- D3 car-audio.ts: wczytanie zapisu "pieszo" w trakcie jazdy gra zgaszenie silnika i drzwi (przejście in>out). App.
- D4 ui/src/hud/hud.tsx:194: portfel zawsze w formacie pl-PL, reszta UI używa formatNumber(locale). UI.
- D5 main.tsx:327: F5 i F9 bez e.repeat; przytrzymanie wykonuje zapis lub wczytanie w kółko. App.
- D6 main.tsx:147: revokeObjectURL po 0 ms może przerwać eksport zapisu w Safari (prawdopodobne). App.

**Porządki (poza liczbą).** 33 eksporty bez żadnego użycia i 187 używanych tylko w testach (wyszukiwanie po nazwie; skrypt unused.mjs), np. sim content/tessen-w3/site.ts (5 stałych), ui use-ui.ts useIntents, app objective.ts saveLabel (dubluje slotDateLabel). Komentarze "Transient, not saved" w sim/src/world/context.ts przy police nieaktualne. SampleBank oznacza raz nieudany plik jako nieudany na zawsze.

**Znane, nie liczone.** Efekt heat w rendererze po wczytaniu: G-1520.

## Przejrzane
persistence: save-codec, storage, indexed-db-store, validate*, migrations i część migracji. core: save, loot, inventory, trade, quest-graph, scoring, progression, combat-rules, game-clock. sim: simulation, session-resume, streaming części, police-call, traffic, combat, melee, takedown, carry, corpse, loot, vehicle-system, contract, render-sync, komendy. app: main, sesja, zapis, autozapis, kontrolery paneli, dialog, metro, gps-controller, presentery HUD, audio. engine: babylon-renderer, prop-views, model-library, vehicle-fleet, toon-material i światła punktowe, wejście, audio (rdzeń). narrative: narrative-runtime. ui: wybiórczo.

## Nie przejrzane
sim: systems/ai, vehicle/* (fizyka), większość police-chase/pit/block, sabotage, windy, drabiny. engine: npr poza światłami, effects, camera, mapcity, loadout, garment*, crowd-views. app: gps/* (trasowanie), minimapa. ui: większość komponentów. tools: tylko lista, bez czytania kodu. Migracje wczesne i alchemia-*. Alokacje co klatkę nie były mierzone. Bez uruchamiania gry w przeglądarce i bez telefonu.
Fuzz ogólny zatrzymany przed końcem zaplanowanych ziaren (skończone 11, 14, 22 i 25 po 20 tys. kroków, 17 i 27 przerwane). W nim wczytanie w aucie zmienia yaw gracza, a w trakcie wsiadania pozycję o 1-3 m; nie rozstrzygnąłem, czy to celowe.
Sondy: katalog sondy/ obok, logi *.log.
