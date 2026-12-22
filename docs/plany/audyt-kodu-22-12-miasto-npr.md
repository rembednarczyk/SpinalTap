# Audyt miasto-npr (M)

Sha: 021e05fd027a64ab76e6c73906a0825cef956b21 (main, 22.12.2026). Rejestr porównany z worktree rejestr-1374 (do G-1887).

## Podsumowanie
Osiem ustaleń: S1 0, S2 0, S3 1, S4 7. Jedyny błąd widoczny w zwykłej grze to M1: wygląd dopalacza zostaje po wczytaniu, nowej grze i śmierci. Potwierdziła go sonda na całym `BabylonRenderer` z NullEngine. M2 (cały atlas nazw wysyłany do GPU przy każdej nowej nazwie) ma zmierzoną liczbę wysyłek, ale nie czas klatki, więc dostał S4. Zwalnianie siatek, materiałów i lamp w przeczytanych widokach (W-3, Alchemia, metro, pokoje, scena CK, komórki miasta) nie wykazało wycieków poza M4. Odtworzenie kontekstu WebGL wygląda poprawnie w kodzie Babylona, nie było sprawdzane na żywo. Shaderów nie uruchamiano na GPU. Duża część czystej geometrii i tabel nie była czytana (lista na końcu).

## Tabela
| ID | Waga | Pewność | Plik:linia | Skrót |
|---|---|---|---|---|
| M1 | S3 | sonda | engine/src/renderer/screen-fx.ts:502 (`clear`), :220-223 | wygląd dopalacza zostaje po wczytaniu, nowej grze i śmierci |
| M2 | S4 | liczba: sonda; koszt: prawdopodobne | engine/src/renderer/mapcity/map-signs.ts:448-463 | cały atlas nazw 1024×2048 z mipmapami wysyłany przy każdej nowej nazwie |
| M3 | S4 | sonda (stan systemu cząstek) | engine/src/renderer/rain-weather.ts:35-36 | deszcz wznowiony tuż po zatrzymaniu nie rusza |
| M4 | S4 | sonda | engine/src/effects/gameplay-post.ts:140-145 | lista passów kamery rośnie o pusty wpis przy każdym trafieniu |
| M5 | S4 | ślad w kodzie | engine/src/renderer/mapcity/map-city.ts:216 (por. :186) | zniknięcie budynku nie odświeża przęseł po drugiej stronie ulicy |
| M6 | S4 | prawdopodobne | engine/src/renderer/mapcity/map-signs.ts:96, 134, 143, 216; signage.ts:119; atmosphere.ts:179 | `pow` z możliwej ujemnej podstawy i odwrócony `smoothstep` |
| M7 | S4 | ślad w kodzie; koszt nie zmierzony | engine/src/renderer/mapcity/street-props.ts:180-205 | dalekie meble i wszystkie poświaty budowane w jednej klatce (klasa G-793) |
| M8 | S4 | ślad w kodzie; koszt nie zmierzony | engine/src/renderer/alchemia/gallery-detail-view.ts:48-62 | towary galerii Alchemii pieczone w jednej klatce (klasa G-793) |

Właściciel wszystkich: Rendering / NPR (`packages/engine`); M1 także Infra (`packages/app`), jeśli stan ma być odsyłany po wczytaniu.

## Szczegóły

### M1 (S3) Wygląd dopalacza zostaje po wczytaniu
- Efekt `overdrive` ustawia trzy stany: `grading.setOverdrive`, `speedLines.active`, `rain.system.updateSpeed` (screen-fx.ts:220-223). `ScreenFx.clear()` czyści lasery, smugi, wybuchy, skan i ciepło, tych trzech nie.
- Wyłącza je tylko `AbilityEnded` (app/src/presenters/combat.ts:99), a symulacja wysyła je, gdy `activeTime` spada do 0 w tej samej symulacji (sim/src/systems/ability-system.ts:30). `replaceSimulation` (app/src/session-flow.ts:140) tworzy nową, z `activeTime` 0 z zapisu, więc zdarzenia nie ma.
- Scenariusz: gracz włącza dopalacz (4 s), ginie albo wczytuje zapis lub zaczyna nową grę przed jego końcem. Nowa gra ma wyprane kolory, linie prędkości i zwolniony deszcz, aż do końca następnego użycia dopalacza. Nowa gra bez wszczepu nie ma jak go wyłączyć.
- Sonda: po 1 s dopalacza grading 1,00, linie 0,99, krok deszczu 0,005; 20 s po `clear()` nadal 1,00, 1,00 i 0,005 (norma 0,0167).
- Próba obalenia: `renderSync.reset`, `hud.reset` i pozostałe resety w `replaceSimulation` nie wysyłają `overdrive`; jedyne dwa miejsca z `kind: "overdrive"` w app to combat.ts:96 i :99.
- Odwrotnie: zapis zrobiony w trakcie dopalacza wczytuje się bez jego wyglądu (drobne).
- Poprawka: `clear()` wyłącza te trzy stany; app po wczytaniu włącza je, gdy `activeTime > 0`. Test na `nullRenderer`.

