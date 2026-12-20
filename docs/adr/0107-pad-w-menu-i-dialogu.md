# ADR-0107: Pad w menu i dialogu

Status: Przyjęty (28.11, decyzja użytkownika z 28.11: praca nad grą według listy P1 z audytu luk, `docs/audyt-luk.md`, punkt 10 listy „10 najważniejszych luk”: pad w menu i dialogu). Dotyczy ADR-0039 (dialog na kole, propozycja pada), ADR-0072 (pad w grze) i ADR-0097 (pad za kierownicą).

## Kontekst

Pad steruje grą (`BrowserInput` czyta `navigator.getGamepads()` i mapuje go na `InputFrame`), ale nie menu ani rozmowy. W menu i dialogu wejście gry jest wyłączone (`input.enabled = false`), a `poll()` zwracał wtedy pustą klatkę, nie czytając pada. Gracz z padem musi więc sięgać po mysz albo klawiaturę przy każdym ekranie tytułowym, pauzie, rozmowie i ekranie postaci. UI ma już obsługę klawiatury w panelach: koło dialogu (strzałki, Enter, cyfry), kiosk metra, okno czekania, ekwipunek, ekran postaci (klawisze zakładek, Escape). Zwykłe listy przycisków (tytuł, pauza, ustawienia, zapisy, ekran śmierci) nie reagowały na strzałki.

## Decyzja

1. **Klawisze menu z pada w engine** (`engine/src/input/pad-menu.ts`, `PadMenuReader`). Z układu „standard” W3C Gamepad: A → potwierdź, B → wstecz, LB i RB → poprzednia i następna zakładka, Start → pauza, krzyżak i lewa gałka → kierunki. Kierunek przytrzymany powtarza się jak przytrzymany klawisz: raz, po 0,4 s znowu, potem co 0,12 s. Gałka liczy się od 0,6 wychylenia i puszcza poniżej 0,4 (histereza). `BrowserInput` czyta pada także przy wyłączonym wejściu gry, zbiera klawisze do `takeMenuKeys()` i zapamiętuje wtedy wciśnięte przyciski. Dzięki temu A, które wybrało opcję w rozmowie, nie jest skokiem po powrocie do gry.
2. **Adapter w app** (`app/src/pad-menu-feed.ts`): klawisze menu idą do UI jako zdarzenia `keydown` na oknie z tymi kodami, które panele już obsługują (strzałki, `Enter`, `Escape`, `[` i `]` dla zakładek). Gdy gracz steruje, idą do gry, z wyjątkiem Startu, który pauzuje i wznawia bezpośrednio (zwykły Escape przy zablokowanym kursorze nie pauzuje).
3. **Nawigacja kierunkowa w UI** (`ui/src/menus/use-screen-nav.ts`, raz w `GameUi`). Na ekranie na wierzchu (`.screen`: tytuł, pauza z ustawieniami i zapisami, śmierć) strzałki przenoszą fokus na najbliższy przycisk w danym kierunku. Odległość wzdłuż kierunku liczy się raz, w poprzek dwa razy, w stożku 45°. Enter z pada klika przycisk z fokusem, bo zdarzenie wysłane przez skrypt nie ma domyślnej akcji przeglądarki. Na suwaku lewo i prawo z klawiatury zostają przeglądarce, a z pada przesuwają wartość o krok. Ekrany z własnymi klawiszami (okno czekania, ekran końca) mają `data-own-keys` i hook ich nie rusza. Przypisywanie klawisza w ustawieniach przechwytuje klawisz wcześniej, więc też go nie widzi.
4. **Zakładki ekranu postaci** przełączają `[` i `]` (bumpery pada), z zawinięciem.
5. **B w rozmowie nic nie robi** (ADR-0039): koło dialogu nie zamyka się na Escape, więc przypadkowe B nie przerywa sceny.

Wzorce:
- Adapter (GoF): pad zamieniony na interfejs klawiatury, który UI już ma, zamiast osobnej ścieżki w każdym panelu.
- Nawigacja kierunkowa fokusu (W3C CSS Spatial Navigation Level 1, szkic; „XY focus navigation” w wytycznych Microsoftu dla pada i pilota): krzyżak przenosi fokus na najbliższy element w kierunku.
- Powtarzanie przytrzymanego klawisza (opóźnienie i stała częstotliwość, jak autorepeat klawiatury).

Różnica wobec wzorców: zamiast natywnej nawigacji kierunkowej przeglądarki (niedostępnej w Chromium bez flagi) mamy prosty wybór najbliższego środka w stożku. Panele z własną obsługą klawiszy zachowują własną logikę.

## Etapy

1. Czytnik, adapter, nawigacja po ekranach i zakładki ekranu postaci (ten ADR, jeden PR).
2. Koło dialogu z gałki: kąt lewej gałki na slot przez `slotAtAngle(arcLayout(n), angle)` (propozycja z ADR-0039). Zrobione 28.11: `stickAim` w engine, zdarzenie `seki:pad-aim` z app tylko w rozmowie (co najmniej 3° zmiany i raz przy powrocie gałki), a w rozmowie gałka nie daje strzałek, żeby jedno pchnięcie nie przesuwało też podświetlenia; krzyżak dalej przesuwa o slot, A wybiera.
3. Ekwipunek, sklep, łup i kiosk metra: sprawdzenie, że strzałki z pada przechodzą przez ich własną obsługę, i pola akcji (np. ilość) na krzyżaku. Zrobione 20.12 (plan i wykonanie niżej).
4. Podpowiedzi przycisków pada w HUD i menu (ikony A/B zamiast klawiszy), gdy ostatnio użyto pada.

### Etap 3 (plan, 20.12)

