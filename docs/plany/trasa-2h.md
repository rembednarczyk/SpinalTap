# Trasa „pierwsze 2 godziny gry” (szkic, 1.12)

Pozycja 1 „Następne” w [backlog.md](../backlog.md), decyzja A z [przeglądu planu](przeglad-planu-1-12.md): M4 jako doświadczenie gracza. Prace wybieramy według tego, czy poprawiają tę trasę.

Wzorzec: **ścieżka krytyczna pionowego wycinka i scenariusz playtestu** (vertical slice, playtest script w produkcji gier: określony ciąg celów z oczekiwanym odczuciem i miarą na każdym kroku, np. „time to first fun”, czas między celami, liczba zgubień). Różnica od studia: playtest robi jeden człowiek (użytkownik) raz w tygodniu, a resztę mierzy test sesji bez renderera (ADR-0046), który przechodzi trasę sam.

## Co jest w grze (stan main 1.12)

- **Wątek główny, akt I:**
  - `m0_first_contract`: znajdź fixera → zlikwiduj kuriera Hebi → zamelduj się, nagroda 500 kredytów i reputacja;
  - potem `m3_echo` (ADR-0012): zlecenie od fixera → rozmowa z Mori w klinice → nowy implant, a każdy krok to wspomnienie z retrospekcją (`recall_*`);
  - na końcu wybór zakończenia aktu (Aya / Seki).

  Test `packages/app/test/m3-loop.test.ts` przechodzi akt od nowej gry do każdego zakończenia, z zapisem w połowie.
- **Poboczne:**
  - „Wierni hologramu” (Plac po Farze, ADR-0108, `sq-hologram.ink`);
  - zlecenia `m4-*` (doki, Oyaji, targ, ulica) i starcia zleceń (ADR-0110, rajd na Oyajiego);
  - spotkania `enc-*`, przestępstwa uliczne, metro, radio, telefon.
- **Pomoc graczowi:** nawigacja GPS do celu (ADR-0106), samouczek w misji (G-997), podpowiedzi heatu i przebrań.
- **Luki z [audytu](../audyt-luk.md), które gracz poczuje na tej trasie:**
  - osłony i flankowanie AI (walka „płaska”);
  - granaty i urządzenia rzucane;
  - ikony przedmiotów;
  - pad w menu i dialogu.

  Do sprawdzenia, które z nich są już zamknięte.

## Trasa (cel czasu i odczucia, do poprawy po pierwszym playteście)

| Minuty | Co robi gracz | Odczucie, które chcemy | Czym mierzymy |
|---|---|---|---|
| 0–10 | Start, sterowanie, pierwszy spacer do fixera | „wiem, co robić i gdzie iść”; miasto robi wrażenie | czas do `met_fixer`, liczba podpowiedzi, odległość pieszo |
| 10–30 | Kurier Hebi: dojście, walka albo cicho | pierwsza walka czytelna, wygrana z wysiłkiem | czas walki, trafienia otrzymane, czy gracz zginął |
| 30–45 | Meldunek, 500 kredytów, wolne miasto | nagroda i ciekawość: „co mogę kupić, gdzie pójść” | czas do pierwszego zakupu albo pobocznego |
| 45–75 | Zlecenie Echo i jedno poboczne (Wierni hologramu albo rajd na Oyajiego) | wybór ma znaczenie, postać zapamiętuje | czas zadania, liczba wyborów, powrót do wątku |
| 75–105 | Mori, retrospekcje, zakup i montaż implantu | implant zmienia grę odczuwalnie | różnica statystyk walki przed i po |
| 105–120 | Ostatnie wspomnienie i zakończenie aktu I | domknięcie i haczyk na akt II | czy gracz zrozumiał wybór (pytanie w playteście) |

## Etapy

