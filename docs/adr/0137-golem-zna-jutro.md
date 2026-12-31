# ADR-0137: Golem zna jutro, czyli prognoza pogody w oknie czekania

Status: Przyjęty (22.12, decyzja użytkownika: „Zgadzam się że wszystkimi rekomendacjami z przeglądów adr”, `docs/decyzje.md`, „Przegląd otwartych ADR-ów: osiem odpowiedzi”, pkt 1). Wyróżnik 1. E1 zrobiony 23.12 (gałąź `feat/golem-prognoza`: `core/src/world/{forecast,weather-senses}.ts`, `app/src/presenters/forecast.ts`, `ui/src/wait/forecast.tsx`); E2 czeka na ADR-0135 E1, E3 na osobną zgodę użytkownika. Właściciele: Core Domain (`packages/core/src/world`), UI / HUD, Infra (`packages/app`). Dotyczy ADR-0112 (pogoda), ADR-0017 (czekanie), ADR-0135 (nazwa Golem), ADR-0110 (cicha droga). Stan kodu: `origin/main` b7e719bf, ścieżki od `packages/`.

## Kontekst
- Pogoda jest czystą funkcją ziarna i zegara (`core/src/world/weather.ts:122`), więc jutro da się policzyć dokładnie, bez zapisu i bez losowania.
- Pogoda już zmienia skradanie. Mgła i smog skracają wzrok strażników i załóg radiowozów, najniżej do 40% (`sim/src/systems/ai/weather-sight.ts:20-22`). Deszcz skraca zasięg, z jakiego słychać kroki, najniżej do 50% (`weather-hearing.ts:20-23`). Burza podnosi koszt hakowania (`core/src/hacking/netrun.ts:39-46`). Gra nigdzie tego nie pokazuje.
- Czekanie działa: 1–24 pełne godziny jednym skokiem (`app/src/controllers/wait-controller.ts:21`, `sim/src/world/story-commands.ts:58`).
- Między celami aktu I gracz ma mało do roboty (`docs/plany/trasa-2h.md`). Wybór godziny wejścia daje mu decyzję przed zleceniem.

## Wzorzec
- **Prognoza jako odczyt funkcji czasu** (value noise po czasie z ADR-0112): ta sama funkcja z późniejszym zegarem. Symulacji nikt nie liczy naprzód.
- **Pewna zapowiedź zamiast szansy**, jak prognoza w „The Legend of Zelda: Breath of the Wild”. Różnica: pokazujemy też skutek dla wzroku i słuchu strażników, a godzinę wybiera się w tym samym oknie.
- **Czysta funkcja widoku** (presenter): `app` zamienia odczyt na dane dla UI, a UI nie zna `sim` (ADR-0001).

## Decyzja
1. Okno czekania pokazuje pasek następnych 24 godzin z pogodą. Pasek jest suwakiem: godzinę wybiera się na nim palcem lub myszą, a podziałka pokazuje 00:00, 06:00, 12:00 i 18:00. Wybrana godzina ma znacznik i jeden wiersz: pogoda, do kiedy potrwa, wzrok i słuch strażników w procentach zwykłego zasięgu.
2. Pogoda i jej skutek mają **jedno źródło w `core`**. Wzory `sightShareIn` i `hearingShareIn` przechodzą z `sim` do `core`, a `sim` je stamtąd bierze. Kopii wzorów nie ma.
3. Obiecujemy **tylko pogodę i jej skutek**. O patrolach okno milczy, bo strażnik wciągnięty w akcję schodzi z rozkładu.
4. Nagłówek to „Prognoza” / „Forecast”. Nazwę „Golem” wprowadza dopiero ADR-0135.
5. Bez zmian w regułach symulacji, zapisie i złotym hashu.

## Dane do budowy (22.12)

### Stan na main
Gotowe: pogoda, jej skutki, okno czekania z klawiaturą i dotykiem, test e2e okna w 800 × 370 i 667 × 375 (`e2e/wait-window.spec.ts`). Brak: prognozy w `core`, pola w `WaitVm` (dziś tylko `clockSeconds`, `ui/src/store/wait-vm.ts:5`), paska i tekstów.

