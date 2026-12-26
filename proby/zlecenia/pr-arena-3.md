Trzeci krok areny mechanik (ADR-0144): walka zza osłony, auto i panel, który można otworzyć na telefonie. Gracz nic nie zauważy: gra tej strony nie pobiera i nie ma jej w menu.

## Jak otworzyć
Po wejściu na main: <https://seki-senshi.onrender.com/?arena=oslona&godzina=13>

Panel: sytuacja, godzina, dwie kamery, start i pauza, klatka po klatce, od początku, tempo ×1 do ×0,1. Adres idzie za wyborem, więc link z paska przeglądarki otwiera to samo. Na słabszym telefonie dopisz `&quality=low`.

## Co się zmienia
- **Nowe sytuacje**
  - `oslona`: Seki i strzelec Hebi za niskimi murkami. Ona wychyla się i trafia, on się chowa, wychyla i trafia ją.
  - `oslona-ranny`: Hebi z połową zdrowia trafiony w drodze za murek i drugi raz, gdy się wychyla.
  - `auto`: Seki wsiada, rusza, hamuje i wysiada.
- **Kadr `cios`**: Hebi jest cały w każdej klatce obu kamer (w kroku 2 ucinało go w 0,90 s i 1,15 s). Każda sytuacja mówi teraz, jak szeroki ma być obraz; w węższym oknie postacie są mniejsze, ale całe.
- **Panel i zegar**: `arena-panel.ts`, `arena-play.ts`. Teksty PL i EN w i18n, poza katalogiem gry. Pole `situations` w `ArenaApi` usunięte, bo nic go nie czytało.
- **`sim`**: `ChunkDef.cover` (punkty osłony własnego świata) i `standingCar`. Miasto ma te same punkty co przedtem.
- **`engine`**: `stats.garmentsLoading`, jedna liczba do odczytu. Na jednym pasku `oslona` Hebi stał w pierwszej klatce bez kurtki: plik był już pobrany, kurtka jeszcze nie. Strona czeka teraz także na to.

## Rozmiar gry
| | przed | po |
|---|---|---|
| kod, który pobiera gra | 7 040 983 B (gzip 2 115 573) | 7 041 632 B (gzip 2 115 974) |
| paczka areny, tylko pod `?arena` | 6,6 kB | 15,2 kB |

## Dowód
- **Te same wywołania renderera co w grze:** test zgodności z sesją gry przechodzi dla wszystkich sześciu sytuacji, także z obrazem między krokami. Lista wyjątków bez zmian.
- **Przebieg sytuacji:** trafienia wypadają w klatkach paska, a test sprawdza, kto był wychylony, a kto schowany. W `auto` sprawdza kolejność: na piechotę, wsiada, jedzie, stoi, wysiada.
- **Kadr:** test liczy dla każdej klatki i obu kamer, czy Seki, Hebi i auto mieszczą się w obrazie.
- **Paski:** `auto`, `oslona`, `oslona-ranny` i `cios` obejrzane.
- **Telefon:** `e2e/arena.spec.ts` w oknie 800×360 i 360×800 z dotykiem: każde pole na ekranie i co najmniej 44 px, wybór sytuacji, trzy klatki, start. To emulacja, nie telefon.
- **Gra nie ładuje areny:** `boot.test.ts`, jak w kroku 2.
- **Mutacje:** `docs/mutacje/adr0144-arena-3.json` z progami automatycznymi, 54 z 54 zgodnie z oczekiwaniem (na maszynach GitHuba). Jedna ma przechodzić, z powodem w pliku. Po tym biegu doszła tylko zmiana importu w kamerze.
- **Bramki lokalnie:** wszystkie 7 zielone w drugim pełnym biegu, na ostatnim commicie. W pierwszym padł depcheck (cykl importów kamery i sytuacji, usunięty). Hashe bez zmian. Spec przeglądarki: 2 z 2.

## Co widać na paskach (do paczki ruchu, tu bez poprawek)
- **Hebi strzela przez murek.** W `oslona` w 2,98 s i w `oslona-ranny` w 2,65 s jeszcze kuca, a smuga wychodzi z lufy za murkiem i przechodzi przez niego. W `oslona` ten strzał trafia Seki.
- Kucający Hebi wystaje czubkiem głowy nad murek 1,2 m, choć murek ma wysokość osłon z W-3.
- Seki po rozkazie schowania się w `oslona` jeszcze w 1,85 s stoi wyprostowana z bronią, w 2,30 s jest w połowie drogi.
- `auto`: przy wsiadaniu (1,90–2,40 s) Seki sięga ręką do ziemi obok progu.

## Czego nie sprawdzono
- Prawdziwego telefonu: płynności, czasu pobierania i paska przeglądarki. Na tej maszynie, bez karty graficznej, strona startuje w 8–13 s.
- Kurtka Hebi: dwa zimne starty po poprawce były dobre. Licznik ma test, sam wyścig na stronie nie.
- Zgodności pozy z pełną grą w nowych sytuacjach (sprawdzone są wywołania renderera, nie obraz).
- Obraz nadal nie jest powtarzalny co do piksela, więc pasków nie porównuje się różnicą pikseli.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
