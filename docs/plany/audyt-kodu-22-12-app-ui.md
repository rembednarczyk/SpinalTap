# Audyt kodu: app, ui, core, narracja, migracje (U)

Kod: `main` 021e05fd027a64ab76e6c73906a0825cef956b21, tylko odczyt. Data: 22.12.2026. Ścieżki względem `/home/user/SpinalTap/packages`.

## Podsumowanie
Nie znalazłem niczego na S1 ani S2. Nowych znalezisk jest 12: trzy S3 i dziewięć S4; osiem potwierdziła sonda w całości, a U12 częściowo.
Najpierw warto naprawić U1: licznik RAM w HUD nie jest odświeżany po wczytaniu ani po nowej grze. Na telefonie blokuje to hacki na stałe, bo przy pełnym RAM symulacja nie wyśle już żadnej zmiany.
U2: kiosk metra nie zamyka się pod ostrzałem, choć symulacja rozmowę już przerwała; gracz obrywa bez sterowania za pełnoekranowym panelem.
U3: minigry Breach Protocol nie da się ani rozegrać, ani zamknąć samym padem, a otwiera się w zwykłym zleceniu hakerskim, już po alarmie.
Migracje zapisu (v1 do bieżącej) przeczytałem w całości: żadna nie gubi pola.
Skrypty ink pl i en mają te same węzły, flagi i mówców. Z historii gita nie zniknął żaden węzeł, którego mógłby szukać stary zapis.
Nasłuchy w app i ui są zdejmowane; nowych wycieków nie znalazłem.
W regułach core (handel, kontrakty, ekwipunek, reputacja, fabuła, przestępstwa) błędów nie znalazłem.

## Znaleziska

| ID | Waga | Pewność | Plik:linia | Co | Właściciel |
|---|---|---|---|---|---|
| U1 | S3 | sonda | app/src/presenters/hacking-hud.ts:76 | RAM w HUD z poprzedniej gry; na dotyku hacki zablokowane | Infra (app) |
| U2 | S3 | sonda | app/src/session-screen.ts:60 | kiosk metra zostaje otwarty pod ostrzałem | Infra (app) |
| U3 | S3 | sonda | ui/src/breach/breach-panel.tsx:67 | Breach Protocol: brak pada i Escape | UI |
| U4 | S4 | ślad w kodzie | ui/src/citymap/city-map-panel.tsx:77–88, crime-layer.tsx:25–31 | punkt na mapie i śledzenie przestępstwa tylko myszą lub palcem | UI |
| U5 | S4 | sonda | app/src/presenters/contract-cards.ts:29 | premia kontraktu znika z HUD po wczytaniu | Infra (app) |
| U6 | S4 | sonda | ui/src/wait/wait-panel.tsx:35–38 | Enter na „Anuluj” czeka godziny | UI |
| U7 | S4 | sonda | ui/src/inventory/actions.tsx:135, item-grid.tsx:211 | klawiatura działa na siatkę pod arkuszem „wyrzucić rzadki przedmiot?” | UI |
| U8 | S4 | sonda | ui/src/inventory/health-bar.tsx:7–11 | podgląd leczenia pomija perk Polowy medyk | UI |
| U9 | S4 | sonda | ui/src/metro/use-metro-kiosk.ts:48, shop/shop-panel.tsx:46, loot/loot-panel.tsx:23 | przytrzymane E zamyka świeży panel albo bierze cały łup | UI |
| U10 | S4 | ślad w kodzie | ui/src/menus/save-slots.tsx:70 | ponowny wybór tego samego pliku zapisu nic nie robi | UI |
| U11 | S4 | prawdopodobne | app/src/boot.ts:37–38 | nieudane pobranie głównego modułu gry zostawia pustą stronę | Infra (app) |
| U12 | S4 | sonda (licznik Breach), reszta ślad w kodzie | miejsca niżej | po polsku liczby z kropką zamiast przecinka | UI, app |

## Szczegóły

