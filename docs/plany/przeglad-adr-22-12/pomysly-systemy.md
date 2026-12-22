# Wyróżniki: świat i systemy (22.12)

Kod: main 1429e6f0, tylko odczyt. Ścieżki względem `packages/` (`sim/`, `core/`, `app/`, `engine/`, `ui/` to ich `src/`). Rejestry: worktree rejestr-1374. Testów, gry i pomiarów nie uruchamiałem. „Propozycja” = liczba do zatwierdzenia albo pomiaru.

Punkt wyjścia: bot przechodzi akt I w 104–268 s gry (docs/plany/trasa-2h.md, T1). Do planu 120 minut brakuje rzeczy do robienia między celami, więc pierwszeństwo mają pomysły, które działają na ulicy bez nowej treści pisanej.

## Kolejność
1. Wspomnienie świadka (najmocniejszy, łączy fabułę z symulacją)
2. Golem zna jutro (najtańszy, pierwszy PR bez zmian w symulacji)
3. Przepisowa ucieczka
4. Oświadczenie sprawcy
5. Lublin 2026 pod neonem
6. Przejmij moją ucieczkę
7. Korytarz życia (najsłabszy co do oryginalności, warto dołożyć do P4, które i tak jest w planie)

## 1. Wspomnienie świadka
Gracz: ktoś zobaczył kradzież i zadzwonił. W telefonie pojawia się wspomnienie: 6 s tego zdarzenia oczami tej osoby, z Seki widzianą z boku. Później to wspomnienie można usunąć Golemem albo odkupić, zanim zrobi to Kagami.
- Jest: `WitnessCalling` i `CrimeReported` z `witnessId` (core/events/domain-events.ts:160-162), telefon trwa 5 s, wzrok 22 m (core/crime/rules.ts:119-121), świadek na mapie (app/presenters/heat-hud.ts:40), stała kamera w dowolnym punkcie (engine/camera/camera-rig.ts:254), efekt „memory-glitch” (app/presenters/quests.ts:69), wszystkie pozy idą przez `RenderPort` (core/ports/render-port.ts). Lista hacków na osobę ma 4 z 5 miejsc (core/hacking/quickhacks.ts:32-61).
- Brak: rejestrator. Nagrania obrazu, killcama ani powtórek nie ma w kodzie, w planie ani w rejestrach (grep).
- Rozwiązanie: Decorator na `RenderPort` w `app` z buforem kołowym: 6 s, 20 próbek/s, 40 postaci i aut w 25 m, czyli 4800 póz, ok. 0,3 MB w tablicy liczb (rachunek, bez pomiaru). Odtworzenie przy zapauzowanej symulacji, więc złoty hash i zapis bez zmian. Powtórne liczenie symulacji (`runReplay`, sim/replay/replay.ts:15) odrzucam: średni krok ok. 0,63 ms na maszynie CI (ADR-0046:241), telefon wolniejszy.
- Pierwszy PR: rejestrator i wpis „Wspomnienie świadka” w telefonie po ucichnięciu pościgu. Nic nie przerywa ucieczki. Bufor sprząta nowa gra i wczytanie (plan H1).
- Krok 2, osobna decyzja: hack „Odczyt wspomnienia” (usuwa zgłoszenie w trakcie telefonu), sprzedaż Kagami, przydomek z ulicy (pomysł z ludzie.md ma ten sam krok 2, warto zrobić jeden ADR).
- Podobne: Cyberpunk 2077 ma nagrane przez autorów braindance'y, Shadows of Doubt ma nagrania kamer i zeznania świadków. Wyszukiwanie nie pokazało gry, w której ogląda się własny czyn oczami przypadkowego przechodnia.
- Kiedy: przy pierwszym zgłoszonym przestępstwie, czyli zwykle w pierwszej godzinie; fabularnie wzmacnia akt I (75.–105. minuta).
- Test: czyn przy jednym świadku daje jedno wspomnienie; oko kamery w miejscu świadka ±0,2 m; po odtworzeniu stan sceny i hash bez zmian; po wczytaniu bufor pusty.

