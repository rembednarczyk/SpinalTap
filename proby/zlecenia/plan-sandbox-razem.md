# Sandbox miasta i arena mechanik: wspólny, poprawiony plan

Sprawdzone z kodem /home/user/SpinalTap/.claude/worktrees/zdjecia (tylko czytanie: nic nie zbudowano ani nie uruchomiono; czasy pochodzą z logów i ADR-ów).
Skróty: app = packages/app/src, eng = packages/engine/src, sim = packages/sim/src. Pliki plan-sandbox-miasta.md i plan-arena.md nie istnieją, podstawą był tekst ze zlecenia.

## 1. Założenia fałszywe albo niepełne

### Miasto
| Założenie | Co mówi kod | Skutek |
|---|---|---|
| Cel „0 różnych pikseli” gra kontra sandbox | Neony, dalekie wieże, woda i migotanie idą po zegarze klatek liczonym od startu strony: eng/renderer/mapcity/map-signs.ts:570, eng/renderer/mapcity/skyline.ts:443, eng/renderer/atmosphere.ts:350. Drony w zatrzymanej grze zachowują czas, który już naleciał (eng/renderer/babylon-renderer.ts:500). Para z włazu na deptaku (312, -83) jest losowa i działa także przy `weather=clear` (sim/content/district-m0.ts:138, eng/renderer/steam-vents.ts:12). e2e/npr-perf.spec.ts:255-256 dopuszcza zmianę między dwiema klatkami tej samej gry | Dwa starty tej samej gry też się różnią. Próg z pomiaru gra-gra, metryka jak w npr-perf (`threshold` 0,2 i odsetek pikseli) |
| Sandbox oszczędza „podwójne budowanie miasta” | Od G-1121 miasto tytułu zostaje zbudowane i wraca do nowej gry: eng/renderer/map-city-slot.ts:81 (`park`) i :93 (`revive`) | Zysk na starcie jest mniejszy, niż liczył plan |
| Próg „start najwyżej 30 s” jako łatwy warunek | Sam rozruch do tytułu, czyli jedno miasto i shadery, trwał 28,7-31,4 s (docs/adr/0114-*.md:62, :114, :138). `stepped = true` buduje oba pierścienie w całości, bez zasięgu 700 m (eng/renderer/renderer-loading.ts:61) | Realny cel startu to 30-35 s. Główny zysk daje strona, która nie startuje od nowa |
| `citySettled` wystarcza po ruchu kamery | Sceneria wchodzi po 2 porcje na klatkę (sim/presentation/scenery-sync.ts:8), a `citySettled` liczy tylko to, co już weszło (eng/renderer/renderer-stats.ts:97) | Po dalekim skoku w żywej stronie zdjęcie może powstać przed końcem miasta. Skok dalej niż ok. 100 m: najpierw kafle, potem `RenderSync.reset()`, jak robi `jump`. Ta sama luka jest dziś w tools/zdjecia/src/game.ts:143 |
| Lista wywołań potrzebnych stronie jest pełna | Brakuje trybu TPP: domyślny jest FPP (core/state/domain-state.ts:86, eng/camera/camera-rig.ts:79), a zdjęcia przełączają go przez `toggleCamera`. Brakuje `W3MissionSync` (app/controllers/hud-sync.ts:145), opcji grafiki (app/controllers/compose.ts:200) i drugiego zegara w `renderer.frame` (app/main.tsx:249) | Bez TPP byłaby broń w kadrze i inny cień Seki. TPP jest obowiązkowe, W-3 na jawnej liście wyjątków, opcje grafiki jak domyślne |
| „Zmiana liczby wchodzi bez budowania gry” | Tak będzie tylko dla liczby wpisanej w tekst GLSL. Program jest składany z kilkunastu plików, a część stałych czyta też TS (eng/npr/toon-shader.ts:211-217, :300) | Liczba w TS i bryła: automatyczny build 3-9 s i nowy start strony. Powiedzieć to użytkownikowi wprost |

Potwierdzone:
- `pnpm build` trwa 3-9 s (/tmp/seki-heavy-wait.log). „100 s” pasuje do poleceń łączonych: build z kopiowaniem lub e2e trwał 72-143 s.
- Gra ze zdjęciami zajmowała teraz 2,4 GB (strona) + 1,9 GB (GPU). Maszyna nie ma pliku wymiany, wolne było 6,3 GB.
- Babylon tworzy program ponownie tylko przy zmianie defines (shaderMaterial.pure.js:723).

