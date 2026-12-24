fix(core,engine,app): poświata pościgu po wczytaniu, spóźniona praca starej gry nic nie robi (H1, P3 i P4)

Naprawia: G-1520, G-1990, G-1993, G-1994

## Co widzi gracz
- Gra wczytana w pościgu ma od razu czerwono-niebieską poświatę na brzegach ekranu, taką jak przed zapisem.
- Wyjście do menu i nowa gra są ostateczne. Slot odczytany za późno nie podmienia już gry, a z dwóch szybkich wczytań liczy się ostatnie.
- Bilet metra, który czekał na kafle mapy, nie wiezie ani nie obciąża gry wczytanej w międzyczasie.
- „Autozapis” poprzedniej gry nie odzywa się w nowej ani w menu. Nieudany zapis nadal podaje powód.

## Zmiana
- **Port:** `EffectDescriptor` ma rodzaj `heat { level, searching }`, a `GameplayFxEvent` go traci. Zdarzenie idzie przez `RenderPort.playEffect`, po wczytaniu wysyła go `HudSync.reset`, tak jak dopalacz. Zdanie w ADR-0030.
- **Numer startu** (`SessionFlow.askStart`): bierze go nowa gra, wczytanie, zapis startowy, skok debugowy i wyjście do tytułu. Wygrywa ostatni.
- **Numer gry** (`SessionFlow.thisGame`): rośnie przy podmianie i przy wyjściu do tytułu. Pytają o niego bilet metra i autozapis. Jest osobny, bo wczytanie pustego slotu nie może zabrać biletu trwającej grze.
- `failed()`, `inFlight = false` i `busy: false` zostają bezwarunkowe.

Bez zmiany schematu zapisu i złotych hashy. Bez nowych pól w `Controllers`, `CameraRig` i `BabylonRenderer`, bez zmian w `main.tsx`.

## Testy
- `heat-glow-load-session`, `late-load-session`, `late-ticket-session` i `late-autosave-session` w `packages/app/test`. Każdy pada bez swojej poprawki.
- `renderer-clear-state`: każdy pozostały moment całej klatki gaśnie sam w 3 s bez `clear()`.
- Mutacje: `docs/mutacje/h1-p3p4.json`, 26 z 26 pada; zmiana nie ma nowych progów liczbowych (`--auto-progi`: 0 kandydatów).

## Nie sprawdzono
- Prawdziwy telefon i wolny IndexedDB w przeglądarce: opóźnienia są w testach, z magazynem, który odpowiada na żądanie testu.