## 2. Golem zna jutro
Gracz: Golem pokazuje następne 24 godziny i nigdy się nie myli. „04:20–05:05 mgła, strażnicy widzą na 11 m zamiast 18”. Gracz czeka do tej godziny i wchodzi.
- Jest: pogoda to czysta funkcja ziarna i zegara (core/world/weather.ts:4), mgła i smog skracają wzrok (sim/systems/ai/weather-sight.ts:18-26), deszcz głuszy kroki (sim/systems/ai/weather-hearing.ts), rozkład patroli i ruchu to funkcja ziarna i zegara (sim/world/police-patrol.ts:11-19, sim/world/traffic.ts:110), plany dnia w sim/content/schedules.ts, czekanie do 24 h (app/controllers/wait-controller.ts:21,70).
- Brak: podglądu pogody i godzin w interfejsie („forecast” w kodzie tylko w jednej scence metra).
- Pierwszy PR: pasek 24 h w oknie czekania: pogoda, zasięg wzroku i słuchu w procentach. Sam `app` i `ui`.
- Krok 2: przy celu zlecenia okno bezpiecznego przejścia, policzone tą samą funkcją co test cichej drogi (G-1851, decyzja 22.12). Strażnik na posterunku omiata co 8 s, w szukaniu co 3 s (ganger-ai-system.ts:49-56). Pokazywać tylko oznaczonych strażników w fazie spokoju.
- Podobne: Zelda BotW ma dokładną prognozę na kilka godzin, a deszcz głuszy kroki. Sama prognoza to rzecz znana. Różnica: godzina wejścia staje się częścią planu, bo z jednego miejsca widać pogodę, wzrok, słuch i patrole, a mówi to postać, która w akcie III milknie.
- Ryzyko: mgła jest możliwa tylko 3–11 (weather.ts, FOG_HOURS), więc gracz może w kółko czekać na świt. Zlecenia z godziną (transport W-3 o 06:00) to hamują.
- Test: 1000 godzin na 3 ziarnach, prognoza równa późniejszemu odczytowi.

## 3. Przepisowa ucieczka
Rozwinięcie „Kierowcy w tłumie” z ruch.md. Gracz: zgubiła wzrok policji, zwalnia do limitu, jedzie w sznurze aut i radiowóz mija ją o pas dalej. Jazda pod prąd zdradza ją natychmiast.
- Jest: jazda chodnikiem i pod prąd (sim/world/reckless.ts:62), limit pasa (sim/content/traffic-lane.ts:37), krąg szukania 150 m (core/crime/rules.ts:51), patrole ze wzrokiem 40 m (core/crime/patrol.ts:27).
- Brak: dziś załoga poznaje ją od razu w każdym aucie: `else if (hunted) w.seen = 1` (sim/systems/police-patrol-system.ts:56).
- Pierwszy PR: tylko faza szukania i tylko za kierownicą. Jazda zgodna z limitem i kierunkiem: 20 m i 3 s; wykroczenie: 40 m od razu. Bez kierunkowskazu, bez świateł i bez zmiany kontraktu wejścia.
- Potem: inne auto (8 m, 4 s), sygnalizacja (35 węzłów, pomiar z ruch.md), kierunkowskaz.
- Zależność: decyzja „Szybciej zawsze” (G-1839) sprawia, że na prostej już się nie ucieknie, więc ta mechanika daje drugą drogę wyjścia. Kolejność: G-1863, G-1839, potem to.
- Podobne: pierwsza Mafia karze za prędkość i czerwone światło; w znanych mi grach ucieczka polega na oddaleniu się. Jazdy przepisowej jako kryjówki w wyszukiwaniu nie znalazłem.

