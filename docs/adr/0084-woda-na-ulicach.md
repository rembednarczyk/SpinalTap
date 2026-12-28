# ADR-0084: Woda na ulicach: gdzie leży, jak moczy, jak odbija

Status: Przyjęty; w main są etap 1 (#591) i wysychanie z pogodą (#1204), zostały etapy 2 i 3. Decyzja użytkownika z 15.11 („Tak zapisz”; kierunek: realistyczne zachowanie wody malowane w kresce NPR, nie fotorealizm). Etapy w osobnych PR-ach, każdy ze zrzutami przed/po z modelami do akceptacji użytkownika. Rozwija ADR-0030 (wizualia fali 1) i ADR-0036 (jakość renderu).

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
- **low (telefon):** bez sondy; strefa „mokro” i pasy odbić neonów przycięte do maski. Zero nowych wywołań rysowania i siatek.
- **medium:** sonda z korekcją paralaksy (rzut na prostopadłościan ulicy), więc neon odbija się pod szyldem; Fresnel w stojącej wodzie.
- **high:** sonda jak w medium. Własne odbicie w przestrzeni ekranu (SSR) znów dopuszczone, w próbie P1c ADR-0143 (niżej).

### 4. Deszcz i czas
- Kręgi od kropli (animowana mapa normalnych z atlasu klatek) tylko w stojącej wodzie i tylko w deszczu; bez deszczu lekka zmarszczka.
- Rozbryzg i fala pod stopą gracza i przechodnia w kałuży; na high mgiełka spod opon.
- Po deszczu najpierw znika „mokro”, potem kurczą się kałuże (próg maski w czasie). Stan pogody czytany z symulacji przez istniejący port, bez zmian w `core` i `sim` w etapach 1–3.

## Dane do budowy (22.12)

### Stan na main
- **Etap 1 (#591):** maska z geometrii i trzy strefy w `packages/engine/src/npr/toon-shader.ts` (blok `WATER_MASK`, od ok. l. 361).
- **Wysychanie:** mokrość liczy pogoda (`wetnessAt`, `packages/core/src/world/weather.ts:106`, 1,5 h gry schnięcia; #1204, ADR-0112). Ta część etapu 3 jest zrobiona.
- **Część etapu 2 już działa:** sonda odbija się tylko w stojącej wodzie i mocniej pod małym kątem (`graze = 0,25 + 0,75 × (1 − n·v)³`). Lampy mają osobne pasy odbić (`lampStreaks`).
- **Brak:** korekcji paralaksy, więc neon odbija się w złym miejscu; kręgów od kropli; rozbryzgu pod stopą. Krople deszczu na ziemi są tylko na `high` (`atmosphere.ts:453`, 900 cząstek, zasięg 9 m).
- **SSR znów dopuszczone (użytkownik, 22.12, późniejsza decyzja):** „Możemy odkreślić decyzję jeśli ułatwi wdrożenie wizji”. Wcześniej tego dnia było skreślone, bo nie miało budżetu i jest drogie na telefonie. SSR Babylona nadal odpada (nie czyta materiałów toon), ale kreska na `medium` i `high` liczy już głębię i normalne (`packages/engine/src/npr/line-art.ts`), z których może korzystać własny przebieg. Na `low` tych danych nie ma, więc telefon zostaje przy smugach.
- **Etapy 2a, 2b i 2c zastąpiło P1c z ADR-0143 (27.12):** pod `?look=full` (albo `kreska,mrok,neony,mokro`) ulica odbija własny marsz po głębi zamiast sondy, więc paralaksa sondy (2b) i jej Fresnel (2c) nie powstaną. Położenie odbicia pilnuje `wet-trace.test.ts` (do 5° od kierunku lustrzanego, sześć źródeł, kamień i woda). Bez parametru zostaje dotychczasowa sonda.

### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| 2a | Kadr testowy z kałużą (G-1128): noc, deszcz, punkt (795; 339); migawka i test, że odbicie sondy jest w kadrze | S | nic | `e2e/npr-perf.spec.ts`, migawka |
| 2b | Paralaksa sondy: rzut promienia na prostopadłościan ulicy; `medium` i `high` | M | 2a | `toon-shader.ts`, `wet-probe.ts`, `wet-asphalt.ts` |
| 2c | Fresnel Schlicka zamiast dzisiejszego `graze`, kwantowany w stopniach | S | 2b | `toon-shader.ts` |
| 3a | Rozbryzg i fala pod stopą w stojącej wodzie | S | nic | nowy `renderer/puddle-steps.ts`, zdarzenie kroku z widoku postaci |
| 3b | Kręgi od kropli w stojącej wodzie, tylko w deszczu | S | 2a | `toon-shader.ts` |

Śliska jezdnia (G-1939) należy do paczki policji i auta (ADR-0116) i nie czeka na te etapy. Mgiełka spod opon na `high` wchodzi po 3a, jeśli zostanie budżet.

### Wartości
| Co | Wartość | Źródło |
|---|---|---|
| Pokrycie stojącą wodą | 5–12% jezdni | decyzja z 15.11, test etapu 1 |
| Odbicie znanej lampy | do 5° od kierunku lustrzanego | przyjęte 22.12 z przeglądu, bez pomiaru |
| Pudełko ulicy | ściany z czterech promieni od środka sondy, 6–40 m, wysokość 20 m | propozycja bez pomiaru: obejmuje deptak (ok. 20 m) i plac |
| Odświeżanie pudełka | razem z sondą, najwyżej raz na sekundę | kod `wet-probe.ts` |
| Sonda | 128 px, brak na `low` | `quality.ts:53` |
| Fresnel | F0 = 0,02, wykładnik 5, udział odbicia najwyżej 0,6 | F0 wody z fizyki; 0,6 to propozycja, żeby pod nogami było widać ciemną wodę |
| Stopnie | 4 | propozycja bez pomiaru: tyle trzyma płaską kreskę |
| Rozbryzg pod stopą | stojąca woda powyżej 0,25, prędkość ponad 2 m/s, 12 cząstek, 0,35 s, do 6 postaci naraz w 15 m | propozycja bez pomiaru: chód bohaterki nie pryska, bieg tak |
| Kręgi | 4 na m² na sekundę przy ulewie, promień do 0,12 m, życie 0,6 s | propozycja bez pomiaru |
| Koszt klatki | 0,5 ms na docelowym telefonie, 0,3 ms na laptopie | propozycja; do pomiaru |

### Test przyjęcia
- **2a:** na zadanym kadrze co najmniej 3% pikseli zmienia się po wyłączeniu sondy. Dziś obecna migawka nie zmienia się wcale (G-1128).
- **2b:** test czystej funkcji w trzech punktach ulicy: odbicie lampy o znanym położeniu leży do 5° od kierunku lustrzanego. Przed zmianą pada, bo sonda nie zna położenia.
- **2c:** udział odbicia rośnie z kątem i nie przekracza 0,6; patrząc pionowo w dół jest poniżej 0,1.
- **3a:** krok w stojącej wodzie z 3 m/s daje rozbryzg, chód 1,4 m/s i krok po mokrym asfalcie nie dają; brak alokacji w pętli po rozgrzaniu (test puli).
- **3b:** kręgi znikają, gdy deszcz ustaje, choć kałuża jeszcze stoi.
- **Każdy:** `phone-low` (239 wywołań, 151 siatek, 1,47 mln trójkątów) bez wzrostu; rozbryzg najwyżej jedno nowe wywołanie na `medium` i `high`; zrzuty przed i po do akceptacji użytkownika.

### Przypadki brzegowe
- **Plac i park:** promień bez ściany daje 40 m; odbicie jest wtedy jak dziś, bez skoku przy przejściu z ulicy.
- **Pasaż i wnętrze:** pudełko nie obejmuje wnętrz, woda jest tylko na zewnątrz.
- **Granica dzielnic:** sonda odświeża się przy zmianie dzielnicy, pudełko razem z nią.
- **Pauza:** kręgi i rozbryzgi stoją z czasem gry.
- **Słaby telefon:** bez sondy i kręgów; zostają strefy, pasy lamp i rozbryzg wyłączony.

### Zapis i złoty hash
Bez zmian: wszystko jest w rendererze, pogoda płynie przez istniejący port. Zmiana przyczepności (G-1939) ma osobną zgodę na złoty hash i osobny PR.

### Czego nie wiadomo
- Koszt 2b na prawdziwym telefonie: pomiar przyciskiem z ADR-0079.
- Czy kałuże mają pokazywać coś innego niż ulicę (dawny Lublin, wspomnienie): pomysł z przeglądu, decyduje użytkownik. Żaden etap wyżej go nie zakłada.

## Konsekwencje
- Etap 1 daje największą zmianę wyglądu najmniejszym kosztem i działa na telefonie.
- Maska w kanale wierzchołka gruntu: siatki gruntu rosną o jeden atrybut; `map-ground-golden` zmienia się świadomie (opis w commicie).
- Kolorystyka dzielnic (`district-palette.ts`) dostaje odcień wody „mokro” na dzielnicę.
