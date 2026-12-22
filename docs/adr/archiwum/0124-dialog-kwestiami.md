# ADR-0124: Dialog kwestiami: odpowiedź postaci podawana kwestia po kwestii, z czasem mówienia i pomijaniem z glitchem

Status: Połączony z ADR-0060 (22.12); wcześniej: przyjęty (13.12), E1 w budowie. Polecenie użytkownika z 13.12 (dosłownie): „Przerabiamy system dialogów. Wybieranie samych opcji dialogu zostaje jak teraz, zmieniamy format odpowiedzi. Po wybraniu opcji postać zaczyna opowiadać jedną kwestię naraz – fragment dialogu jest tyle czasu, ile zajęłoby jego powiedzenie, następnie mówi kolejną kwestię, jeśli jest więcej niż jedna, aż do wysycenia. Gracz może pomijać/przewijać – pojawia się wtedy efekt glitcha ekranu.” Zmienia sposób podania odpowiedzi z ADR-0039 (koło dialogowe, napisy), nie zmienia wyboru opcji. Dotyczy ADR-0060 (głosy: czas kwestii z nagrania, ucinanie głosu przy pominięciu), ADR-0056 (i18n), ADR-0028 (dostępność, mniej błysków), ADR-0046 (testy). Stan kodu: `origin/main` z 13.12.

## Kontekst

### Stan dziś (zmierzony w kodzie)
- **Treść:** ink w `packages/narrative/ink/{en,pl}`. Jedna linia ink to jedna kwestia w formie `MÓWCA: tekst` albo narracja bez mówcy. W `pl` jest 1027 linii z mówcą: mediana 69 znaków, 90. percentyl 114, najdłuższa 255. Tagów `#voice` (ADR-0060) w ink jeszcze nie ma, plików głosu w `app/public/voice` też nie.
- **Runtime:** `NarrativeRuntime.continue()` zbiera wszystkie linie do najbliższego wyboru (`story.Continue()` w pętli) i oddaje `DialogueView { lines, choices, ended }`.
- **Prezenter:** `DialogueController` (`packages/app/src/controllers`) od razu wkłada cały krok do magazynu UI (`dialogue: { lines, choices, ended, history }`) i jednym efektem `talk` porusza ustami rozmówcy na czas całego kroku (0,05 s na znak, 0,6–6 s).
- **Widok:** `DialoguePanel` (`packages/ui/src/dialogue`) rysuje naraz wszystkie linie kroku w napisach i koło opcji. Klawisze 1–9, strzałki, kółko myszy, E/Enter/Spacja, dotyk i gałka pada wybierają opcję.
- **Glitch interfejsu:** `packages/ui/src/glitch/ui-glitch.ts` (decyzja 5.12) daje krótki skok i rozszczepienie kanałów (`glitch()`, `HIT_MS` 180 ms) oraz pas zakłóceń przy otwarciu okna (`OPEN_MS` 240 ms). Wyłącza go ustawienie „Glitche interfejsu” albo „Mniej błysków”.
- **Zapis:** w trakcie rozmowy zapis jest zablokowany (`canSave` w `compose.ts`), wczytanie zamyka rozmowę.

## Wzorce i różnice
- **Napisy z czasem czytania i „typewriter/line advance” w grach RPG** (Mass Effect, Cyberpunk 2077, Disco Elysium): kwestia trwa tyle, ile nagranie, a bez nagrania tyle, ile czyta się ją w tempie napisów; klawisz akcji przechodzi dalej, przytrzymanie przewija. Tempo bierzemy ze standardów napisów: wytyczne Netflix Timed Text (ok. 17 znaków/s dla dorosłych, kwestia 0,83–7 s) i tempo mowy ok. 150 słów/min w angielskim. Różnica: kwestii nie dzielimy po 42 znaki na linię ekranu, bo ink już ma krótkie linie; górną granicę dajemy dłuższą (9 s), bo najdłuższe linie ink mają do 255 znaków.
- **Game Loop, Update Method** (Nystrom, „Game Programming Patterns”): zegar kwestii to `tick(dt)` kontrolera w kroku pętli sesji, tak jak `metro.tick` i `radio.tick`. Pauza i zamrożenie gry zatrzymują też kwestie.
- **Juice** (Jonasson i Purho 2012): pominięcie daje krótką informację zwrotną, istniejący glitch interfejsu, bez nowego efektu w silniku.