### U1. RAM w HUD po wczytaniu i nowej grze (S3)
- Źle: `HackingHud.reset()` czyści skan, upload i notatkę, ale nie ustawia `ram`. Symulacja po wznowieniu zapisuje bieżący RAM jako już znany (`sim/src/world/session-resume.ts:21`) albo pomija pierwszy raport (`sim/src/systems/scanner-system.ts:173–179`), więc `RamChanged` nie idzie.
- Scenariusz: gracz schodzi do 1 RAM, ginie i wczytuje zapis z pełnym RAM. HUD dalej pokazuje 1. RAM jest pełny, więc się nie zmienia i zdarzenie nie przychodzi. Na dotyku `ui/src/hud/scanner.tsx:112` wyłącza przyciski hacków droższych niż 1, więc nie da się wydać RAM i odblokować licznika do przeładowania strony. Na klawiaturze hack działa, a licznik poprawia się po pierwszym hacku.
- Odwrotnie: zapis z 1 RAM pokazuje 8/8 do pierwszej zmiany o całą jednostkę (do 2 s poza walką; w walce RAM nie wraca, więc dłużej).
- Sonda: nowa gra po stanie 1/8 (ustawionym zdarzeniem `RamChanged`), 5 s później sim ma 8, HUD 1. Wczytanie zapisu z 1 RAM: sim 1,02, HUD 8.
- Ta sama klasa co G-1515 (stan HUD nieodtworzony po wczytaniu).
- Poprawka: `reset()` zwraca `ram` z domeny (`wholeRam` i `ramMaxOf`).

### U2. Kiosk metra pod ostrzałem (S3)
- Źle: `interruptDialogue()` wychodzi od razu, gdy nie jest otwarty dialog, sklep ani łup; `metro.isOpen` nie sprawdza, choć `closePanels()` niżej kiosk zamyka.
- Scenariusz: gracz ogląda mapę linii, wróg trafia. `threaten()` (`sim/src/systems/combat-system.ts:140`) kończy rozmowę i wysyła `DialogueInterrupted`, a panel zostaje. Świat idzie dalej, `inControl` jest fałszywe, więc gracz stoi i traci zdrowie, aż sam wciśnie Esc. ADR-0016 każe zamknąć panel i oddać sterowanie.
- Sonda: po trafieniu (100 na 96 HP) zdarzenie `damage` przyszło, `dialogueActive` fałsz, kiosk otwarty, `inControl` fałsz.
- Próba obalenia: kiosk da się zamknąć Esc, E albo przyciskiem, stąd S3, a nie S2.
- Poprawka: dopisać `!c.metro.isOpen` do warunku.

### U3. Breach Protocol bez pada i Escape (S3)
- Źle: panel nie jest `.screen` ani nie ma `data-pad-nav`, nie ma też nasłuchu klawiszy, więc `useScreenNav` go pomija. ADR-0107 nie wymienia go ani w etapach, ani w wykonaniu.
- Scenariusz: gracz na padzie wciska X przy terminalu w zleceniu hakerskim albo w sabotażu W-3 (`sim/src/systems/interaction-system.ts:72`, `sabotage-system.ts:165`). Alarm już trwa, panel jest otwarty, a krzyżak, A i B nic nie robią. Trzeba sięgnąć po mysz albo Tab. `BreachStarted` nie ustawia `dialogueActive`, więc ostrzał też panelu nie zamknie.
- Sonda: strzałki, Enter i Escape z pada bez skutku, fokus poza panelem.
- Poprawka: `data-pad-nav` na panelu i `useBackKey` na „Rozłącz”; do rozważenia `data-pad-first` na pierwszej dozwolonej komórce.

### U4. Punkt i przestępstwa na mapie tylko myszą albo palcem (S4)
- Źle: `setWaypoint` woła tylko stuknięcie w SVG, a kartę przestępstwa (jedyne wejście do `trackCrime`) tylko `onClick` na `<g>` bez `tabIndex`, roli i klawisza; całe SVG ma `role="img"`.
- Scenariusz: na padzie albo samej klawiaturze nie da się postawić punktu GPS ani śledzić przestępstwa. Przycisk „usuń punkt” jest dostępny, przycisku „postaw” nie ma.
- Poprawka: przycisk „Punkt na środku mapy”, przesuwanie strzałkami i lista przestępstw jako przyciski pod mapą.

### U5. Premia kontraktu po wczytaniu (S4)
- Źle: `reset()` daje `contractBonus: null`, a `ContractBonusChanged` idzie tylko przy przyjęciu i przy utracie premii.
- Scenariusz: wczytanie w trakcie zlecenia. Wiersz „bez alarmu +120” znika do końca zlecenia, choć domena ma `tally.bonusLost` i premia dalej obowiązuje. Wraca dopiero, gdy gracz ją straci.
- Sonda: przed zapisem premia 120, po wczytaniu kontrakt aktywny, `bonusLost: false`, HUD `null`.
- Poprawka: w `reset()` złożyć premię z aktywnego kontraktu, `CONTRACT_BONUS[kind]` i `tally.bonusLost`.

