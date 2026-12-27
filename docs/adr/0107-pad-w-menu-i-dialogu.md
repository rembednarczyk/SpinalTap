# ADR-0107: Pad w menu i dialogu

Status: Przyjęty, etapy 1 (#1100), 2 (#1102) i 3 (#1955) w main; zostają znaki przycisków pada na ekranie i trzy luki w sterowaniu (28.11, decyzja użytkownika z 28.11: praca nad grą według listy P1 z audytu luk, `docs/audyt-luk.md`, punkt 10 listy „10 najważniejszych luk”: pad w menu i dialogu). Dotyczy ADR-0039 (dialog na kole, propozycja pada), ADR-0072 (pad w grze) i ADR-0097 (pad za kierownicą).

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

## Dane do budowy (22.12)

### 1. Stan na main (352110a1)
- Etapy 1 (#1100), 2 (#1102) i 3 (#1955) zrobione. Zostały znaki przycisków pada na ekranie.
- Klawisze rysuje 18 linii `<kbd` w 14 plikach `packages/ui/src`. Podpowiedzi samouczka składa `app/src/controllers/hint-sync.ts` z klawiszy albo ze słów dla dotyku.
- Pada czyta `engine/src/input/browser-input.ts`, przyciski gry są w `keymap.ts` (`padButtons`, `padDrive`). UI nie wie, którego urządzenia gracz używa.
- Luki w sterowaniu: G-1954 (S4, mapa miasta), wybór quickhacka padem (`quickhack: 0` w `keymap.ts`), kierunkowskazy (reszta ADR-0134).

### 2. Etapy, które zostały

| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| E4a | Wykrycie urządzenia: `inputDevice` (`keyboard`, `pad`, `touch`) w stanie UI | S | nic | `browser-input.ts`, `app/src/pad-menu-feed.ts`, `ui-vm.ts` |
| E4b | Komponent znaku przycisku i tabela „akcja → znak”, podmiana w HUD i podpowiedziach | M | E4a, zmiana klawiszy G-1982 (radio N, klakson B) | nowy `ui/src/hud/key-cap.tsx`, 14 plików z `<kbd`, `hint-sync.ts`, `i18n/{en,pl}` |
| E4c | Ekran sterowania z kolumną pada, znaki PlayStation | S | E4b | `controls-help.tsx`, `settings-panel.tsx` |
| E4d | Zrobione 27.12: Breach z krzyżaka, B zamyka (G-1953) | S | nic (E4a okazał się niepotrzebny) | `ui/src/breach`, `use-screen-nav.ts` |
| E4e | Mapa miasta z gałki: kursor, znacznik na A (G-1954) | S | E4a | `ui/src/citymap/city-map-panel.tsx`, `use-screen-nav.ts` |
| E4f | Quickhacki i kierunkowskazy z pada | M | E4b, wybór przycisków przez użytkownika | `keymap.ts`, `keymap.test.ts`, tabela znaków |

### 3. Wartości

| Wartość | Liczba | Źródło |
|---|---|---|
| Powtarzanie kierunku | po 0,4 s, potem co 0,12 s | kod, `pad-menu.ts` |
| Gałka w menu | włącza 0,6, puszcza 0,4 | kod, `pad-menu.ts` |
| Zmiana urządzenia na pad | pierwsze naciśnięcie albo wychylenie ponad 0,3 | propozycja bez pomiaru: dryf zużytej gałki rzadko przekracza 0,2 |
| Zmiana na klawiaturę | pierwszy klawisz albo ruch myszy ponad 10 px w klatce | propozycja bez pomiaru: trącenie biurka nie zmienia znaków |
| Rozmiar znaku | wysokość dzisiejszego `<kbd>`, najmniej 20 px na telefonie | propozycja, żeby układ HUD się nie przesunął |

Znaki domyślne to Xbox. `gamepad.id` z `054c` (Sony) daje znaki PlayStation. Rysuje je CSS, bez plików graficznych.

| Akcja | Przycisk | Akcja | Przycisk |
|---|---|---|---|
| Skok, w aucie ręczny | A | Celowanie, w aucie hamulec | LT |
| Kucnięcie, dwa razy unik | B | Strzał, w aucie gaz | RT |
| Użyj | X | Kamera | View |
| Apteczka | Y | Bieg, w aucie klakson | LS |
| Następna broń | LB | Skaner | RS |
| Zdolność | RB | Przeładowanie | krzyżak w dół |

### 4. Test przyjęcia
- **E4a:** test na atrapie pada: naciśnięcie A daje `pad`, klawisz W daje `keyboard`, wychylenie 0,2 nic nie zmienia.
- **E4b:** tabela typu `satisfies Record<akcja, znak>`, więc brak wpisu nie przechodzi typecheck. Test przechodzi po każdej podpowiedzi samouczka i każdym `<kbd` HUD-u: przy `pad` żaden nie pokazuje klawisza. Dziś pada w 18 miejscach.
- **E4c:** każda akcja z ekranu sterowania ma znak w obu kolumnach, a pad Sony pokazuje krzyżyk zamiast A.
- **E4d:** Breach od początku do końca samymi zdarzeniami pada: `packages/ui/test/pad-breach.test.tsx`, w sesji `packages/app/test/breach-keys-session.test.tsx`.
- **E4e:** znacznik na mapie od początku do końca samymi zdarzeniami pada (test komponentu). Dziś się nie da.
- **E4f:** wybór drugiego quickhacka i kierunkowskaz w lewo samym padem; `keymap.test.ts` pilnuje, że żaden przycisk nie ma dwóch akcji w tym samym trybie.
- Bez ziaren: symulacja nie bierze udziału, poza E4f, gdzie wystarcza jedno.

### 5. Przypadki brzegowe
- Odłączenie pada w grze: pauza i powrót do znaków klawiatury (dziś gra nie reaguje).
- Telefon z padem: dotykowe przyciski znikają, dopóki pad jest ostatnim urządzeniem; pierwszy dotyk je przywraca.
- Zmiana języka i urządzenia, gdy podpowiedź wisi: `HintSync` przerysowuje dziś tylko po zmianie języka, trzeba dodać urządzenie.
- Własne klawisze gracza nie zmieniają znaków pada (pad ma stały układ).

### 6. Zapis i złoty hash
Bez zmian w całym etapie. `inputDevice` żyje w sesji.

### 7. Czego nie wiadomo
- Jak to działa na prawdziwym padzie: żaden etap nie był sprawdzony na urządzeniu. Potrzeba 5 minut użytkownika z padem po E4b.
- Które przyciski dostaną quickhacki i kierunkowskazy: użytkownik przed E4f. Propozycja: w trybie skanera krzyżak wybiera quickhack, w aucie krzyżak w lewo i w prawo to kierunkowskazy.

## Wykonanie (etapy 2 i 3)

- **Koło dialogu z gałki (28.11).** Kąt lewej gałki wybiera slot (`slotAtAngle`). `stickAim` w engine, zdarzenie `seki:pad-aim` tylko w rozmowie (co najmniej 3° zmiany i raz przy powrocie gałki). W rozmowie gałka nie daje strzałek, krzyżak dalej przesuwa o slot, A wybiera.
- **Panele (20.12).** `useScreenNav` obejmuje panele `data-pad-nav`; pierwsza strzałka idzie na `data-pad-first`, a element `data-own-keys` zachowuje własne klawisze. Siatka ekwipunku oddaje ruch panelowi na krawędzi (`gridStep`, 6 kolumn), fokus na komórce ją wybiera, B zamyka arkusz przed ekranem (`useBackKey`).
- **Ilość w sklepie.** `shop/quantity.tsx`: pole tylko, gdy mogą pójść co najmniej 2 sztuki. Kupno n sztuk to n komend `buy-item`, każdą sprawdza symulacja.
- **Kiosk metra.** Pierwsze A przenosi fokus na bilet, drugie kupuje; jedno naciśnięcie nie kupuje biletu (ADR-0071).
- **Breach Protocol (27.12, E4d, G-1953).** Panel ma `data-pad-nav`, a `data-pad-first` niesie dozwolona komórka najbliższa ostatniemu wyborowi: tam fokus staje po otwarciu i po każdym wyborze, a po końcu gry na „Zakończ”. B i Escape robią to samo co „Odłącz”, po końcu to samo co „Zakończ”. Rozmowa, która zacznie się nad panelem, dostaje klawisze do swojego końca.
- **Jedno naciśnięcie działa raz (27.12).** Pauza (`app/src/hotkeys.ts`) pomija Escape, który zabrał panel (`defaultPrevented`), i Escape przytrzymany; `useBackKey` nie zamyka panelu klawiszem trzymanym od wcześniej, a Breach nie wybiera komórek przytrzymanym Enterem ani spacją.
- **Testy:** `packages/ui/test/pad-panels.test.tsx`, `shop-quantity.test.ts`, mutacje `docs/mutacje/adr0107-e3.json` (16 z 16 pada).

## Skutki

- Klawiatura też zyskuje: strzałki przenoszą fokus po menu, a Enter na przycisku działa jak dotąd (zdarzenie z klawiatury ma domyślną akcję, więc hook go nie klika drugi raz).
- Symulacja, zapis i złote hashe bez zmian.
- Nie sprawdzone na prawdziwym padzie (kontener bez urządzenia); testy podają stany przycisków i klawisze wprost.

**E4f, decyzja użytkownika 23.12:** krzyżak: w skanerze wybór quickhacka, w aucie lewo i prawo to kierunkowskazy. Zajęty kierunek: przesuwamy drugą czynność.
