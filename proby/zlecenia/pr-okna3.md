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
- **G-2166** na tytule pętla rysuje kawałki miasta, których kafle są w pamięci; reszta dochodzi z kaflem. Gdy nie ma żadnego kafla wokół Seki, zostaje niebo pod gradientem i menu.

## Okna gry a strzałki
- Wspólna nawigacja: tytuł, trudność, twórcy, pauza z ustawieniami i zapisami, śmierć, ekran ładowania z błędem, sklep, łup, Breach, ekwipunek z arkuszami, telefon, karta postaci, postępy, dziennik, mapa.
- Własne klawisze, bez zmian: kiosk metra (strzałki wybierają stację, ADR-0071; nie był głuchy, za końcem listy przewija teraz resztę okna), okno czekania, ekran końcowy, koło rozmowy.
- Bez strzałek: karta rozliczenia zlecenia (jeden przycisk, zamyka go Enter) i komunikat o nowej mapie (przycisk „Przeładuj” tylko myszą, palcem albo Tabem).
- Mapa nie przesuwała się strzałkami ani gałką i nadal się nie przesuwa; kursor i znacznik z pada to G-1954.