### U6. Enter na „Anuluj” w oknie czekania (S4)
- Źle: nasłuch okna robi `preventDefault` i `waitHours(hours)` przy każdym Enter, bez względu na fokus.
- Scenariusz: Tab na „Anuluj” (albo na „−” lub „+”), Enter: mija wybrana liczba godzin zamiast anulowania.
- Sonda: `waitHours(1)` wywołane, `closeWait` nie.
- Poprawka: gdy fokus jest na przycisku innym niż „Czekaj”, zostawić Enter przeglądarce.

### U7. Arkusz „wyrzucić rzadki przedmiot?” (S4)
- Źle: `ConfirmSheet` nie bierze fokusu (suwak ilości obok bierze), a siatka nie wie o arkuszu; blokuje go tylko E i X (`use-inventory-selection.ts:94`).
- Scenariusz: X na komórce z rzadką bronią, potem Enter. Arkusz zostaje, a broń pod nim zostaje założona. Strzałki też chodzą po siatce pod arkuszem.
- Sonda: Enter wywołał `equip` przy otwartym arkuszu.
- Pokrewne G-1834 i G-1835 (fokus po zamknięciu arkusza, B z pada), nie to samo.
- Poprawka: `autoFocus` na „Zostaw” i pominięcie klawiszy siatki przy otwartym arkuszu.

### U8. Podgląd leczenia bez perku (S4)
- Źle: `healPreview` liczy `STACKABLE_CATALOG[...].heal` bez `healScale`, a symulacja go używa (`sim/src/systems/item-system.ts:14`).
- Scenariusz: Polowy medyk na 2. randze, 20 HP, ramen: podgląd „+30”, leczy 45.
- Sonda: UI „+30” przy perku w sklepie UI, `useConsumable` daje 65 HP.
- Poprawka: przekazać perki i pomnożyć przez `healScale` z tym samym zaokrągleniem co w core.

### U9. Autopowtarzanie E na świeżym panelu (S4)
- Źle: trzy nasłuchy nie sprawdzają `e.repeat` (okno czekania, dialog i ekran postaci sprawdzają).
- Scenariusz: gracz trzyma E dłużej niż ok. pół sekundy (przy ciałach gra sama tego uczy). Sklep i kiosk otwierają się i od razu zamykają, a worek z łupem trafia cały do torby bez wyboru.
- Sonda: powtórzony `keydown` wywołał `closeShop`, `takeLoot("all")` i `closeMetro`.
- Pokrewne G-1885 (F5 i F9 w main.tsx), inne miejsca.
- Poprawka: `if (e.repeat) return` w trzech nasłuchach.

### U10. Ponowny import tego samego pliku (S4)
- Źle: `onChange` nie zeruje `value` pola, a przeglądarka nie wysyła `change` dla tej samej ścieżki.
- Scenariusz: import kończy się błędem, gracz podmienia plik pod tą samą nazwą i wybiera go jeszcze raz: nic się nie dzieje, bez komunikatu.
- Poprawka: `e.currentTarget.value = ""` po odczytaniu pliku.

### U11. Pusta strona po nieudanym pobraniu gry (S4)
- Źle: `void import("./main")` nie ma obsługi odrzucenia. G-1277 dodał ponowienie i ekran błędu tylko dla kafli mapy.
- Scenariusz: zerwana sieć między kaflami a głównym modułem albo stara strona po wdrożeniu nowej wersji (plik o dawnym skrócie już nie istnieje): pusta strona bez przycisku ponowienia.
- Nie sprawdzone w przeglądarce.
- Poprawka: objąć import przez `openAtBoot` (samo ponowienie `import` po błędzie bywa pamiętane przez przeglądarkę, więc przycisk powinien przeładować stronę).

### U12. Liczby poza i18n (S4)
- `toFixed(1)` bez języka: `ui/src/hud/minimap.tsx:180` (kilometry trasy), `ui/src/hud/body-hud.tsx:48, 54` (unik), `ui/src/hud/ability-widget.tsx:24` (wszczep), `ui/src/breach/breach-panel.tsx:74` (licznik; sonda: po polsku kropka, zapis typu „12.3 s”).
- Ceny bez `formatNumber`: `app/src/presenters/trade.ts:32, 36, 41`, `app/src/loot-view.ts:32`.
- Portfel w HUD to znane G-1884.
- Poprawka: `formatNumber(locale, …)` z jedną cyfrą po przecinku.

