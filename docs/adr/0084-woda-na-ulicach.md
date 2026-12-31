# ADR-0084: Woda na ulicach: gdzie leży, jak moczy, jak odbija

Status: Przyjęty; w main są etap 1 (#591) i wysychanie z pogodą (#1204), a etap 2 zastąpiła mokra ulica z ADR-0143 P1c (#2138). Zostały 3a i 3b. Decyzja użytkownika z 15.11 („Tak zapisz”; kierunek: realistyczne zachowanie wody malowane w kresce NPR, nie fotorealizm). Etapy w osobnych PR-ach, każdy ze zrzutami przed/po z modelami do akceptacji użytkownika. Rozwija ADR-0030 (wizualia fali 1) i ADR-0036 (jakość renderu).

## Kontekst
Użytkownik 15.11: „przeprojektować na ulicach wodę tak, żeby wyglądała realistycznie i bardziej AAA; na razie wygląda średnio”. Stan na main 9c36d5e:
1. **Gdzie leży woda.** Maska kałuż to szum wartości z progiem: `step(0.5, vnoise(vWorldPos.xz * 0.45))` w `npr/toon-shader.ts` (blok `ENV_REFLECT`), ta sama w pasach odbić (`renderer/atmosphere.ts` `puddles`, `renderer/signage.ts`, `mapcity/map-signs.ts`), plus dyski `puddle` w `renderer/dressing-plan.ts`. Plamy o ostrych brzegach pokrywają ok. połowę asfaltu i nie zależą od spadku, krawężnika ani pory dnia (zrzut łowcy 15.11 z Krakowskiego: jasnoniebieskie plamy w południe).
2. **Brak stanu „mokro”.** Powierzchnia jest sucha albo lustrzana (`wetFlag`, `gloss` 1.8). Ciemnienie i połysk zmoczonego asfaltu, najmocniejszy znak deszczu, nie istnieje.
3. **Odbicia nie trafiają w źródła.** Statyczna sonda 128 px (`quality.ts`, `wetProbe`) bez korekcji paralaksy, kwantowana na 6 stopni; neon odbija się w przypadkowym miejscu. SSR Babylona nie czyta materiałów toon (opisane w `quality.ts`).

## Decyzja
Woda zachowuje się jak prawdziwa (miejsce, ciemnienie, odbicie, deszcz), a jest malowana płasko, w stopniach, z konturem, jak reszta gry.

### 1. Maska fizyczna (pieczona, deterministyczna)
- Liczona przy budowie kawałka miasta w `packages/engine/src/renderer/mapcity` z geometrii, którą już mamy; wynik w kanale wierzchołka siatki gruntu (bez nowych tekstur i wywołań rysowania). Bez `Math.random`: ziarno z położenia.
- Źródła wody, od najsilniejszego:
  - rynsztok: pas 0,3–0,6 m wzdłuż krawężnika (spadek poprzeczny jezdni do krawędzi);
  - lokalne dołki i płaskie miejsca terenu NMT (siatka gruntu);
  - koleiny na osi pasów ruchu (z przekroju ADR-0080);
  - spoiny bruku na Starym Mieście i placach;
  - przy wpustach i u stóp ramp.
- Środek jezdni z daszkiem prawie suchy, chodnik tylko w zagłębieniach; zebry, pokłady mostów nad wodą, dachy i ściany bez stojącej wody.
- Rozkład: dużo małych kałuż, kilka dużych, wydłużonych wzdłuż krawężnika; pokrycie stojącą wodą 5–12% jezdni w deszczu (dziś ok. 50%).
- Ta sama maska zastępuje szum we wszystkich miejscach z punktu 1 kontekstu (shader toon, pasy odbić, szyldy, dyski `puddle`).

### 2. Trzy strefy
- **Sucho:** jak dziś.
- **Mokro** (cała ulica w deszczu i chwilę po nim): kolor ciemniejszy o 30–40%, wyższy połysk, rozmyte odbicie świateł; bruk błyszczy na wierzchu kostek.
- **Stojąca woda:** prawie czarna, płaska, odbicie z Fresnelem (Schlick, mocniej przy krawędzi kadru); miękkie przejście 10–20 cm do strefy „mokro” zamiast ostrej krawędzi.
- Wszystko w stopniach (cel), kontur bez zmian.

### 3. Odbicia według jakości (ADR-0036)
- **low (telefon):** bez dodatkowego przebiegu; grunt sam liczy odbicia najbliższych szyb i smugi świateł (`npr/wet-panes.ts`).
- **medium i high:** własny marsz po głębi ekranu (`npr/wet-mirror.ts`), dopuszczony przez użytkownika 22.12.
- Tak działa mokra ulica z ADR-0143 P1c (#2138), na razie za `?look=full`. Do jej włączenia (ADR-0143 P2) gracz widzi dawną sondę w stojącej wodzie, a na `low` pasy odbić.

### 4. Deszcz i czas
- Kręgi od kropli (animowana mapa normalnych z atlasu klatek) tylko w stojącej wodzie i tylko w deszczu; bez deszczu lekka zmarszczka.
- Rozbryzg i fala pod stopą gracza i przechodnia w kałuży; na high mgiełka spod opon.
- Po deszczu najpierw znika „mokro”, potem kurczą się kałuże (próg maski w czasie). Stan pogody czytany z symulacji przez istniejący port, bez zmian w `core` i `sim` w etapach 1–3.

## Dane do budowy (22.12)

### Stan na main
- **Etap 1 (#591):** maska z geometrii i trzy strefy w `packages/engine/src/npr` (blok `WATER_MASK`).
- **Wysychanie:** mokrość liczy pogoda (`wetnessAt`, `packages/core/src/world/weather.ts:106`, 1,5 h gry schnięcia; #1204, ADR-0112). Ta część etapu 3 jest zrobiona.
- **Brak:** kręgów od kropli i rozbryzgu pod stopą. Krople deszczu na ziemi są tylko na `high` (`atmosphere.ts:453`, 900 cząstek, zasięg 9 m).
- **Etap 2 zastąpiło P1c z ADR-0143 (27.12, #2138).** Położenia odbicia pilnuje `wet-trace.test.ts` (do 5° od kierunku lustrzanego). Kadr migawki z kałużą (G-1128) robi ADR-0143 P2.

### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| 3a | Rozbryzg i fala pod stopą w stojącej wodzie | S | nic | nowy `renderer/puddle-steps.ts`, zdarzenie kroku z widoku postaci |
| 3b | Kręgi od kropli w stojącej wodzie, tylko w deszczu | S | nic | `npr/toon-wet-ground.ts`, `npr/wet-mirror.ts` |

Śliska jezdnia (G-1939) należy do paczki policji i auta (ADR-0116) i nie czeka na te etapy. Mgiełka spod opon na `high` wchodzi po 3a, jeśli zostanie budżet.

### Wartości
| Co | Wartość | Źródło |
|---|---|---|
| Pokrycie stojącą wodą | 5–12% jezdni | decyzja z 15.11, test etapu 1 |
| Rozbryzg pod stopą | stojąca woda powyżej 0,25, prędkość ponad 2 m/s, 12 cząstek, 0,35 s, do 6 postaci naraz w 15 m | propozycja bez pomiaru: chód bohaterki nie pryska, bieg tak |
| Kręgi | 4 na m² na sekundę przy ulewie, promień do 0,12 m, życie 0,6 s | propozycja bez pomiaru |
| Koszt klatki | 0,5 ms na docelowym telefonie, 0,3 ms na laptopie | propozycja; do pomiaru |

### Test przyjęcia
- **3a:** krok w stojącej wodzie z 3 m/s daje rozbryzg, chód 1,4 m/s i krok po mokrym asfalcie nie dają; brak alokacji w pętli po rozgrzaniu (test puli).
- **3b:** kręgi znikają, gdy deszcz ustaje, choć kałuża jeszcze stoi.
- **Każdy:** `phone-low` (239 wywołań, 151 siatek, 1,47 mln trójkątów) bez wzrostu; rozbryzg najwyżej jedno nowe wywołanie na `medium` i `high`; zrzuty przed i po do akceptacji użytkownika.

### Przypadki brzegowe
- **Pauza:** kręgi i rozbryzgi stoją z czasem gry.
- **Słaby telefon:** bez kręgów i rozbryzgu.

### Zapis i złoty hash
Bez zmian: wszystko jest w rendererze, pogoda płynie przez istniejący port. Zmiana przyczepności (G-1939) ma osobną zgodę na złoty hash i osobny PR.

### Czego nie wiadomo
- Czy kałuże mają pokazywać coś innego niż ulicę (dawny Lublin, wspomnienie): pomysł z przeglądu, decyduje użytkownik. Żaden etap wyżej go nie zakłada.

## Konsekwencje
- Etap 1 daje największą zmianę wyglądu najmniejszym kosztem i działa na telefonie.
- Maska w kanale wierzchołka gruntu: siatki gruntu rosną o jeden atrybut; `map-ground-golden` zmienia się świadomie (opis w commicie).
- Kolorystyka dzielnic (`district-palette.ts`) dostaje odcień wody „mokro” na dzielnicę.
