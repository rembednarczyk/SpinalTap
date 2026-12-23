# „Poprzednio” na ekranie wczytania (ADR-0057)

## Cel dla gracza
Po przerwie czytasz do trzech zdań o tym, co ostatnio zrobiłaś, zanim gra ruszy. Bieżący cel dalej podaje HUD. Wczytanie nie trwa przez to ani chwili dłużej.

## Co już jest w kodzie (ścieżki od `packages/`)
- `app/src/journal.ts:16` buduje dziennik z zadań, kontraktu i wspomnień. Kroki to polecenia („Porozmawiaj z…”), bez dat.
- `core/src/quest/quest-graph.ts:95`: postęp to `stepIndex` albo `completed`. Kolejność wątku: `MAIN_QUESTS` (`definitions.ts:250`).
- `restore` ma cały zapis przed budową symulacji (`app/src/session-flow.ts:106`). Idą tędy tytuł, pauza, śmierć i F9, bez wiedzy, skąd.
- `loadAsync` zaraz po `restore` wystawia toast „Wczytano” (`app/src/controllers/save-controller.ts:172-182`). `play` biegnie dopiero, gdy gra jest na ekranie.
- `LoadingController` nadpisuje całe pole `loading` (`loading-controller.ts:62`).
- Toast stoi 4,5 s (`controllers/shared.ts:6`), mieszczą się 4, zwykłe wypadają przed tymi z `keep` (`ui/src/store/ui-store.ts:487-535`).
- W pionie „Obróć telefon” zakrywa też wczytywanie (`ui/src/styles.css:924`).

## Jak działa
**Wybór.** Czysta funkcja `buildRecap(domain)` w `app/src/recap.ts` zwraca klucze:
1. Dwa ostatnie zamknięte kroki wątku głównego, starszy pierwszy. Krok kończący akt ma zdanie według zakończenia; bez zapisanego zakończenia wchodzi wcześniejszy.
2. Jedno zdanie z boku: wpis przypięty, potem bieżący kontrakt, potem pierwsze trwające zadanie poboczne z zamkniętym krokiem. Przypięcie liczy się tylko, gdy wskazuje bieżący kontrakt albo trwające poboczne z co najmniej jednym zamkniętym krokiem. Inne (wątek główny, poboczne bez kroku, stare ID) pomijamy i schodzimy niżej.
3. Gdy wyszło jedno zdanie, dochodzi stałe: po pierwszym kroku o kurierze, przy samym zdaniu z boku o czekającym Kaito.
4. Po `act3_ending` zdań głównych i stałych nie ma: zostaje zdanie z boku albo nic. Inaczej ten sam finał wracałby przy każdym wczytaniu.

Ukończone poboczne i licznik kontraktów pomijamy, bo mogły być dawno.

**Pusty dziennik** (także zapis startowy W-3), nowa gra i skok debugowy: ekran jak dziś, bez nagłówka.

**Czas.** Zdanie ma do 90 znaków. Czas czytania T = znaki / 15 na sekundę, co najmniej 6 s. Ekran znika po etapach, bez czekania i bez przycisku. Gdy do T brakuje ponad 1 s, tekst stoi w grze jako karta „Poprzednio” przez brakujący czas, co najmniej 4 s.

**Skąd wczytano.** Karta jest tylko po wczytaniu z tytułu. `loadAsync` czyta `ui.screen` przed odczytem zapisu i podaje `fromTitle` do `restore`. Po pauzie, śmierci i F9 zostaje sam tekst na ekranie: gracz przed chwilą grał.

**Karta** idzie przez `play`, więc staje pod „Wczytano”. Ma `keep`, `silent` i czas z nowego parametru `pushToastTimed`. Tekst to jeden klucz łączący (`recap.two`, `recap.three`) ze zdaniami jako parametrami. Z kartą W-3 się nie spotka, bo tamten zapis ma pusty dziennik.