## Decyzja

### 1. Kwestia
Kwestia to jedna linia ink z kroku `DialogueView.lines` (z mówcą, narracja i echo wyboru Seki). Krok bez linii nie ma kwestii i od razu pokazuje opcje. Podziału długiej linii na zdania nie robimy w E1: najdłuższa linia mieści się w napisach (test `e2e/dialogue-fit.spec.ts`). Jawny znacznik podziału (tag ink `#split`) dochodzi tylko, gdy treść tego zażąda (pkt 3 do decyzji).

### 2. Czas kwestii
- Z nagraniem (gdy dojdą `#voice` i pliki, E2): długość nagrania plus 0,3 s oddechu.
- Bez nagrania: `0,4 s + znaki / tempo`, tempo `pl` 14 znaków/s, `en` 15 znaków/s (polskie słowa dłuższe, ta sama liczba sylab na sekundę), w granicach 1,5–9 s. Mediana kwestii (69 znaków) trwa ok. 5,3 s.
- Stałe w jednym miejscu: `LINE_PACE` w `packages/app/src/controllers/line-pace.ts`, z testem progu (zasada 12.12): linia 1000 znaków trwa dokładnie górną granicę, linia jednoznakowa dokładnie dolną.
- Zegar liczy `app` (kontroler dialogu, krok pętli sesji `1/SIM_HZ`). `core` i `sim` nie wiedzą o kwestiach: dialog nie wpływa na symulację. Gdy kartę zlecenia położono na rozmowie (G-1116), kwestie czekają.
- Usta rozmówcy (efekt `talk`) ruszają się na czas każdej jego kwestii osobno, nie całego kroku. Kwestia Seki i narracja nie ruszają ust rozmówcy.

### 3. Widok
- Kwestie kroku pojawiają się w napisach po kolei. Wcześniejsze kwestie kroku zostają nad bieżącą, przygaszone (styl `subs__line--past`), więc przy wyborze widać cały krok. Po wysyceniu krok wygląda jak dziś.
- Koło opcji pojawia się dopiero po wysyceniu (koniec czasu ostatniej kwestii albo pominięcie jej). Wybór opcji bez zmian (ADR-0039).
- Przy napisach w trakcie mówienia jest przycisk „Dalej” z podpowiedzią klawisza (E). Tekst w `i18n/{en,pl}`.

### 4. Pomijanie i przewijanie
- E, Enter, Spacja, klik albo dotyk napisów i przycisk „Dalej”: następna kwestia (ostatnia: wysycenie). Klawisz akcji przy kole opcji dalej wybiera opcję; przytrzymany klawisz (powtórzenie) nie wybiera.
- Przytrzymanie (od 0,5 s) klawisza, palca albo przycisku myszy: przewinięcie do końca kroku, opcje od razu. Klik po przytrzymaniu nie trafia w koło. Długość przytrzymania liczy się też z czasu zdarzeń (`timeStamp` wciśnięcia i puszczenia), bo długa klatka wstrzymuje zegar, a przeglądarka podaje zdarzenia wejścia przed nim (zrzut w SwiftShaderze z E1).
- Każde pominięcie odpala glitch interfejsu na całej warstwie dialogu: skok i rozszczepienie kanałów (`HIT_MS`), przy przewinięciu dłuższy z pasem zakłóceń (`OPEN_MS`). Ten sam przełącznik co glitche interfejsu, wyłączony przy „Mniej błysków” (ADR-0028); przy ograniczonym ruchu systemu zostaje samo rozszczepienie.
- Intencje UI: `skipLine()` i `skipLines()` w `DialogueIntents` (wąski interfejs UI, ADR-0001: UI nie zna `engine` ani `sim`). Intencja `choose` zostaje ważna w trakcie mówienia (debug, testy sesji), ale UI pokazuje opcje dopiero po wysyceniu.

