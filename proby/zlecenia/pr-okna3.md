Naprawia: G-2170, G-2171, G-2172, G-2166.

Część G-2008: uszkodzony stan rozmów w zapisie mówi graczowi „Gra nie umie odtworzyć tego zapisu.” (en i pl), a powód idzie do konsoli. Pierwsza część (powrót do tytułu z ekranu ładowania) zostaje otwarta, czeka na decyzję.

## Co się zmienia dla gracza
- Telefon, karta postaci, postępy, dziennik i mapa miasta działają na strzałki i pada, tak jak sklep i ekwipunek. Pierwsza strzałka staje na otwartym wątku, wybranym atrybucie, otwartej liście albo pierwszym narzędziu mapy. Dłuższy tekst przewija się w górę i w dół w drodze do następnego przycisku. Gdy przycisk znika po naciśnięciu, fokus idzie na najbliższy.
- Podpowiedzi „Brak miejsca, by wysiąść”, „Brak miejsca, by je odłożyć” i „Drzwi na kod: zamknięte” nie mają już klawisza, a na telefonie przycisku „Użyj”: samo zdanie stoi pod celownikiem.
- Auto uliczne nie przepycha Seki przez cienką ścianę ani płot.
- Po wyjściu do tytułu przy brakującym kawałku mapy za menu dalej stoi miasto.

## Jak
- **G-2170** `data-pad-nav` na telefonie i na ramie kart ekranu postaci; nowe `data-pad-scroll` (`pad-scroll.ts`) dla tekstu i `useKeptFocus` dla znikających przycisków. Klawiatura przewija jak przeglądarka, pad po pół widoku.
- **G-2171** prezenter oznacza odmowy po kluczu podpowiedzi (`promptRefused`), nie po treści.
- **G-2172** `pushPlayerOut` i `wedged` sprawdzają całą drogę, nie jej koniec. Gdy droga jest zamknięta, Seki zostaje przy ścianie po swojej stronie i wychodzi wzdłuż niej za przód albo tył auta. Gdy zamknięte jest wszystko, stoi bez drgań, aż auto odjedzie.
- **G-2166** na tytule pętla rysuje kawałki miasta, których kafle są w pamięci; reszta dochodzi z kaflem. Dźwięk słucha z miejsca Seki także za tytułem, więc głośniki radia i dźwięki pomieszczeń pomijają kawałki bez kafla, dopóki kafel nie przyjdzie; wcześniej ich odczyt zatrzymywał pętlę rysowania. Gdy nie ma żadnego kafla wokół Seki, za menu zostaje niebo z odległą panoramą wież nad pustym terenem, gra rysuje dalej, a Nowa gra się uruchamia.

## Okna gry a strzałki
- Wspólna nawigacja: tytuł, trudność, twórcy, pauza z ustawieniami i zapisami, śmierć, ekran ładowania z błędem, sklep, łup, Breach, ekwipunek z arkuszami, telefon, karta postaci, postępy, dziennik, mapa.
- Własne klawisze, bez zmian: kiosk metra (strzałki wybierają stację, ADR-0071; nie był głuchy, za końcem listy przewija teraz resztę okna), okno czekania, ekran końcowy, koło rozmowy.
- Bez strzałek: karta rozliczenia zlecenia (jeden przycisk, zamyka go Enter) i komunikat o nowej mapie (przycisk „Przeładuj” tylko myszą, palcem albo Tabem).
- Mapa nie przesuwała się strzałkami ani gałką i nadal się nie przesuwa; kursor i znacznik z pada to G-1954.

## Do wiadomości
- `partFrom` w `push-player.ts` (auta z fizyką) też sprawdza tylko koniec drogi. To wniosek z kodu, bez próby w grze, poza tą zmianą.
- Komunikat o nowej mapie nie jest osiągalny strzałkami ani padem.
- Auto pchające wzdłuż może przesunąć Seki obok końca cienkiej ściany, gdy jej środek mija koniec o 2,5 cm (1 z 238 układów drugiej kontroli, tak samo na main).
- W narożniku ze skośną ścianą i w zagłębieniach U i V przy aucie zdarza się (4 z 402 i 15 z 238 losowych układów z kontroli), że Seki nie wyjdzie, idąc prosto w żadną stronę. Na main te same układy dają to samo.
- Wyjątek w jednej klatce zatrzymuje pętlę rysowania na stałe, a komunikat „Coś poszło nie tak” mówi wtedy, że gra działa dalej. Tak jest też na main, poza tą zmianą.
- Kiosk metra zostaje przy własnych klawiszach, więc jako jedyne okno z G-2170 nie idzie wspólną drogą.

## Testy
- Nowe: `push-thin-wall` (sim), `prompt-refusal-ui` (app), `pad-scroll` i `pad-windows` (ui). Dopisane: `save-refused-session`, `import-over-ring` (app; także z prawdziwym `SynthAudio` za tytułem), `radio-chunks` (engine), `tile-world-memories` (sim).
- Mutacje `docs/mutacje/okna-strzalki.json`: 49 z 49 padają, każda poprawka cofnięta osobno, progi w obie strony.
- W Chromium na podglądzie samego interfejsu (bez sceny 3D), 806 × 347 i 1280 × 720: przed zmianą strzałka nie dawała fokusu w telefonie ani na czterech kartach, po niej dochodzi do każdego przycisku. Zrzuty z widocznym fokusem i odmową bez klawisza obejrzane przy 806 × 347.
- G-2166 w Chromium na zbudowanej grze, z teleportem w miejsca bez kafli (1700, 0) i (2800, 400): za tytułem klatki idą dalej (23 → 42 i 44 → 110 w 10 s), zero wyjątków, po powrocie kafla i Nowej grze gra się toczy. Zrzuty obu tytułów obejrzane.
- Złoty hash stoi, `hashes:check` zielone.
- `pnpm gates`: zielone, 7 z 7 (po rundzie 2).
- Wszystkie testy `packages/ui` i `packages/app`: 2177 passed (2177), bez padniętych (przed poprawką dźwięku; po niej testy powiązane w `pnpm gates`).

Nie sprawdzono: okien i dosunięcia w całej grze w przeglądarce, prawdziwego pada ani telefonu. Do miejsc bez kafli w grze prowadził tylko teleport z API debugowania. e2e nie było puszczane lokalnie, liczy je CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