### M2 (S4) Atlas nazw wysyłany w całości przy każdej nazwie
- `slotFor` rysuje wiersz i od razu woła `names.update()`; Babylon robi wtedy `texImage2D` całego płótna 1024×2048 i `generateMipmap`.
- Sonda na `NameRows` i prawdziwej scenerii Lublina: start 60 nazw; nowe nazwy przy kolejnych zmianach wyboru na linii prostej Krakowskie, Stare Miasto: 0, 1, 2, 5, 8, 16, 19, 8, 9, 4, 3; druga linia (600,0 do 2500,400): 9, 4, 3 i mniej. To liczba nazw wybranych, czyli górna granica wysyłek. Komórki budują się w plasterkach, więc wysyłki mogą się rozłożyć na kilka klatek.
- Skutek (prawdopodobny, nie zmierzony): przycięcie przy wejściu w nową okolicę i dłuższe ładowanie, najbardziej na telefonie.
- Poprawka: oznaczyć atlas jako brudny i wołać `update()` najwyżej raz na klatkę, przed rysowaniem.
- Rejestr: G-142 dotyczy rozmiaru atlasu, G-793 ogólnego przycięcia; tej przyczyny tam nie ma.

### M3 (S4) Deszcz nie wznawia się tuż po zatrzymaniu
- W Babylonie `isStarted()` zwraca prawdę po `stop()`, dopóki żyją krople. `apply()` pomija wtedy `start()`, a ponawia próbę dopiero przy następnej zmianie poziomu o co najmniej 0,005 albo wejściu lub wyjściu z metra.
- Sonda: poziom 0, potem 1 bez klatek pomiędzy daje `_stopped` true przy pełnym `emitRate`; następna zmiana, też przy żywych kroplach, nie pomaga.
- Scenariusz: skok pogody sucho i znów deszcz albo bardzo krótkie wejście do wagonu, w czasie życia kropli (ok. 0,8 s). Wyzwalacze w zwykłej grze są rzadkie, stąd S4.
- Bramki nie łapią: atrapa w `rain-weather.test.ts` ma `isStarted` false od razu po `stop`.
- Poprawka: własna flaga działania zamiast `isStarted()`, jak w `SteamVents`.

### M4 (S4) Lista passów kamery rośnie
- `attachPostProcess` bez miejsca dopisuje na koniec, a `detachPostProcess` tylko zeruje wpis. Każde włączenie efektów trafienia, skanu, zrywu i hakowania zostawia pusty wpis; lista jest przeglądana co klatkę.
- Sonda: długość 1, po 100 włączeniach 101. Skutek jest mały nawet po długiej grze.
- Poprawka: zapamiętać miejsce, jak `PassGate`.

### M5 (S4) Przęsła do budynku, którego już nie ma
- `spawn` budynku oznacza komórki w promieniu `SPAN_MAX` (34 m), `despawn` tylko 1 m. Komórka po drugiej stronie ulicy zachowuje przęsło do budynku, którego kafel odszedł, aż coś innego ją przebuduje.
- Dzieje się na krańcu wczytanego obszaru, więc zwykle daleko od gracza.
- Poprawka: ten sam promień przy zniknięciu budynku.

### M6 (S4) Niezdefiniowane działania w shaderach
- `pow(across, …)`, `pow(uv.y, …)`, `pow(1.0 - uv.y, …)` bez `max(…, 0.0)`: przy MSAA interpolacja na krawędzi trójkąta może wyjść lekko poza 0..1, a `pow` z ujemnej podstawy jest niezdefiniowane (możliwy NaN, czyli czarny lub jasny piksel, który rozlewa poświata). Linie 96 i 134 mają `smoothstep` z pierwszym progiem większym od drugiego, też niezdefiniowany w GLSL ES.
- Nie widziano tego na żadnym urządzeniu; to ryzyko, nie potwierdzony glitch.
- Poprawka: `max(x, 0.0)` i `1.0 - smoothstep(małe, duże, x)`.

### M7 (S4, klasa G-793) Meble uliczne poza plasterkami
- `flush()` przebudowuje w jednej klatce dalekie siatki wszystkich brudnych bloków, a po każdej zmianie `halos.build` składa poświaty wszystkich bloków od nowa. Komórki miasta obok są krojone na plasterki.
- Raczej dopisek do G-793 niż nowy wpis. Poprawka: jeden blok na plasterek, poświaty na blok.