### Arena
| Założenie | Co mówi kod | Skutek |
|---|---|---|
| `--dev`, czyli Vite z drzewa roboczego | Obiektyw (fov, przesunięcie) jest wpinany przez zamianę zminifikowanego tekstu (tools/zdjecia/src/game.ts:22); w niezminifikowanym kodzie wzorca nie ma i `openGame` kończy się błędem. Build trwa tylko 3-9 s | `--dev` wypada. Arena używa tego samego builda i tego samego procesu co sandbox |
| Osłona może czekać do PR 6 | „Trafienie za osłoną” to pierwsza sytuacja, na którą zgodził się użytkownik. Punkty osłony są jedną tabelą, dziś tylko W-3 (sim/content/cover-points.ts:7), czytaną wprost przez sim/systems/ai/ganger-cover.ts:120 | Osłona idzie zaraz po pierwszej arenie, jako mały PR w sim |
| Panel na telefonie jako osobny duży etap | Zgoda obejmuje link na telefonie | Wystarczą: wybór sytuacji, „powtórz”, pauza, kamera z boku. Reszta później |

Potwierdzone: własny świat przez `chunks` (sim/simulation.ts:148, :160-168), wzór złożenia w packages/app/test/melee-stage.ts:44-60, Render publikuje tylko packages/app/dist. Niesprawdzone: 60 s areny na samych kaflach kliniki.

## 2. Gdzie sandbox pokaże co innego niż gra
1. **Czas neonów, dymu i dronów:** od początku inny. Żywa strona zbiera go godzinami, więc różni się też od samej siebie.
2. **Ludzie:** bez przechodniów i stałych postaci nie ma ich cieni ani zasłaniania. Do testu z grą potrzebne jest `npc=on`.
3. **Pamięć poprzedniej kamery:** szczegóły mebli i ziemi gasną 10 m dalej, niż się zapalają (eng/renderer/mapcity/prop-shapes.ts:141, detail-tiles.ts:32). Kadr zależy więc od poprzedniego kadru, także w grze.
4. **Barwa dzielnicy** przechodzi 2,5 s po przekroczeniu granicy (eng/npr/district-palette.ts:135), a zdjęcie na to nie czeka. Skok przez granicę: `RenderSync.reset()`, jak przy wczytaniu.
5. **W-3 i telefon:** misja W-3 poza sandboxem; ustawienia telefonu tylko przez `quality=low`.
6. **Arena:** brak świateł i nawierzchni miasta oraz podniesienia stóp na chodniku. Ostateczna ocena nóg na mapie, w pełnej grze.

Zasada: sandbox i arena służą do pracy. Ocena końcowa zawsze z `pnpm zdjecia --ci`.

## 3. Wspólne, zrobić raz
| Rzecz | Gdzie |
|---|---|
| Opcje renderera z main.tsx:88-98 (w planach dwie nazwy, `city-renderer.ts` i `game-renderer.ts`) | app/game-renderer.ts |
| Pora dnia wyjęta z hud-sync.ts:268 | app/presenters/time-of-day.ts |
| `renderSync.sync` z 7 argumentami (session-loop.ts:66) | app/world-view.ts |
| Rozdzielenie stron po kaflach startu | app/boot.ts |
| Ręcznie prowadzona strona: stały krok czasu, rysowanie na żądanie, „gotowe”, stop pętli, stałe ziarno `Math.random` | app/stage-page.ts |
| Nagrywający `RenderPort` do testów zgodności | packages/app/test |
| Build pod kluczem źródeł; wzór w tools/character-preview/src/site.ts:28-65 | tools/zdjecia |
| Jeden żywy proces z jedną stroną; przechodzi między `?sandbox` i `?arena` | tools/zdjecia |
| Wpis w tabeli „podgląd, nie gra” | tools/zdjecia |

## 4. Zbędne w pierwszej wersji
- Miasto: numer wersji w gnieździe, dwustopniowe usypianie (wystarczy koniec po 10 min bezczynności), `--sandbox --przed`, sterowanie kamerą dla ludzi, podmiana kreski, bloomu, wody i szyldów, zmiana godziny bez startu.
- Arena: `--dev`, tempo 1/2 i 1/4, „następna klatka”, sterowanie dotykiem, sytuacje rąk, pałki, klęku i chwytu (każda wchodzi z naprawą swojego glitcha).
- Własna kolejka: zamiast nowego mechanizmu dodać pas „podgląd” w tools/heavy.sh, jak istniejący `SEKI_HEAVY_MERGE`.

## 5. Kolejność PR-ów
| PR | Zawartość | Właściciel | Co daje |
|---|---|---|---|
| 0 | Pomiary bez kodu w repo (p. 7) | Infra | decyzja, czy iść dalej |
| 1 | Wspólne wydzielenia w app, bez zmiany działania; krótki ADR | Infra, Architekt | podstawa obu stron |
| 2 | Strona `?sandbox`, test w Node, test kadru w e2e, `pnpm zdjecia --sandbox --dist po=...` w najprostszej postaci: otwórz, zrób, zamknij | Infra, QA | **pierwszy zysk:** start bez tytułu i nowej gry |
| 3 | Żywy proces: automatyczny build, kolejne kadry bez startu, koniec po 10 min, reset przy dalekim skoku | Infra | kolejny kadr bez rozruchu |
| 4 | Podmiana tekstu shadera w żywej stronie | Rendering (uchwyt w fabryce), Infra | **największy zysk** przy shaderach; bez niej nie ma „bez budowania gry” |
| 5 | Arena: plac ze schodami i pochylnią, `stop`, `chod`, `cios`, test zgodności, pasek klatek przez proces z PR 3 | Infra, przegląd Simulation | start paczki nóg (G-2070, G-2071, G-2077) |
| 6 | Osłona z chunka i sytuacje `oslona`, `oslona-ranny` | Simulation, AI / NPC | G-2074, G-2075 |
| 7 | Auto na placu, prosty panel i link na telefon | Infra, UI / HUD | domyka zgodę użytkownika |