**Brzegi.** `stepIndex` przycinamy do 0..liczba kroków. Błąd wczytania chowa tekst, ponowienie go przywraca. Nowszy start i wyjście do tytułu czyszczą pole.

**Czytnik.** Pusty `role="status"` wchodzi z ekranem, tekst po zamontowaniu. `silent` ukrywa kartę przed drugim czytaniem.

**Telefon.** Poziomo `min(520px, 80vw)`, 16 px, bez przewijania na 667×375. Pionowo na ekranie wczytania zakrywka znika, a „Obróć telefon” jest linią nad paskiem.

## Teksty przykładowe

| Kiedy | PL | EN |
|---|---|---|
| nagłówek | Poprzednio | Previously |
| pierwszy krok | Kaito z Neon Koi dał ci pierwszą robotę. | Kaito at Neon Koi gave you your first job. |
| stałe | Kurier Hebi siedzi za myjnią. | The Hebi courier is behind the car wash. |
| akt I, `seki` | Mori wyjął moduł, a ty zostałaś Seki. | Mori took the module out, and you stayed Seki. |
| kontrakt | Masz robotę od {giver}: {kind}. | You have a job from {giver}: {kind}. |
| po robocie | Robota zrobiona, zapłata czeka u {giver}. | The job is done; {giver} has your pay. |

Ok. 30 kluczy na język w `ui/src/i18n/{en,pl}/recap.ts`.

## Zapis i złoty hash
Bez zmian: `core` i `sim` nietknięte, `SAVE_SCHEMA_VERSION` zostaje 70.

## Podział na PR-y
1. **UI / HUD, S:** katalogi, pole `recap`, ekran, pion, `silent`.
2. **Infra / Build, M:** `recap.ts`, `fromTitle`, `LoadingController`, `SessionFlow`, czas toastu, `changelog.d/`. Po PR 1 i po H1 P4 (ADR-0031); nie równolegle z 0057 E2a.

## Przyjęcie
- Wybór: 0–3 zamknięte kroki, granica aktów, każde z 8 zakończeń, kontrakt `active` i `cleared`, `stepIndex` −1 i ponad listę, po finale z bokiem i bez.
- Przypięty wątek główny i przypięte poboczne z 0 kroków przy trwającym kontrakcie: zdanie o kontrakcie. Poboczne z 1 krokiem: zdanie o nim.
- Każdy krok z `QUEST_DEFINITIONS` ma zdanie albo jawny wyjątek; do 90 znaków także z najdłuższym `{kind}`.
- Czas: 90 i 91 znaków; brak 1,0 s bez karty, 1,1 s z kartą 4 s; brak 3,9 i 4,1 s.
- Sesja: karta z tytułu, bez karty z pauzy, F9 i śmierci; cztery zwykłe toasty jej nie wypychają; gra rusza w tej samej chwili z tekstem i bez.
- Mutacje: kolejność, przypięcie, `>` na `>=` przy 1 s, `fromTitle`, `keep`, czyszczenie.
- Zrzuty PL i EN z najdłuższym tekstem: 1280×720, 667×375, 390×844.

## Czego nie robimy
Lektora, dat, historii kontraktów, przycisku „dalej”.

## Ryzyka
- 15 znaków/s, 6, 1 i 4 s są bez pomiaru. Zmienia je Infra po pomiarze startu na telefonie (0079 E3b) i jednej próbie czytania przez użytkownika.
- NVDA i VoiceOver trzeba sprawdzić ręcznie.

## Krytyka
Wdrożone: przypięcie, źródło wczytania, kolejność i `keep` karty, jeden klucz łączący, usunięte 18 s, kto zmienia liczby, kolejność wobec H1 P4, cisza po finale. Zmienione: „po kilku kontraktach” zastąpił sam `act3_ending`, bo dziennik nie mówi, ile kontraktów było po finale. Odrzuconych brak.
