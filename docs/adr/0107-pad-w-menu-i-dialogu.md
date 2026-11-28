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
3. Ekwipunek, sklep, łup i kiosk metra: sprawdzenie, że strzałki z pada przechodzą przez ich własną obsługę, i pola akcji (np. ilość) na krzyżaku.
4. Podpowiedzi przycisków pada w HUD i menu (ikony A/B zamiast klawiszy), gdy ostatnio użyto pada.

## Skutki

- Klawiatura też zyskuje: strzałki przenoszą fokus po menu, a Enter na przycisku działa jak dotąd (zdarzenie z klawiatury ma domyślną akcję, więc hook go nie klika drugi raz).
- Symulacja, zapis i złote hashe bez zmian.
- Nie sprawdzone na prawdziwym padzie (kontener bez urządzenia); testy podają stany przycisków i klawisze wprost.