- Kolejność „sandbox, potem arena” zapisał użytkownik (docs/decyzje.md:777).
- PR 5 zależy w app tylko od PR 1, a pasek klatek od PR 3. Stronę areny może robić drugi agent równolegle z PR 3-4.
- PR 4 dopiero po wejściu „farby”: ta gałąź zmienia ten sam eng/npr/toon-material-factory.ts i app/boot-params.ts.
- PR 4 nie jest „opcjonalny”, jak w planie miasta. Rezygnacja z niego po pomiarze wymaga powiedzenia tego użytkownikowi.

### Szacowany czas jednej próby (do potwierdzenia w PR 0)
| Zmiana | Dziś | PR 2 | PR 3 | PR 4 |
|---|---|---|---|---|
| Tekst shadera | build 5 + start 35-66 + kadr 15 s, do tego kolejka | ok. 50-55 s | ok. 50-55 s | kompilacja + kadr, ok. 20-25 s |
| Liczba w TS, bryła | jak wyżej | ok. 50-55 s | ok. 50-55 s | bez zmian |
| Sama kamera | nowy start | nowy start | ok. 15 s | ok. 15 s |

Kolejka `seki-heavy` to według planu miasta mediana 259 s, więc ominięcie jej daje więcej niż wszystkie skrócenia startu razem.

Gdy na zmianę pracuje kilku agentów, każde przejście na inny worktree to nowy start ok. 30 s. Dlatego jedna seria należy do jednego agenta, a następny czeka.

## 6. Testy zgodności
1. **Node, każdy PR z kodem:** te same wywołania `RenderPort` z `GameSession` i ze strony (sandbox: po `jump`, `teleport`, `step`; arena: tick po ticku na placu Lublina). Wyjątki na jawnej liście z powodem.
2. **e2e, tylko CI:** jeden kadr z ulicy i jeden z dachu, `weather=clear`, `crowd=off&traffic=off&models=off&npc=on`, stała kolejność kadrów w obu stronach. Kadr z ulicy bez włazu z parą w polu widzenia.
3. Próg: najpierw gra kontra gra trzy razy, potem próg nie wyższy niż ten szum, metryka z npr-perf. Test musi paść po celowym usunięciu pory dnia.
4. Oba starty w osobnych `beforeAll`: w CI tytuł i nowa gra zajmowały 52-63 s z 90 s limitu (e2e/npr-perf.spec.ts, komentarz przy nadbudowach; playwright.config.ts:100).
5. Rozjazd naprawia się przeniesieniem wywołania do wspólnego kodu, nigdy podniesieniem progu.

## 7. Pomiar przed budową (po 3 razy, spokojna maszyna)
| Pomiar | Próg | Gdy gorzej |
|---|---|---|
| Start próbnej strony do pierwszego kadru `mega` | 35 s | sam start nie uzasadnia strony; sprawdzić, czy wystarczy nie zamykać pełnej gry |
| Pamięć strony i GPU | 3 GB | podgląd zajmuje ciężkie miejsce albo idzie na GitHub |
| Drugi kadr bez startu, 1280x720 i 640x360 | bez progu | dobrać rozmiar do pracy |
| Kompilacja toona po podmianie tekstu | 10 s | PR 4 traci sens, decyzja z użytkownikiem |
| Szum gra kontra gra | wyznacza próg testu | - |
| Arena: 60 s symulacji na kaflach kliniki (Node) | brak „tile is not loaded” (sim/content/lublin/tile-registry.ts:48) | wczytać całą mapę |

**Kontrola pomysłu:** podmianę shadera i żywą stronę da się najpierw wypróbować na pełnej grze, bez strony sandboxa (`openGame` już trzyma otwartą grę). Jeśli pełna gra mieści się w pamięci, PR 3 i 4 dają zysk niezależnie od PR 2.

## 8. Do decyzji użytkownika
1. **Miejsce na podgląd.** Rysowanie bez karty graficznej zajmuje wszystkie rdzenie, a zasada z 26.12 mówi o dwóch ciężkich pracach i zakazie poszerzania kolejki (.claude/agents/orchestrator.md:107). Polecam: jedno osobne miejsce „podgląd”, rysujące tylko na polecenie. Bez zgody sandbox idzie przez `seki-heavy` i traci większość zysku.
2. **Zakres „bez budowania”.** Dosłownie dotyczy tekstu shadera. Liczby w TS i bryły przechodzą przez automatyczny build ok. 5 s i nowy start strony.
