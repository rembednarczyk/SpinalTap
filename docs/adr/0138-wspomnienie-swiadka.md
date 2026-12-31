# ADR-0138: Wspomnienie świadka

Status: Przyjęty (22.12, decyzja użytkownika: „Zgadzam się że wszystkimi rekomendacjami z przeglądów adr”, `docs/decyzje.md`, „Przegląd otwartych ADR-ów: osiem odpowiedzi”, pkt 1: „potem wspomnienie świadka jako 1–3 nieruchome kadry w telefonie”). Wyróżnik 2. ADR-0137 E1 jest w main (#2058), więc E1 można zaczynać. Wersja ruchoma dopiero po ocenie kadrów przez użytkownika. Niczego jeszcze nie ma w kodzie. Właściciele: Rendering / NPR (kadr), Infra (`packages/app`), UI / HUD (telefon). Dotyczy ADR-0029 (świadkowie), ADR-0028 (telefon), ADR-0079 (telefon gracza), ADR-0031 (limity plików). Stan kodu: `origin/main` b7e719bf, ścieżki od `packages/`. Kod czytany, nic nie uruchamiano.

## Kontekst
- Przechodzień, który zobaczy przestępstwo, dzwoni 5 s (`core/src/crime/rules.ts`, `WITNESS_CALL_SECONDS`) i zgłasza je. Gra wie, kto dzwoni i za co: `WitnessCalling`, potem `CrimeReported` z `witnessId` (`core/src/events/domain-events.ts:160-162`).
- Handel pamięcią jest tematem fabuły, a system przestępstw nic o nim nie mówi. Pokazanie graczowi jego własnego czynu cudzymi oczami łączy jedno z drugim.
- Pełna powtórka jest droga: miejsce bywa już wyładowane, a postacie i auta trzeba by nagrywać i odtwarzać.

## Wzorzec
- **Zdjęcie w chwili zdarzenia zamiast nagrania** (snapshot): obraz powstaje, gdy świat jest jeszcze w pamięci. Tryby zdjęć w grach robią to na życzenie gracza, tu robi to świadek.
- **Drugi przebieg tej samej sceny z innej kamery** (jak lusterka i podgląd kamer w grach). Różnica: jeden raz na zdarzenie, więc nie obciąża zwykłych klatek.
- **Obserwator zdarzeń domeny** (jak `HeatHud`): `sim` nie wie, że ktoś robi zdjęcia.

## Decyzja
1. Gdy cywil zaczyna dzwonić, gra rysuje kadr z jego oczu, z Seki widzianą z zewnątrz. Po ucichnięciu pościgu kadry przychodzą jako wiadomość w telefonie.
2. **Jeden zgłoszony czyn daje jedno wspomnienie**, od świadka, który się dodzwonił. Świadek zastraszony, ogłuszony albo zabity przed końcem telefonu nie zostawia nic.
3. Kamery i patrole nie dają wspomnień, bo to nie jest ludzka pamięć.
4. Najpierw jeden kadr, potem do trzech, potem ocena użytkownika. Wersja ruchoma, kasowanie wspomnienia i wykup przez Kagami wymagają osobnej decyzji.
5. Tylko obraz i telefon: bez zmian w `core`, `sim`, zapisie i złotym hashu.

## Odpowiedzi z kodu na niewiadome

**Czy przy widoku z oczu Seki ma pełne ciało dla drugiej kamery? Tak, ale trzeba je na chwilę włączyć i ustawić.**
- Jej postać istnieje zawsze. W widoku z oczu kamera tylko wyłącza korzeń postaci (`engine/src/camera/camera-rig.ts:431`, `renderer/character-views.ts:420-424`).
- Szkielet bazowy liczy się dalej co klatkę, bo postać śledzona nie jest pomijana (`character-views.ts:356-363`).
- Model z ubraniem (VRM) **nie** jest wtedy aktualizowany: pętla pomija wyłączone modele (`character-models.ts:227`), tak samo broń w dłoni (`character-views.ts:415`). Samo włączenie pokazałoby starą pozę.
- Kolejność dla kadru: włączyć korzeń, przeliczyć model i broń samej Seki z czasem 0, zdjąć rozjaśnienie z bliska (`fadeFigure` na 0), schować ręce i broń z widoku z oczu, narysować, przywrócić wszystko.
- W widoku zza pleców i za kierownicą ciało jest już włączone.

**Ile kosztuje dodatkowa klatka?** Tyle, co jedna pełna klatka tej sceny. Limity wywołań rysowania: deptak 541, Rynek 335, telefon na Low 239 (`tools/perf-budgets.json`). Zwykła klatka na telefonie użytkownika trwa 31,1 ms, a z nowym wyglądem (`?look=full`) 46,4 ms (ADR-0079, pomiary 23.12 i 29.12). Kosztu samego dodatkowego kadru nikt nie zmierzył. Rachunek: przycięcie do ok. 62 ms dziś i ok. 93 ms z nowym wyglądem, czyli ponad próg 40 ms. Dlatego E1 od razu porównuje pełny kadr z drogą zapasową (mała tekstura bez kreski).

**Kiedy ją narysować?** W pierwszej rysowanej klatce po `WitnessCalling`, w tym samym obrocie pętli **przed** zwykłym `drawPicture` (`app/src/game-frame.ts`). Kadr świadka nie idzie przez `drawPicture`, bo ta funkcja zgłasza też gotowy obraz dla autozapisu (G-2190). Przeglądarka pokazuje dopiero koniec obrotu, więc gracz nie zobaczy cudzego widoku. Tylko wtedy, gdy `pacer.canDraw`. Nigdy dwa kadry w jednym obrocie.

**Co z pamięcią i zapisem?** Kadr 384 × 216 jako JPEG to ok. 25 KB (szacunek), więc 8 wspomnień po 3 kadry to ok. 0,6 MB. Kadry żyją tylko w pamięci strony i do zapisu nie trafiają. Po wczytaniu i w nowej grze lista jest pusta, jak cała skrzynka telefonu (decyzja użytkownika 22.12, plan H1).

## Dane do budowy (22.12)

### Stan na main
Gotowe: zdarzenia świadka, kolejka i skrzynka telefonu, która sama trzyma wiadomości `info` do spokojnej chwili (`app/src/phone.ts`, `PhoneQueue`), zatrzymany obraz na płótnie (`preserveDrawingBuffer`, `renderer/stage.ts:68`). Brak: drugiej kamery, obrazów w wiadomości (`PhoneMessageVm` ma tylko tekst, `ui/src/store/hud-vm.ts:17`), usuwania wiadomości ze skrzynki.

### Etapy
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Pliki |
|---|---|---|---|---|
| E1 | Kadr z podanego oka i celu, dostępny tylko z debugowania; pomiar kosztu pełnego kadru i drogi zapasowej, zrzuty | M | brak | `engine/src/renderer/memory-shot.ts` (nowy), `character-views.ts` (metoda pozy jednej postaci), `app/src/debug-wiring.ts` |
| E2 | Jeden kadr na zgłoszenie, zakłócenie, wiadomość w telefonie, teksty pl i en, `changelog.d` | M | E1 | `app/src/presenters/witness-memory.ts` (nowy), `phone-hud.ts`, `phone.ts`, `game-frame.ts` (jedno wywołanie), `ui/src/phone/phone.tsx`, `ui/src/store/hud-vm.ts`, `ui/src/i18n/{pl,en}` |
| E3 | Drugi i trzeci kadr | S | E2 i pomiar dodatkowego kadru na telefonie użytkownika (ADR-0079) | `witness-memory.ts` |
| Ocena | Użytkownik ogląda kadry w grze i decyduje o ruchu, kasowaniu i wykupie | brak kodu | E3 | nowa decyzja |

Technika (E1): przestawić główną kamerę, narysować scenę, skopiować płótno na małe płótno 2D (`drawImage`), oddać kamerę, potem zakodować w tle (`toBlob`). Zaleta: działają kreska, poświata i kolory, które są przypięte do głównej kamery (`npr/line-art.ts`, konstruktor). Osobna tekstura 384 × 216 byłaby tańsza w pikselach, ale bez kreski i z tą samą liczbą wywołań. To droga zapasowa; E1 mierzy obie, a wygrywa ta, która mieści się w progu. `setReferenceView` się nie nadaje, bo zmienia też wczytywanie miasta (`babylon-renderer.ts`, `frame`).

### Wartości
| Co | Wartość | Źródło |
|---|---|---|
| Liczba kadrów | E2: 1, E3: do 3 | decyzja użytkownika: 1–3 |
| Chwile kadrów | 0; 0,7 i 1,5 s od początku telefonu | propozycja bez pomiaru: świadek od razu ucieka, później zwykle nie widzi Seki |
| Najpóźniejszy kadr 1 | 0,3 s po zdarzeniu, potem przepada | propozycja: później czynu już nie widać |
| Oko | 1,62 m nad stopami świadka, 0,35 m przed osią głowy w stronę celu | kod: `NPC_EYE_HEIGHT`; przesunięcie to propozycja, żeby kamera nie była w głowie ani pod parasolem |
| Cel | środek między piersią Seki a miejscem czynu | propozycja |
| Kąt widzenia w pionie | taki, by Seki miała 40% wysokości kadru, od 11° do 50° | obliczone: z 22 m przy stałych 36° miałaby tylko 12% |
| Rozmiar | 384 × 216, JPEG 0,75 | propozycja: treść wiadomości w telefonie ma do ok. 270 px szerokości |
| Limit listy | 8 wspomnień, najstarsze znika i zwalnia adres obrazu | propozycja |
| Odstęp | najwyżej jedno wspomnienie na 10 s | propozycja: chroni przed serią przycięć w strzelaninie |
| Próg kosztu | dodatkowe najwyżej 40 ms w tej klatce, na Low 50 ms | propozycja: jedno przycięcie krótsze niż dwie klatki; powyżej droga zapasowa |
| Zakłócenie | stałe dla wiadomości (ziarno z jej numeru), ruchu brak | propozycja: zrzuty mają być powtarzalne |

### Test przyjęcia
- **E1:** (1) po kadrze pozycja i kąt kamery, widoczność ciała, rąk i broni oraz rozjaśnienie są takie jak przed nim; (2) w widoku z oczu siatki modelu Seki są wśród aktywnych siatek kadru, a kości dłoni różnią się najwyżej o 1 cm od pozy z widoku zza pleców w tym samym kroku; test pada, gdy pominie się przeliczenie modelu; (3) zwykła klatka po kadrze jest identyczna z klatką bez kadru; (4) zapisany pomiar na high, medium i low. Trzy zrzuty obejrzane: ulica, wnętrze, auto.
- **E2** (`app/test/witness-memory.test.ts`, atrapa kadru, ziarna 1, 7 i 2024): czyn przy jednym cywilu daje jedną wiadomość z jednym obrazem dopiero przy poziomie 0; dwaj świadkowie jednego czynu dają jedną; zastraszony świadek, kamera i patrol nie dają żadnej; oko w odległości do 0,4 m od osi głowy świadka; po wczytaniu i nowej grze lista pusta, a adresy obrazów zwolnione. Progi 0,3 s, 10 s i 8 sztuk z obu stron. Dziś pada, bo wiadomości nie ma.
- **E3:** trzy kadry w trzech różnych klatkach; kadr bez widoku na Seki jest pomijany, bez pustego obrazu.
- **Obraz w telefonie:** 667 × 375 i 400 px szerokości, zrzuty; obraz ma opis tekstowy.

### Przypadki brzegowe
- **Zapis w trakcie telefonu** od razu kończy zgłoszenie (`sim/src/systems/crime-report.ts`, `settleCalls`). Zostają kadry zrobione do tej chwili.
- **Pauza w trakcie telefonu:** chwile kadrów liczą się krokami symulacji, więc czekają.
- **Śmierć Seki:** niewysłane wspomnienie przepada razem ze starą grą.
- **Kilku świadków dzwoni naraz:** wszyscy mają 5 s, wygrywa pierwszy w kolejności utworzenia. Kadr robimy jemu. Gdy odpadnie, a dodzwoni się inny, wspomnienia nie ma. To rzadki przypadek, a drugi kadr podwoiłby koszt.
- **Cień Seki:** kwadrat cieni jest dopasowany do głównej kamery, więc na brzegu kadru może go zabraknąć. Sprawdzić na zrzutach.
- **Pierwszy kadr w widoku z oczu:** materiały jej ciała mogą nie być jeszcze gotowe. Rozgrzać je na ekranie ładowania albo pominąć kadr, w którym nie jest gotowa.
- **Utrata kontekstu WebGL:** kadr przepada, gra działa dalej. **Metro, dialog, ekran postaci:** kadrów nie robimy.

### Zapis i złoty hash
Bez zmian. Kadr czyta świat i niczego w nim nie zmienia.

### Czego nie wiadomo
- Czas dodatkowego kadru na telefonie: pomiar E1 na maszynie agenta, potem razem z najbliższym pomiarem pełnej mocy na telefonie użytkownika (ADR-0079).
- Czy kreska przetrwa zmniejszenie obrazu: przy 216 px wysokości linie są bardzo cienkie, a na Low kreski w ogóle nie ma (`npr/quality.ts:53`). Ocena na zrzutach E1.
- Czy pomysł działa na gracza: użytkownik po E3.