### M8 (S4, klasa G-793) Towary galerii Alchemii
- `build()` piecze cały wystrój galerii i sklepów frontu przy pierwszym pokazaniu, w jednej klatce.
- Raczej dopisek do G-793. Poprawka: `SlicedBake`, który już jest w mapcity.

## Znane, nieliczone jako nowe
G-142 (rozmiar atlasu), G-793 (przycięcie przy zmianie dzielnicy), G-1140 (koszt sprawdzania dachu), G-1362 (precyzja `podHash`), G-1604 (komórki po szybkim ruchu kamery), G-1720.

## Sprawdzone i odrzucone
- Pusty „bliski” zlew komórki: ściany, dach lub markiza są zawsze.
- Stan misji W-3 i hologram fary po wczytaniu: app porównuje stan i wysyła go ponownie.
- Lampy W-3, Alchemii, parkingu, P-2, kapsuły, pokoi i sceny CK, para, błyski i wybuchy, dalekie miasto, skórki city-kit, przejazd metrem przy `clear`: bilans dodania i zwolnienia się zgadza.
- Utrata kontekstu WebGL: Babylon odbudowuje tekstury i ponawia cele renderowane raz (tylko odczyt kodu).

## Poza zakresem
Brak.

## Sondy
`sondy/zz-audyt-m.test.ts`, `sondy/zz.config.ts`, wynik `sondy/sonda.log`. NullEngine, bez GPU; własny worktree, usunięty po pracy.

## Pliki przejrzane
- renderer: map-city-slot, mesh-sink, dressing, screen-fx, stage, atmosphere, sky-haze, rain-weather, indoor-fade, signage, wet-probe, wet-asphalt, city-kit-loader, lasers, steam-vents, babylon-renderer (od l. 90), metro-ride, metro-cast, city-kit, city-props, kit-props, kit-rotors, far-city, renderer-loading, start-prep, pass-warmup, scenery-held, interior-batch, scan-highlight.
- mapcity: map-city, map-cells, cell-builder, cell-queue, cell-stream, cell-plan, cell-ground, sliced-bake, frame-slice, detail-tiles, terrain-tiles, map-water, water-field, sign-room, map-look, scene-lamps, scene-lamp-halos, lamp-halos, prop-halo, lamp-streak-feed, robodogs, map-reach, name-rows, map-furniture, street-props, prop-block, prop-poles, prop-obstacles, interior-mode, map-city-stats, map-signs, skyline, skyline-guard, skyline-life, content-prep, map-entries (część).
- tessen-w3: w3-view, w3-fx, w3-lights, w3-prop-bake, w3-line-anim (część), w3-line-geometry (część).
- alchemia: alchemia-view, alchemia-interior, gallery-detail-view, pavilion-lamps, parking-view, parking-traffic, p2-view, neon-letters, front-signs, alchemia-far i alchemia-lights (części).
- metro: platform-view, pavilion-signs, platform-signs. rooms: room-interior, room-lights, capsule-room-view. ck-stage: ck-stage-view, ck-stage-lights.
- npr: moon-shadow, shadow-maps, shadow-fit, wet-reflection, toon-wet-ground, line-art, msaa, pass-gate, contact-shade-pass, contact-shade, graphics-effects, quality, outline, gbuffer-formats, speed-lines, grading, toon-shader, toon-city, water-mask, lamp-streaks, detail-layers (część), detail-textures, toon-material, toon-material-factory, toon-scene-uniforms, toon-environment, toon-point-lights, lighting, weather-haze, light-focus, district-palette.
- effects: gameplay-post, gameplay-fx, flash-limiter, effects, explosion-fx, explosion-state, muzzle-fx, muzzle-state, trail-meshes, trails, rain.

## Nieprzejrzane
- alchemia, czysta geometria i dane: alchemia-geometry, arkady, deptak, escalator, foodhall, plaza, roof, shop, storey-facade, gallery-cull, green-slope, ivy-curtain, p2, parking i pavilion (geometria i far), underground-cull, venue-signs.
- tessen-w3: w3-dress, w3-drones, w3-inside-geometry, w3-interior-cull, w3-kit, w3-lettering.
- metro: pavilion-bake, pavilion-dress, pavilion-frame, pavilion-roof, platform-plan, platform-roof, metro-plan. Też ck-stage-plan, capsule-geometry, city-kit-data (część), renderer-stats, prop-views i props (częściowo pierwszy audyt).
- npr: detail-kit, body-dither, presets.
- mapcity: terrain-index, map-index, canyon-*, facade-*, sign-plan, screen-glsl, skyline-bodies, skyline-layout, ground-plan, ground-cut, modele prop-*, steps*, deck-plan, fara-*, festoon, beacon, construction/**, landmarks/**, geometria wielokątów.
- drones/** (pierwszy audyt).
- Gra w przeglądarce, prawdziwe GPU i telefon.
