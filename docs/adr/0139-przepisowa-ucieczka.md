# ADR-0139: Przepisowa ucieczka

Status: Przyjęty, w kolejce (22.12, kolejność z przeglądu ADR-ów, sekcja 6, przyjęta przez użytkownika, `docs/decyzje.md`). Budowa dopiero po trzech rzeczach z ADR-0116: przeczesywaniu ulic (6k), tempie pościgu (6i) i naprawie zegara szukania (G-1894). Podział H4 i G-1863 są już w main. Niczego z tego ADR-u nie ma jeszcze w kodzie. Właściciel: Simulation / ECS (`packages/sim`), reguły w `packages/core/src/crime`. Dotyczy ADR-0116 (pościg), ADR-0133 (prędkości pasów), ADR-0029 (poszukiwanie). Stan kodu: `origin/main` b7e719bf, ścieżki od `packages/`. Kod czytany, nic nie uruchamiano.

## Kontekst
- Użytkownik wybrał „Szybciej zawsze” (22.12): radiowóz trzyma tempo Seki, więc na prostej już się nie ucieknie. Potrzebna jest druga droga.
- Dziś w czasie poszukiwania załoga poznaje ją natychmiast, w każdym aucie i przy każdej jeździe, z 40 m: patrol na trasie w `sim/src/systems/police-patrol-system.ts:56` (`hunted` daje `seen = 1`), a radiowóz na wezwaniu w `police-sight.ts:34` (`unitSees`).
- Gra umie już rozpoznać jazdę po chodniku i pod prąd od 4 m/s na odcinku 5 m (`sim/src/world/reckless.ts:18-20`) oraz najbliższy pas (`world/police-lanes.ts:24`).