## 4. Oświadczenie sprawcy
Gracz: lekko stuka auto. Kierowca wysiada, ogląda zderzak i wyciąga druk oświadczenia. Można zapłacić, podpisać albo odjechać. Seki nie pamięta, jak się nazywa, więc w rubryce „imię i nazwisko” zostaje puste miejsce albo „Seki Senshi”. Dzień później dzwoni ubezpieczyciel.
- Jest: kto w kogo wjechał i z jaką prędkością (sim/world/vehicle/crash-deeds.ts:29-42), postać kierowcy (ejected-driver.ts), klip wysiadania `CarAct "exit"` (core/ports/types.ts), rozmowy ink, `set_alias` (narrative/ink/pl/m0.ink:61), wiadomości w telefonie (app/phone.ts).
- Brak: reakcji kierowcy na stłuczkę. Poniżej 4 m/s nic się nie dzieje, od 4 m/s to `vandalism` przy świadkach (police-ram.ts:14, decyzja 18.12). Art. 44 PoRD (obowiązki po kolizji) nie ma w docs/prawo-drogowe.md; treść znam z wiedzy ogólnej, trzeba dopisać z ustawy.
- Pierwszy PR: tylko 2,5–4 m/s (`HIT_SPEED`–`RAM_SPEED`), czyli bez ruszania decyzji 18.12. Kierowca staje, wysiada, czeka 20 s; trzy odpowiedzi; odjazd = numer w zgłoszeniu.
- Do użytkownika: czy próg podnieść do 8 m/s, jeśli Seki zostaje na miejscu.
- Podobne: w grach głównego nurtu nie znalazłem; mody do GTA V (Crash Encounters) i Cyberpunka 2077 dodają zapłatę i mandat. Bez druku i bez nazwiska.
- Ryzyko: gag po trzecim razie nudzi. Najwyżej raz na 10 minut, 4 warianty kierowcy, inaczej kierowca tylko trąbi. Stojące auto korkuje ulicę: ma zjechać na bok jak przy wraku.

## 5. Lublin 2026 pod neonem
Gracz: na Rynku albo Krakowskim przytrzymuje przycisk. Gasną neony, znikają megabloki i nadbudowy, zostaje miasto, które zna z prawdziwego życia. Puszcza i wraca 2077.
- Jest: budynki z OSM i GUGiK jako baza, a 2077 dołożone osobno: megabloki (engine/renderer/mapcity/skyline.ts), nadbudowy jako czysta funkcja budynku (vertical-plan.ts:12-20), neony w osobnej siatce komórki `map-signs` (cell-builder.ts:110-150), drony we wspólnej siatce.
- Brak: nadbudowy są wypieczone w siatce fasad razem ze ścianami, więc nie da się ich zgasić osobno. Propozycja: indeksy warstwy 2077 na końcu tej samej siatki, wtedy przełączenie to krótszy zakres rysowania, 0 nowych wywołań.
- Pierwszy PR: gasną skyline, neony i drony, tylko obraz, przytrzymanie w skanerze. Trzy migawki: Rynek, Krakowskie, Plac Zamkowy.
- Krok 2: nadbudowy. Krok 3: tablice z danych OSM (ADR-0064 pkt 7) czytane właśnie w tym widoku i jedno wspomnienie aktu I.
- Podobne: Titanfall 2 i Dishonored 2 przełączają czas w przygotowanych poziomach. Dla prawdziwego miasta z danych geodezyjnych nie znalazłem.
- Ograniczenia: tylko obraz, bryły w symulacji zostają; Alchemia nie istnieje w 2026, więc tam widok wyłączony; stojąc na nadbudowie też.
- To także argument za kończeniem zabytków (0068 Z3, 0062) i za zamknięciem 0123: porównanie epok daje więcej niż drugi styl.