### Etapy
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Pliki |
|---|---|---|---|---|
| E1 (zrobione 24.12, #2058) | Prognoza w `core`, przeniesienie dwóch wzorów, pole `forecast` w `WaitVm`, pasek i wiersz w oknie, teksty pl i en, `changelog.d` | M | #2017 | `core/src/world/forecast.ts` (nowy), `sim/src/systems/ai/weather-sight.ts`, `weather-hearing.ts`, `app/src/controllers/wait-controller.ts`, `ui/src/store/wait-vm.ts`, `ui/src/wait/*`, `ui/src/i18n/{pl,en}/wait.ts` |
| E2 | Nagłówek „Golem v.XIV” i jedna kwestia Golema przy oknie | S | E1, ADR-0135 E1 | `ui/src/i18n/{pl,en}/wait.ts` |
| E3 | Przy przyjętym zleceniu znaczniki godzin, w których cicha droga ma najdłuższą przerwę | M, tylko po osobnej zgodzie użytkownika | E1, cicha droga G-1851 | do ustalenia |

### Wartości
| Co | Wartość | Źródło |
|---|---|---|
| Zakres paska | od zegara okna do +24 h | kod: `MAX_HOURS` 24 |
| Krok próbki | 5 minut gry, 289 odczytów | pomiar niżej |
| Koszt otwarcia okna | ok. 0,6 ms w Node na maszynie agenta; na telefonie nie mierzono, więc liczyć raz przy otwarciu | pomiar 22.12 |
| Wzrok | `max(0,4; 1 − 0,5 × mgła − 0,3 × smog)` | kod |
| Słuch | `1 − 0,5 × √deszcz` | kod |
| Zaokrąglenie | do 1 punktu procentowego | propozycja: tyle mieści wiersz na telefonie |
| Wyróżnienie dobrej pory | wzrok albo słuch najwyżej 70% | propozycja: łapie mgłę i deszcz, pomija mżawkę (ok. 85% słuchu) |
| Wysokość paska | 28 px, a do 500 px wysokości ekranu 20 px | propozycja, sprawdzić na zrzutach |
| Ikona w odcinku | od 28 px szerokości, węższy ma sam kolor | propozycja: przy karcie 420 px to ok. 2 h |

Pomiar pogody (22.12, wzory z main, 8 ziaren po 240 dni): wzrok jest skrócony do 70% lub niżej przez 9,5% czasu, wzrok albo słuch przez 24%, mgła wypada w 76% dni, a taką porę ma 98% dni. Na dobę przypada średnio 16 odcinków pogody, najwięcej 28. **29% odcinków nie obejmuje żadnej pełnej godziny**, więc 24 kolumny godzinowe by je zgubiły; stąd krok 5 minut.

Rzeczy, których brief nie mówi wprost:
- **Czekanie idzie o pełne godziny od teraz.** O 21:10 osiągalne są 22:10, 23:10 i tak dalej. Znacznik stoi na chwili `zegar + n × 3600`, a nie na równej godzinie, i dla niej liczone są procenty.
- **Jedna minuta gracza to godzina gry** (`core/src/time/game-clock.ts:13`). Mgła trwa w połowie przypadków do 110 minut gry, czyli niecałe 2 minuty grania. Dlatego wiersz musi podać koniec pogody, np. „05:10: mgła do 09:55 · wzrok 50% · słuch 100%”. Bez tego gracz czeka daleko od celu i trafia na czyste niebo.
- Odcinek dochodzący do 24 h pokazuje „co najmniej do”, bo dalej nie liczymy.
- Kolor nie może być jedyną informacją: wiersz tekstu jest zawsze, a pasek ma opis dla czytnika.

### Test przyjęcia E1
1. `core/test/forecast.test.ts`: ziarna 1, 7 i 2024, dla każdego 1000 kolejnych godzin; pogoda i oba udziały z prognozy równe odczytowi `weatherAt` w tej chwili. Granice: +0 h, +24 h, przejście 23:59 na 00:00, odcinek dłuższy niż doba. Dziś pada, bo funkcji nie ma.
2. `app/test/wait-session.test.ts`: na ziarnach 1, 7 i 2024 otwórz okno, zapamiętaj wiersz dla 1, 8 i 24 h, zaczekaj, porównaj z `weatherSightShare` i `weatherHearingShare` w grze: różnica najwyżej 1 punkt procentowy po jednym kroku. Powtórz po zapisie i wczytaniu.
3. Przykład do testu i zrzutu: ziarno 7, nowa gra o 21:00, czekanie 8 h daje 05:00, mgłę, wzrok 50%, słuch 100%; mgła trwa od ok. 03:25 do 09:55.
4. Jeden wzór: `grep` na `FOG_SIGHT_LOSS` i `RAIN_HUSH` znajduje definicję tylko w `core`.
5. `ui/test/wait-window.test.tsx`: strzałki i suwak przesuwają znacznik i wiersz; próg 70% z obu stron (69% i 71%).
6. `e2e/wait-window.spec.ts`: karta mieści się w 667 × 375, 800 × 370 i przy szerokości 400 px, przyciski mają co najmniej 44 px. Zrzuty pl i en obejrzane przed commitem.

### Przypadki brzegowe
- **Zegar stoi** przy otwartym oknie, więc prognozę liczy się raz przy otwarciu.
- **Wczytanie zapisu:** ziarno i zegar są w zapisie, prognoza wychodzi ta sama. Okna otwartego przed wczytaniem nie przenosimy.
- **Czekanie zablokowane** (walka, pościg, alarm): okno się nie otwiera, prognozy nie widać. Tak zostaje.
- **Strona testowa `?weather=`** trzyma pogodę tylko w obrazie. Prognoza bierze prawdziwą, tak jak symulacja (`app/src/controllers/compose.ts:190`).
- **Pad i klawiatura:** bez nowych klawiszy, działa dzisiejsze przesuwanie godzin.

### Zapis i złoty hash
Bez zmian. E1 przenosi dwa wzory z `sim` do `core` bez zmiany działań. Gdyby hash się ruszył, to błąd przeniesienia i PR wraca do autora.

### Czego nie wiadomo
- Czy gracz nie będzie zawsze czekał do świtu: 86% czasu ze wzrokiem do 70% wypada między 3:00 a 11:00 (pomiar 22.12, 3 ziarna). Ocena użytkownika po grze; hamulcem są zlecenia z godziną.
- Czy okno ma mówić też o droższym hakowaniu w burzy. Propozycja: tak, jednym słowem w wierszu, jeśli zmieści się na 667 px (zrzut).
- Czy robić E3 (użytkownik, po E1).