1. **T1: test sesji trasy** (`packages/app/test`, bez renderera). Przechodzi trasę z tabeli jak `m3-loop`, ale idzie pieszo do celów po GPS, zamiast teleportować gracza. Raport liczbowy na każdy krok:
   - czas gry;
   - odległość pieszo;
   - przeszkody na drodze;
   - liczba podpowiedzi.

   Odstępstwa od tabeli trafiają do listy poprawek. Test pilnuje też, żeby trasa nie pękła po zmianach mapy.
2. **T2: playtest użytkownika** (ok. 30 minut, raz w tygodniu). Lista pytań poniżej. Odpowiedzi trafiają do tej strony jako lista odczuć z datą.
3. **T3: poprawki według T1 i T2.** Każda dostaje kolejny numer w tym pliku. Najpierw te, które psują odczucie z tabeli. Luki z audytu bierzemy tylko wtedy, gdy wychodzą na trasie.

## T1: pomiar (1.12)

Test `packages/app/test/route-act-one.test.ts` z graczem `route-walker.ts` przechodzi akt I przez te same pomocnicze funkcje co `m3-loop` (`playActOne` z parametrem `Approach`, wzorzec Strategia), ale pieszo:
- idzie za linią GPS z HUD-u (kolejny róg trasy, „seek” Reynoldsa);
- przez drzwi kliniki i Neon Koi idzie po grafie `S7_NAV`, bo siatka GPS nie zna wnętrz (ADR-0106, etap 5);
- gdy GPS nie prowadzi do celu, stawia własny znacznik, jak gracz na mapie;
- strzela do wrogów, którzy do niej strzelają, także po drodze. Przy zdrowiu poniżej 25% bez apteczki dostaje doładowanie (liczone jako „uratowanie”). Wroga żywego po 90 s dobija pomocnik `shootDown`.

Asercje sprawdzają tylko to, że trasa przechodzi do końca aktu bez utknięcia (10 s bez ruchu dalej niż 1,5 m). Czasy idą do tabeli w logu i do `reports/route-act-one-<ziarno>.json`. Czas gry to kroki symulacji (sprint, bez czytania dialogów: dialog nie krokuje gry). Test trwa ok. 10 s na przypadek, oba przypadki ok. 20 s (maszyna 4 rdzenie, load 0,4).

Ziarno 77 (zlecenie Echo na podwórzu myjni, jak `m3-loop`):

| Krok | Minuty w planie | Czas gry (s) | Pieszo (m) | GPS (m) | Prosto (m) | Własny znacznik | Zatory (≥ 3 s) | Podpowiedzi | Obrażenia | Walka |
|---|---|---|---|---|---|---|---|---|---|---|
| klinika → Kaito | 0–10 | 6 | 37 | 20 | 34 | | | 3 (move, talk, levelUp) | 0 | |
| do kuriera i walka | 10–30 | 24 | 104 | 110 | 104 | | 3 s (322; -90) | 2 (journal, stealth) | 12 | 2 wrogów, 2 s, 12 HP |
| meldunek u Kaito | 30–45 | 21 | 104 | 100 | 95 | | 4 s (321; -89) | 1 (loot) | 0 | |
| zlecenie Echo (rozmowa) | 45–75 | 0 | 0 | – | 1 | | | 0 | 0 | |
| na miejsce zlecenia i walka | 45–75 | 13 | 35 | 10 | 29 | tak | | 1 (takedown) | 20 | 4 wrogów, 7 s, 15 HP |
| powrót do Kaito, wspomnienie 1 | 45–75 | 17 | 67 | 60 | 28 | tak | | 1 (scan) | 0 | |
| Mori, wspomnienie 2 | 75–105 | 7 | 38 | 20 | 35 | | | 0 | 0 | |
| implant, wspomnienie 3 | 75–105 | 0 | 0 | – | 1 | | | 0 | 0 | |
| zakończenie aktu I | 105–120 | 0 | 0 | – | 1 | | | 0 | 0 | |
| **razem** | 120 min | **89 s** | **384 m** | | | | | 8 | | |