## Znane, nie liczone
- G-1943: przycisk kucania na dotyku świeci po wysiadce (`ui/src/touch/touch-controls.tsx:138`). Moja sonda też to potwierdziła.
- G-1942: „Użyj” znika pod palcem.
- G-1877, G-1882, G-1884, G-1885: nadal w kodzie.

## Poza zakresem i do rozstrzygnięcia
- `narrative` `loadState` nie łapie wyjątku po podmianie symulacji. Nie znalazłem zapisu, który by go wywołał, więc nie liczę.
- `?quality=` w adresie może trafić do zapisanych ustawień przy następnej zmianie opcji; dotyczy testów i zgłoszeń, nie zwykłej gry. Nie sprawdzone.
- Dźwięk „kill” gra przy każdej śmierci, także cudzej (`app/src/presenters/combat.ts:94`). Nie wiem, czy to celowe.
- GPS: start w zamkniętym podwórku może nie dać trasy (blisko G-1117). Nie sprawdzone; obszar zmienia PR #1995.

## Sondy
Pliki i wyniki: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/audyt-app-ui/sondy/`. Testy opisują złe zachowanie, więc zielony wynik potwierdza błąd: `zz-sonda-ui.test.tsx` 8/8, `zz-sonda-app.test.ts` 4/4 (`zz.config.ts`). Test „import” w pliku ui niczego nie sprawdza (U10 to ślad w kodzie).
Odstępstwo od briefu: jedno uruchomienie przez pomyłkę w opcji vitest objęło cały projekt `isolated` i zajęło miejsce w `seki-heavy` przez 15 min (przerwane limitem). Dwa kolejne przebiegi (7 i 5 min) oraz jeden na 4 min zawisły na błędzie w mojej sondzie. Repozytorium bez zmian, własny worktree usunięty.

## Przejrzane
- **app/src:** main, boot, boot-start, boot-tiles, page-lifecycle, pointer-focus, settings, minimap, city-map, city-map-game, map-tiles-fetch, game-session, session-screen, session-loop, session-flow, session-deps, intents, controls, hints, journal, objective, quest-target, crime-markers, metro, phone, contract-hud, wave1-hud, wave2-hud, event-presenter, character-view, loot-view, trade-view, scan-view, weapon-hud, look-tuning, pad-menu-feed, touch-fire, aim-assist-feed, crash-watch, content-text, model-manifest, start-save, haptics, world-rays, debug-car.
- **app/src/controllers:** wszystkie poza dialogue, save, autosave i car-audio (pierwszy audyt).
- **app/src/presenters:** wszystkie poza car-audio, car-lamps i ck-stage-feed; `world.ts` częściowo.
- **app/src/gps:** wszystkie pliki.
- **ui/src:** game-ui, use-ui, store, menus, wait, ending, difficulty/difficulty-screens, touch, hud, citymap, shop, inventory, progress, dialogue, breach, metro/metro-kiosk i use-metro-kiosk, radio, phone, loot, journal, i18n/t i number.
- **core/src:** contracts, shop, economy, cyberware, reputation, story, quest/quest-graph, side-quests, crime/heat i rules (większość), items/inventory i loot (część), hacking, progression/perk-effects, world/weather, math/spatial-hash, util/lru-map.
- **narrative/src:** wszystko, także zgodność ink pl i en.
- **persistence/src:** migrations i wszystkie pliki migracji.

## Nieprzejrzane
- **app:** debug-api, presenters/car-lamps i ck-stage-feed, sha256, browser-clock, driving-assist-feed, telemetry-feed, fonts, lublin-preview, audio-manifest, tablice generowane.
- **ui:** metro-labels, metro-preview, metro-panel, metro-layer (część), city-layer, gps-layer, credits-screen, controls-help, glitch, scale, difficulty-picker, icons, treść katalogów en i pl (tylko struktura), CSS.
- **core:** items/catalog, armor, traits, compare, icons; quest/definitions; save-snapshot; world poza weather; progression poza perk-effects; combat; crime/patrol; time; difficulty.
- Nic nie sprawdzone w przeglądarce, na telefonie ani na prawdziwym padzie.