## 6. Przejmij moją ucieczkę
Gracz: ma trzy radiowozy na karku, wysyła znajomemu ten moment. Tamten otwiera link w przeglądarce i gra od tej sekundy.
- Jest: eksport i import zapisu z kontrolą sumy i schematu (app/controllers/save-controller.ts:23-69, persistence/save-codec.ts:16-50), osobny slot importu, ziarno i zegar w zapisie, pościg z radiowozami w zapisie od v59 (core/save/save-snapshot.ts:657).
- Brak: `navigator.share` ani czytania zapisu z adresu nie ma (grep). Zwykłe auta nie są zapisywane (sim/systems/traffic-system.ts:449), wracają z rozkładu ziarna i zegara, więc układ będzie zbliżony. Rozmiaru zapisu nie zmierzyłem.
- Pierwszy PR: „Wyślij ten moment” w pauzie, plik przez systemowe udostępnianie, bez serwera. Potem link z zapisem w części po `#`, jeśli po kompresji zmieści się w ok. 8 KB (propozycja).
- Ten sam przycisk daje zgłoszenie błędu z playtestu z gotowym stanem (luka 4 w docs/audyt-luk.md:70).
- Podobne: State Share w Stadii robiło to samo (Crayta, Hitman 3), ale usługa jest zamknięta. Pomysł znany, dziś prawie nieobecny; przeglądarka go ułatwia.
- Ryzyka: starsza wersja gry nie wczyta nowszego zapisu; zapis zawiera cały postęp i zdradza fabułę, więc wyzwanie ma podstawić stan startowy wątku; stan rozmów z obcego pliku (`narrative`) trzeba traktować jak niezaufane dane.

## 7. Korytarz życia
Gracz: słyszy syrenę, auta przed nim rozjeżdżają się na boki i robi się pusty środek. Może nim uciec, ale pojedzie nim też radiowóz. W skradzionym radiowozie sam włącza syrenę i miasto otwiera drogę przed nim.
- Jest: auta zjeżdżają na prawo przed syreną (sim/systems/traffic-siren.ts:13-22), kradzież radiowozu z lokalizatorem 30 s (core/crime/rules.ts:88), klakson w wejściu (core/ports/input-port.ts:63).
- Brak: układu lewy w lewo, reszta w prawo (ADR-0133 P4), syreny dla Seki (`sirenOn` zna tylko jednostkę policji, police-siren.ts:27).
- Pierwszy PR: jak w P4, na jezdni z dwoma pasami w jednym kierunku. Dopiero drugi: syrena w skradzionym radiowozie pod klaksonem.
- Podobne: rozjeżdżanie się aut przed syreną jest w wielu grach. Własny jest układ korytarza i to, że zapowiada pościg.
- Nie wiem, ile jest takich jezdni na mapie; od tego zależy sens. Policzyć przed ADR-em. Kolizja: H5 (plik ruchu ma 499 z 500 linii).

## Odrzucone
- **Metro jako pułapka**: dziś można wsiąść w trakcie pościgu, jeśli nie ma zlecenia (core/world/metro.ts:70), i to darmowa ucieczka. Radiowóz czekający na stacji docelowej to dobra poprawka i dopisek do 0116, ale nie wyróżnik.
- **Golem przestawia światła**: znane z Watch Dogs. Zostaje jako dodatek do sygnalizacji.
- **1200 mieszkańców z planem dnia** (0081): duży koszt, mało widać.
- **Liczenie symulacji naprzód na żywo**: 3 s to 180 kroków, ok. 110 ms na maszynie CI, za dużo na telefon.
- **Przydomek od ulicy**: dobry, opisany w ludzie.md; nie powtarzam.

## Pytania do użytkownika
1. Które dwa wziąć najpierw? Rekomendacja: 2 (tani, od razu widoczny) i 1.
2. Stłuczka: czy próg podnieść z 4 do 8 m/s, gdy Seki zostaje na miejscu (zmienia decyzję z 18.12)?

## Nie sprawdzono
Wydajność rejestratora i odtwarzania na telefonie; czy animacje z samych póz wyglądają dobrze bez zdarzeń strzału; rozmiar zapisu; liczba jezdni dwupasowych jednokierunkowych; wygląd miasta bez warstwy 2077. Porównania z grami: wyszukiwanie w sieci (22.12) i wiedza ogólna, bez pełnego przeglądu rynku.

Źródła z sieci: pcgamer.com (Mafia i przepisy, GTA 3), gta5-mods.com (Crash Encounters), pcgamer.com (mod z mandatami do Cyberpunka 2077), 9to5google.com i androidcentral.com (State Share), tvtropes.org i pcgamer.com (Shadows of Doubt).