### 5. Zapis, wczytanie, język, dostępność
- Stanu kwestii nie zapisujemy: zapis w rozmowie i tak jest zablokowany, a wczytanie zamyka rozmowę. Nowa rozmowa zaczyna krok od pierwszej kwestii.
- Zmiana języka w trakcie: czas następnego kroku liczy się w nowym języku (tak jak `followLanguage`).
- Napisy zostają zawsze (kwestia bez głosu to sam napis). Czytnik ekranu dostaje kwestie przez istniejący `role="log"`.

### Do decyzji użytkownika (praca idzie według rekomendacji)
1. **Ustawienie tempa kwestii** (suwak 0,75–1,5× i opcja „bez samoczynnego przejścia”, dalej tylko klawiszem). Rekomendacja: tak, w E3, w ustawieniach dostępności.
2. **Glitch także obrazu 3D przy pominięciu** (nowy rodzaj efektu w `EffectDescriptor`, zmiana kontraktu, przejście `gameplay-post`). Rekomendacja: nie; zostaje glitch warstwy dialogu, bo `memory-glitch` trwa 1,4 s i przy szybkim pomijaniu męczyłby oczy oraz zjadał budżet błysków.
3. **Podział długich linii ink na zdania** (tag `#split` albo automat po zdaniach powyżej np. 160 znaków). Rekomendacja: nie teraz; wróćmy, gdy pojawią się nagrania.
4. **Wcześniejsze kwestie kroku widoczne nad bieżącą (przygaszone)** zamiast jednej kwestii na ekranie jak w kinie. Rekomendacja: przygaszone, bo przy wyborze opcji widać cały krok.

## Etapy
- **E1 (ten PR):** `LINE_PACE` i `LinePacer` w `app`, kontroler dialogu z `tick`, `skipLine`, `skipLines`, VM `spoken`/`speaking`, widok kwestia po kwestii, przycisk „Dalej”, pomijanie i przewijanie z glitchem, usta na kwestię, e2e przechodzą przez kwestie (`sayAll` w `e2e/helpers.ts`). Bramki: testy sesji bez przeglądarki (podział, czas, pomijanie, kolejność, opcje dopiero na końcu, usta), testy komponentu (klawisze, klik, przytrzymanie, glitch, brak koła w trakcie), test progu `LINE_PACE`; `pnpm gates`; e2e `smoke` lokalnie, reszta w CI.
- **E2 (po nagraniach ADR-0060):** tag `#voice` czytany przez runtime (`DialogueLine.voice`), `playLine` na start kwestii i `stopLine` na pominięcie, czas kwestii z długości nagrania (port `AudioScenePort` oddaje długość: zmiana kontraktu z ADR-em architekta). Bramka: test sesji z fałszywym portem audio.
- **E3 (po decyzji 1):** ustawienie tempa i trybu ręcznego, migracja ustawień (`SAVE_SCHEMA_VERSION`, jeśli ustawienia są w zapisie). Bramka: test ustawień i test tempa.