Przegląd czterech paneli: adapter wysyła klawisze pada jako `keydown` na oknie (pkt 2), a nawigacja kierunkowa (pkt 3) działa tylko na `.screen`. Luki:

1. **Ekwipunek** (karta ekranu postaci). (a) Siatka czyta strzałki i Enter w `onKeyDown` własnego elementu, więc zdarzenie wysłane na okno do niej nie dociera: strzałki i A z pada nic nie robią, a bez fokusu w siatce nie ma od czego zacząć. (b) Przyciski akcji (Upuść, Modyfikacje, Zdejmij), sloty, filtry i sortowanie są poza zasięgiem pada. (c) Arkusz ilości (upuszczenie części stosu) ma suwak bez fokusu, lewo i prawo z pada go nie przesuwają, a B zamyka cały ekran postaci zamiast arkusza (tak samo arkusz potwierdzenia i modyfikacji).
2. **Sklep**: tylko Escape i E. Strzałki nie przenoszą fokusu, A niczego nie klika. Pola ilości brak: kupno po jednej sztuce, sprzedaż jednej albo całego stosu.
3. **Łup**: jak sklep, strzałki i A nic nie robią (B i E działają).
4. **Kiosk metra**: strzałki wybierają cel własną obsługą (przechodzą), B działa, ale A nic nie robi, więc biletu nie da się kupić padem.

Plan:
- `useScreenNav` obejmuje też panele z `data-pad-nav`, gdy żaden `.screen` nie jest na wierzchu; ostatni w dokumencie wygrywa, więc arkusz w karcie bierze klawisze przed kartą. Pierwsza strzałka bez fokusu idzie na `data-pad-first` albo na pierwszy przycisk. Fokus w elemencie `data-own-keys` wewnątrz panelu zostawia klawisze jemu.
- Sklep, łup, karta ekwipunku i jej arkusze dostają `data-pad-nav`.
- Siatka ekwipunku słucha okna, gdy ma fokus: strzałka przenosi fokus i wybór na sąsiednią komórkę, na krawędzi oddaje ruch nawigacji kierunkowej (do slotów, filtrów, akcji), A robi akcję domyślną. Komórka z fokusem jest wybrana.
- Arkusze: suwak ilości dostaje fokus od razu, B zamyka arkusz, nie ekran.
- Sklep: suwak ilości (od 1 do granicy, lewo i prawo z pada o 1) przy sprzedaży stosu (granica: liczba w stosie) i przy kupnie stosu i amunicji (granica: mniejsza z liczby sztuk, na które starcza pieniędzy, i miejsca w torbie dla stosu). Kupno n sztuk to n intencji `buyItem` (komenda `buy-item` bez zmian, symulacja sprawdza każdą sztukę).
- Kiosk: A przy wybranym celu przenosi fokus na przycisk biletu, drugie A go kupuje; jedno naciśnięcie dalej nie kupuje biletu (ADR-0071).
- Łup i kiosk bez pola ilości: linia łupu idzie w całości (`takeLoot` nie ma ilości), bilet jest jeden.

### Wykonanie (etap 3, 20.12)

Zrobione według planu, tylko w `packages/ui` (adapter w app i czytnik w engine bez zmian):
- `useScreenNav`: panele `data-pad-nav`, `data-pad-first`, `data-own-keys` w panelu i `moveFocus` dla siatki. Na ekranach (`.screen`) zachowanie bez zmian.
- Siatka ekwipunku: `gridStep` (6 kolumn, krawędź oddaje ruch panelowi), nasłuch okna przy fokusie w siatce; klawiatura idzie dalej przez `onKeyDown` siatki, a fokus idzie teraz za wyborem. Fokus na komórce ją wybiera.
- `useBackKey` w arkuszach ekwipunku (ilość, potwierdzenie, modyfikacje); ekran postaci pomija Escape, który arkusz już obsłużył.
- Sklep: `shop/quantity.tsx` (`stackRoomOf`, `buyLimit`, `useQuantity`, `QuantityField`); pole tylko, gdy mogą pójść co najmniej 2 sztuki. Dno ilości trzyma suwak (min 1), a ilość przycina się do granicy, gdy pieniądze albo miejsce spadną. Nowe klucze `shop.buyQty`, `shop.sellQty`, `shop.quantity` (en, pl).
- Kiosk: Enter przy wybranym celu przenosi fokus na bilet, Enter z pada na przycisku z fokusem go klika.

Testy: `packages/ui/test/pad-panels.test.tsx` (sklep: zakładka, ilość przy sprzedaży i kupnie; łup; kiosk; ekwipunek: siatka, A, arkusz ilości, B w arkuszu) i `shop-quantity.test.ts` (granice z obu stron). `pnpm dowod`: wszystkie 6 przypadków pada na plikach z `origin/main`, przechodzi ze zmianą. Mutacje `docs/mutacje/adr0107-e3.json`: 16/16 pada (każdy próg ×0,5 i ×3).

Ryzyka: kupno n sztuk wysyła n komend `buy-item` (każda z własnym dźwiękiem i zdarzeniem, jeśli sklep je ma); nawigacja w panelach działa też dla strzałek z klawiatury, więc strzałki w sklepie, łupie i ekwipunku przenoszą fokus. Nie sprawdzone na prawdziwym padzie ani w przeglądarce (układ suwaka w linii sklepu na telefonie).

## Skutki

- Klawiatura też zyskuje: strzałki przenoszą fokus po menu, a Enter na przycisku działa jak dotąd (zdarzenie z klawiatury ma domyślną akcję, więc hook go nie klika drugi raz).
- Symulacja, zapis i złote hashe bez zmian.
- Nie sprawdzone na prawdziwym padzie (kontener bez urządzenia); testy podają stany przycisków i klawisze wprost.
