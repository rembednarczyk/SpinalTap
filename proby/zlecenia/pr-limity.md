Naprawia: G-2138, G-2140, G-2141

Plik gry, na który serwer nigdy nie odpowiadał, nie wracał do końca sesji. Seki w otwartym menu postaci zostawała figurą zastępczą mimo powrotu sieci, a kurtka ginęła, gdy model postaci zmienił się w czasie jej pobierania. Wszystkie trzy naprawione, każda osobnym commitem z testem.

## Zmiana
- **Jeden limit czasu dla wszystkich pobrań (G-2138).** Limit modeli (180 s na nagłówki, 30 s bez nowego kawałka, 120 s bez czytelnego body) jest teraz w `fetchBytes` (`model-fetch.ts`) i służy też spisowi modeli, dźwiękom, zbliżeniom aut i plikom miasta. Bez nowych liczb i bez drugiej kopii kodu. Po limicie pobranie jest przerwane, a plik idzie na zegar ponowień. Brak pliku (404) to dalej odpowiedź na stałe.
- **Seki wraca w otwartym menu (G-2140).** Klatka otwartego menu pyta o jej plik, gdy pozwala zegar. Dziesięć otwarć w 10 s to jedno ponowienie zamiast dziesięciu. Zamknięte menu i zamknięta scena nie pytają.
- **Kurtka na bieżący model (G-2141).** Postać czeka na sam plik, a kurtka idzie na model i strój z chwili, gdy plik już jest. Jedna prośba o plik, także po dwóch zmianach modelu i po powrocie do pierwszego. Postać, która odeszła, nie zakłada nic.

Start gry nie czeka dłużej: limity klatek w `start-prep.ts` są bez zmian, a na kurtkę start dalej czeka tylko do końca pierwszej próby. Niezależna kontrola zmierzyła start przy spisie modeli, który milczy cały czas, bez skracania limitu: 38,1 s z tą zmianą i 37,5 s bez niej, po jednym przebiegu w Chromium bez GPU.

## Próba w przeglądarce
Jeden przebieg, Chromium bez GPU, serwer nigdy nie odpowiada na pierwszą prośbę o spis modeli. Limit 180 s skrócony do 20 s w karcie próby, nie w kodzie.

| Czas | Zdarzenie |
|---|---|
| 1,4 s | pierwsza prośba o spis, bez odpowiedzi |
| 18,5 s | gracz klika Start |
| 21,5 s | limit: prośba przerwana, serwer widzi zamknięte połączenie |
| 26,6 s | gra pokazana, postacie jako figury zastępcze |
| 27,3 s | druga prośba o spis |
| 46,5 s | 12 postaci w swoich modelach, każdy plik modelu pobrany raz |

## Czego nie ma
- **Tekstury detalu są dalej bez limitu.** Babylon ładuje je przez `new Image()` i nie oddaje tego obrazu, więc nie ma czego przerwać. Zawieszona zostawia szarość zamiast wzoru.
- Na bardzo wolnym łączu dźwięk albo plik miasta, który ponad 180 s czeka w kolejce przeglądarki za modelami, jest przerywany i pytany ponownie. Modele miały tę regułę już wcześniej.
- Telefon niesprawdzony.

## Testy
Nowy `file-limit` (limity z obu stron co do milisekundy, 404 i 503, nagranie, zbliżenie auta i zestaw miasta po zawieszeniu), nowe przypadki w `model-manifest-retry`, `preview-warm` i `menu-and-garment-retry`. `pnpm dowod` dla każdego glitcha: pada bez zmiany, przechodzi z nią. Mutacje `docs/mutacje/limit-pobran.json`: 21 z 21, progi limitu ×0,5 i ×3 padają. `pnpm gates`: zielone.

Dwa istniejące testy zmieniły oczekiwanie razem z zachowaniem: G-807 w `preview-warm` i w `model-bytes` liczyły na prośbę przy samym otwarciu menu, a teraz pyta pierwsza klatka menu po przerwie zegara. Atrapy `fetch` w testach spisu oddają bajty zamiast `json()`. Złote hashe, migawki, zapis i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