### Etap E3 (plan, 21.12)
Decyzja użytkownika 19.12: suwak tempa kwestii 0,75–1,5× i tryb bez samoczynnego przejścia.
- **Stan (odczyt kodu):** ustawienia gracza to `SettingsVm` w magazynie UI (`packages/ui/src/store/ui-vm.ts`), czyszczone przez `sanitizeSettings` i trzymane w `localStorage` pod `seki.settings.v1` (`packages/app/src/settings.ts`). W zapisie gry ich nie ma (`packages/persistence` nie zna ustawień), więc `SAVE_SCHEMA_VERSION` zostaje. Nowe pola z wartością domyślną nie zmieniają żadnej dotychczasowej domyślnej, więc `SETTINGS_REV` też zostaje (wzorzec pól z ADR-0060 i ADR-0097): stary wpis bierze 1× i przejście samoczynne.
- **Ustawienia:** `linePace` (mnożnik tempa, `LINE_PACE_RANGE` = [0,75; 1,5] obok `SUBTITLE_SCALE_RANGE`, krok 0,05, domyślnie 1) i `lineAutoAdvance` (domyślnie tak). Suwak i przełącznik w sekcji Dostępność, tekst w `i18n/{en,pl}`.
- **Tempo:** kwestia trwa `lineSeconds / linePace`, także na granicach 1,5 s i 9 s (przy 1,5× najkrótsza trwa 1 s, przy 0,75× najdłuższa 12 s). Kontroler mnoży krok zegara przez tempo (`pacer.tick(dt × linePace)`), więc zmiana w pauzie działa od bieżącej kwestii; usta rozmówcy ruszają się przez `current / linePace`.
- **Tryb ręczny:** przy `lineAutoAdvance = false` zegar kwestii stoi, kwestia czeka na „Dalej” (E, klik, przycisk); przewinięcie przytrzymaniem bez zmian.
- **Bramki:** test ustawień (zakres z obu stron, krok, domyślne 1× i tak, zapis i odczyt, stary wpis), test tempa w sesji bez renderera (0,75× dłużej, 1,5× krócej, tuż przed i tuż po końcu; tryb ręczny nie przechodzi sam, „Dalej” przechodzi), mutacje `docs/mutacje/0124-e3.json`, e2e `dialogue` z `sayAll` lokalnie.

### Wykonanie (etap E3, 21.12)
- Ustawienia `linePace` (`LINE_PACE_RANGE` w `packages/ui/src/store/hud-vm.ts`, czyszczone w `sanitizeSettings`: granice i krok 0,05) i `lineAutoAdvance`; suwak „Tempo kwestii w rozmowie” (75–150%) i przełącznik „Kwestie przechodzą same” w sekcji Dostępność. `SAVE_SCHEMA_VERSION` i `SETTINGS_REV` bez zmian (ustawienia w `localStorage`, nowe pola bez zmiany domyślnych).
- `DialogueController.tick` mnoży krok przez tempo i stoi w trybie ręcznym; efekt `talk` dostaje `current / linePace`. Mediana kwestii `pl` (69 znaków, 5,33 s) trwa 7,1 s przy 0,75× i 3,6 s przy 1,5×.
- Testy: `packages/app/test/dialogue-pace.test.ts` (ustawienia: domyślne, stary wpis, granice z obu stron, krok, zapis i odczyt; sesja: 0,75× i 1,5× tuż przed i tuż po końcu kwestii, zmiana tempa w trakcie, tryb ręczny i powrót do samoczynnego) i test panelu w `packages/ui/test/wave1-hud.test.tsx`. Dowód (`pnpm dowod`): pada bez zmiany, przechodzi z nią. Mutacje `docs/mutacje/0124-e3.json`: 14/14 padają (granice ×0,5 i ×3, krok ×0,5 i ×3, domyślne, zegar bez tempa, tryb ręczny pominięty, usta bez tempa); `--auto-progi`: 2/2.

## Konsekwencje
- Rozmowa trwa dłużej: przy medianie ok. 5 s na kwestię krok z czterema kwestiami to ok. 20 s, jeśli gracz nie pomija.
- Specy e2e, które klikają opcje zaraz po otwarciu rozmowy, muszą najpierw przejść przez kwestie (`sayAll`); w zamrożonej grze kwestie same nie ruszają.
- Testy sesji, które czytają `dialogue.lines` i `dialogue.choices`, działają bez zmian: VM dalej niesie cały krok, a `spoken` i `speaking` mówią, ile z niego widać.

## Zamknięcie 22.12

Decyzja użytkownika 22.12 (zgoda na rekomendacje przeglądu ADR-ów): reszta przechodzi do [ADR-0060](../0060-glosy-i-dzwiek.md), sekcja „Przejęte z ADR-0124”. E1 (#1736) i E3 (#1992) są w main. Przeszło E2 (tag `#voice` i czas kwestii z nagrania), odłożone razem z głosami.