## Wzorzec
- **Wtopienie się w tłum** (social stealth z „Assassin's Creed” i Hitmana): kryje zachowanie zgodne z otoczeniem. Tu tłumem jest ruch uliczny.
- **Miernik podejrzenia strażnika** (ADR-0069), który rośnie na widoku i spada poza nim. Załogi patroli już go mają (`PatrolWatch.seen`).
- **Przepisy jako powód do pościgu** (pierwsza „Mafia” karze za prędkość). Różnica: u nas przepisowa jazda pomaga zgubić pościg.

## Decyzja
1. Reguła działa **tylko w fazie poszukiwania i tylko za kierownicą**. W czasie kontaktu wszystko zostaje jak dziś.
2. **Jazda przepisowa:** załoga poznaje Seki dopiero z 20 m i po 3 s patrzenia.
3. **Wykroczenie** (chodnik, pod prąd, za szybko): załoga poznaje ją od razu z 40 m, jak dziś.
4. Reguła obejmuje oczy **załóg w radiowozach**: patroli i jednostek na wezwaniu. Drony, kamery i strażnicy pieszo widzą jak dziś.
5. Skradziony radiowóz nie chowa się w ruchu. Zmiana auta, światła i kierunkowskaz to późniejsze etapy.

## Dane do budowy (22.12)

### Stan na main
Gotowe: wykrywanie wykroczeń, prędkości pasów, wzrok załóg, krąg szukania 150 m na minimapie, prędkościomierz (`ui/src/hud/vehicle-dash.tsx`). Brak: przeczesywania ulic. Bez niego radiowozy stoją przy ostatnim miejscu kontaktu, a reguła nie ma okazji zadziałać.

### Etapy
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Pliki |
|---|---|---|---|---|
| E1 | Czysta reguła „jedzie przepisowo” i rozpoznanie przez załogi, bez interfejsu | M | ADR-0116: 6i, 6k i G-1894 | `core/src/crime/blend.ts` (nowy), `sim/src/world/reckless.ts`, `systems/police-patrol-system.ts`, `systems/police-sight.ts`, `world/context.ts` |
| E2 | Znak przy prędkościomierzu: wtopiona albo wykroczenie, limit pasa, teksty pl i en, samouczek, `changelog.d` | S | E1 | `app/src/presenters/vehicle-hud.ts`, `ui/src/hud/vehicle-dash.tsx`, `ui/src/i18n/{pl,en}` |
| E3 | Zmiana auta poza wzrokiem policji: 8 m i 4 s | S | E1, ocena użytkownika | `core/src/crime/blend.ts`, `sim/src/systems/vehicle-system.ts` |
| E4 | Przejazd na czerwonym jako wykroczenie; robi go PR ADR-0133 P3d, tu tylko sprawdzenie testem | bez osobnego PR-a | ADR-0133 P3d, E1 | `sim/src/world/reckless.ts` |

E1 i E2 wychodzą do gracza razem, bo bez znaku nie wie on, dlaczego go poznano.

### Wartości
| Co | Wartość | Źródło |
|---|---|---|
| Rozpoznanie przy jeździe przepisowej | 20 m i 3 s | propozycja z przeglądu, bez pomiaru |
| Rozpoznanie przy wykroczeniu | 40 m, od razu | kod: `PATROL_SIGHT` |
| Zapominanie poza widokiem | 0,5 na sekundę | kod: `DRAIN` patrolu |
| Za szybko | ponad 1,15 prędkości pasa (na głównej 13,5 m/s, czyli od 56 km/h) | propozycja: tyle samo, co agresywny cywil w ADR-0133 |
| Pas, z którego bierze się limit | najbliższy, do 2,5 m od osi | kod: `CARS_LANE` |
| Poza pasem i poza chodnikiem (parking, podwórze) | przepisowo do 20 km/h | propozycja: jak strefa zamieszkania (decyzja 21.12) |
| Postój w aucie | przepisowo | propozycja: zaparkowane auto też kryje |
| Czas od zgubienia do działania reguły | 3 s bez kontaktu | propozycja: jeden krok za rogiem nie może uczynić jej niewidzialną |
| Pogoda | mnoży oba zasięgi | kod: `weatherSightShare` |
| Czas szukania | 20, 30 i 40 s na poziom, razem 20, 50 i 90 s | kod: `HEAT_SEARCH_SECONDS` |

Co z tego wychodzi (obliczone):
- **Radiowóz z naprzeciwka** przy 13,5 m/s z obu stron przejeżdża 20 m w 0,7 s, więc jej nie pozna.
- **Radiowóz jadący za nią** i szybszy o 3 m/s ma ją w 20 m przez ok. 6,7 s, więc ją pozna. Trzeba skręcić.
- **Stanie w kolejce** z radiowozem tuż za sobą kończy się rozpoznaniem po 3 s. Inne auta nie zasłaniają wzroku, bo promień wzroku liczy tylko bryły stałe (`sim/src/world/hitscan.ts`, `lineOfSight`). Obietnica „jedzie w sznurze aut” sprawdza się więc przy mijaniu, a jazda razem z radiowozem ją zdradza.

### Test przyjęcia E1
`sim/test/police-blend.test.ts`, prosty pas testowy bez miasta, patrol i Seki w aucie, poszukiwanie od 3 s, dron wyłączony, ziarna 1, 7 i 2024:
1. Poziom 3, 20 s jazdy z limitem 25 m przed patrolem: zero kontaktów. Dziś pada, kontakt jest w pierwszym kroku.
2. To samo pod prąd: kontakt w ciągu 1 s.
3. Progi z obu stron: 19 m daje kontakt po 3 s (±0,1 s), 21 m żadnego przez 20 s; 1,14 limitu jest przepisowe, 1,16 już nie; 2,9 s po zgubieniu poznają ją jak dziś, 3,1 s po zgubieniu działa reguła. Do każdego progu dwie mutacje (×0,5 i ×3).
4. Mijanka z naprzeciwka 13,5 na 13,5 m/s: zero kontaktów.
5. Kontakt trwa: przy ciągłym widoku radiowóz 30 m za nią nie gubi jej, choć jedzie przepisowo.
6. Balans na 8 ziarnach: przepisowa jazda po zgubieniu wzroku kończy poziom 2 w medianie do 80 s (cel z przeglądu ADR-0116), a prosta ucieczka z pełną prędkością nie jest szybsza.

### Przypadki brzegowe
- **Spadek poziomu** ustawia nowy zegar szukania. Czas bez kontaktu liczyć osobno, nie z `searchLeft`, bo reguła wyłączałaby się na 3 s przy każdym spadku.
- **Wczytanie zapisu:** czas bez kontaktu i miernik rozpoznania zaczynają od zera, jak dziś cała uwaga patroli. Najwyżej 3 s ostrożniej dla gracza.
- **Zwolniony czas:** miernik idzie czasem świata, jak w patrolu. Zegar szukania biegnie dziś czasem kroku (`crime-system.ts`, `tickHeat`). Najpierw ta poprawka: G-1894, osobny wiersz etapów w ADR-0116.
- **Wysiadanie w trakcie szukania:** pieszo działa dzisiejszy wzrok od razu z 40 m. Kucnięcie skraca go o połowę.
- **Dron na poziomie 3** widzi z 50 m bez względu na jazdę (`world/scout-drones.ts:10`, `:23`). Na poziomie 3 najpierw trzeba zejść mu z oczu.
- **Pad i dotyk:** jazda z limitem wymaga dozowania gazu. Sprawdzić, czy na ekranie dotykowym da się utrzymać 50 km/h; jeśli nie, E2 dodaje ogranicznik prędkości.

### Zapis i złoty hash
Schemat zapisu bez zmian: oba liczniki są w sesji obok `session.watch` (`world/context.ts:230`). Złoty hash `determinism.test.ts` liczy się na małej podłodze poza miastem, bez aut i patroli, więc nie powinien się zmienić (z odczytu kodu). Gdyby się ruszył, obowiązuje zgoda ogólna z 23.12 (`docs/decyzje.md`), bo regułę przyjął użytkownik: zmiana ręczna, po PRZYJĘTE weryfikatora, z przyczyną w commicie.

### Czego nie wiadomo
- Czy 20 m i 3 s dają napięcie, czy tylko nudę. Pomiar po przeczesywaniu, potem ocena użytkownika w grze.
- Czy na poziomie 1 mechanika zdąży zadziałać: szukanie trwa tam 20 s, z czego 3 s zabiera próg. Rozstrzyga pomiar balansu.
- Czy inne auta mają zasłaniać wzrok załogi. To zmiana dla całego pościgu, więc decyduje użytkownik, jeśli po E1 jazda w sznurze aut będzie za słaba.
