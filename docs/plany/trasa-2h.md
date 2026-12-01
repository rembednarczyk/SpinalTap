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