Inne ziarna (miejsce zlecenia losuje Kaito):
- 1 i 3 (myjnia): przechodzą. Razem 90 s i 384 m (ziarno 1) oraz 117 s i 502 m (ziarno 3, dłuższe dojście na miejsce zlecenia: 111 m). Walka z kurierem 2–3 s i 8–21 HP. Gangerzy: 3–6 wrogów, 5–9 s, 14–82 HP. Bez uratowań.
- 2 (zlecenie „pod kładką”, 382 m w linii prostej): GPS nie prowadzi, bo cel daleko nie ma znacznika. Gracz stawia znacznik, trasa ma 510 m. Utyka na 10 s w (427; -4) o aneks szklanego pawilonu Alchemii, przez który prowadzi linia GPS (G-1071). Przypadek w teście ma `it.fails`.
- Wersja bez strzelania po drodze ginęła na ziarnie 3: 38 HP straconych w drodze na miejsce zlecenia, potem 64 HP w 3 s od trzech gangerów.

Odstępstwa od tabeli celów:
- Ścieżka krytyczna aktu I zajmuje półtorej minuty gry i 400 m marszu: wszystko poza zleceniem leży w promieniu ok. 100 m od kliniki. Do tabeli minut brakuje ponad 100 minut. Mogą je dać tylko dialogi, retrospekcje, zadania poboczne i zwiedzanie, więc trasa 2 h wymaga treści pobocznej na drodze, nie wydłużania drogi.
- Walki są krótkie (2–9 s) i nie grożą śmiercią, jeśli gracz odpowiada ogniem. „Wygrana z wysiłkiem” (10–30 min) zależy od tego, czy gracz idzie prosto pod lufy (wersja bez odpowiedzi ogniem ginęła).
- Pierwszy krok (0–10 min) trwa 6 s: Kaito jest po drugiej stronie deptaka. Samouczek pokazuje 3 podpowiedzi naraz, a `levelUp` już przy pierwszej rozmowie.

Problemy na trasie (do T3):
1. **G-1071**: GPS prowadzi przez pawilon Alchemii, bo siatka chodzenia go nie blokuje. Gracz idący za linią utyka.
2. Po zabiciu celów zlecenia („Targets down. Go back to Kaito”) GPS nie prowadzi do Kaito. `gpsGoal` zna tylko znacznik zadania i obszar celu, a fixer ma znacznik `fixer`. Gracz musi postawić znacznik sam (wiersz „powrót do Kaito”).
3. Zlecenie w dalekim miejscu nie ma znacznika celu, dopóki jego chunk się nie wczyta (`minimap.ts` bierze cele z encji świata), więc GPS milczy (ziarno 2).
4. GPS z wnętrza kliniki i baru rysuje linię przez ścianę frontową, obok drzwi. To znane ograniczenie ADR-0106 (etap 5): gracz widzi drzwi, test idzie po `S7_NAV`.
5. Rząd ławek i donic na deptaku przed Neon Koi (z ≈ -89,6, x 318,7–324,1) leży w poprzek linii GPS z baru na wschód. Gracz zatrzymuje się na 3–4 s przy każdym przejściu. To znane ograniczenie ADR-0106: małe bryły nie blokują trasy.

## Pytania do playtestu (T2)

1. Gdzie pierwszy raz nie wiedziałeś, co robić albo gdzie iść?
2. Co było najfajniejsze w pierwszych 30 minutach, a co najbardziej irytowało?
3. Czy walka z kurierem była czytelna (kto strzela, skąd, ile masz życia)?
4. Czy po meldunku chciało Ci się zwiedzać, czy od razu szedłeś dalej wątkiem?
5. Czy implant od Mori było czuć w grze?
6. Czy rozumiałeś, co wybierasz przy wspomnieniach i zakończeniu aktu?
7. Co wyglądało źle albo dziwnie (zrzut, jeśli łatwo)?

## Odczucia z playtestów

(puste: pierwszy playtest użytkownika)
