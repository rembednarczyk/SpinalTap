Naprawia: G-2180, G-2182, G-2181

Pojedynczy błąd w klatce nie zatrzymuje już obrazu. Gdy błąd wraca bez przerwy, okno mówi, że gra się zatrzymała, i daje przeładowanie strony. Do tego strzałki i pad w komunikacie o nowej mapie i na karcie rozliczenia, auto z fizyką, które nie wypycha Seki przez cienką ścianę, i brakujący test zegara dźwięku.

## Błąd w klatce (G-2180)
**Przyczyna.** Babylon prosi o następną klatkę dopiero po udanym powrocie z bieżącej. Wyjątek był więc ostatnią klatką: obraz stał, ekran ładowania się nie kończył, a komunikat mówił, że gra działa dalej.

**Jeden błąd.** Klatka przepada, następna idzie, gracz widzi dzisiejszy komunikat (najwyżej raz na 10 s), a konsola ma błąd z pełnym śladem. Ten sam błąd, także z inną liczbą w treści, trafia do niej raz na 10 s.

**Błąd bez przerwy.** Gra staje po 2 s bez dobrej klatki i co najmniej 5 błędach z rzędu. Sam licznik klatek to przy 240 Hz ułamek sekundy, a sam czas zatrzymałby grę po dwóch błędach rozdzielonych kartą w tle.
- Pętla stoi, dźwięk milknie, wskaźnik myszy jest wolny. Okno po polsku i angielsku działa na klawiaturze, padzie i dotyku.
- Okno jest na stronie samo, więc klawisze gry nie działają pod nim, a F5 znów odświeża stronę.

**Obraz po błędzie.** Próba w Chromium pokazała drugą usterkę: po błędzie w środku rysowania mapy cieni gra szła dalej, ale rysowała się z miejsca lampy. Kamera, uniformy, mapowanie tonów i cel wracają teraz po każdej nieudanej klatce.

**Zapis.** Wyjątek w środku kroku symulacji zostawia krok zrobiony w połowie, a następny dobry krok tego nie naprawia. Autozapis nie pisze wtedy do nowej gry albo wczytania, więc ostatni dobry zapis zostaje, i mówi o tym graczowi, gdy zapis by wypadał. Błąd w samym rysowaniu autozapisu nie wstrzymuje. Okno zatrzymania nie proponuje zapisu. Zapis ręczny z menu pauzy po pojedynczym błędzie działa jak dotąd.

**Zostaje:** gdy grę zatrzyma stały błąd samego rysowania, ukrycie albo przeładowanie strony nadal zapisuje autozapis z tej chwili, tak jak przedtem. Następna paczka to zamyka.

**Bez zmian:** tryb reference, `restPeriod`, utrata kontekstu WebGL i arena (jej pętla to inna funkcja, tylko na czas przygotowania).

## Strzałki i pad (G-2182)
- **Komunikat o nowej mapie:** strzałka w górę z pierwszego rzędu okna prowadzi do niego, w dół z powrotem, a A naciska „Przeładuj”. Droga nie zależy od tego, gdzie komunikat jest narysowany.
- **Karta rozliczenia:** nad rozmową i w metrze strzałki ją czytają i dochodzą do przycisku. Wyjątek: w układzie z myszą i oknie niższym niż ok. 390 px karta nad rozmową nie ma miejsca na treść, więc strzałki stoją w miejscu; A albo Enter ją zamyka. W układzie dotykowym działa w każdym z 6 sprawdzonych rozmiarów.
- **Zostaje:** gdy gracz steruje Seki, strzałki to chód, więc karta znika po 15 s albo na Enter. Rozmowa, kiosk metra, okno czekania i ekran końca mają własne strzałki; z nich do komunikatu prowadzą Tab, mysz i palec.

## Auto i cienka ściana (G-2181)
`partFrom` sprawdzał tylko koniec odsunięcia, a za cienką ścianą miejsce znów jest. Liczy się teraz cała droga, tą samą funkcją co w #2163 (`fitsAlong`). Przy ścianie 1 i 5 cm wzdłuż boku Seki lądowała po drugiej stronie, teraz wychodzi innym bokiem.

`slides` zostaje bez zmian: obejście końca ściany o 2,5 cm to ta sama reguła, która przepuszcza Seki obok słupka, gdy ciało tylko się o niego ociera. Zmiana wymagałaby nowego progu w regułach ruchu.

## Testy
- **Chromium (SwiftShader):** błąd w jednej klatce, w kroku i na ekranie ładowania: gra idzie dalej, Nowa gra się wczytuje. Błąd w każdej klatce: okno po 2,3 s i 0 prób po nim, pad dochodzi do przycisku i przeładowuje stronę.
- **Obraz po błędzie w 10 miejscach klatki:** różnica 0,17 do 0,34 przy szumie 0,19 bez błędu.
- **Strzałki w Chromium:** tytuł, pauza i telefon w 1280 × 720 i 740 × 360 dochodzą do komunikatu i wracają (6 z 6; komunikat wstawiony do strony ręcznie, bez nowej mapy na serwerze).
- **Mutacje** (`docs/mutacje/petla-klatki.json`): 58 z 58 padają, z progami z obu stron (`--auto-progi`).
- **`pnpm gates`:** 7 z 7 zielone na ostatnim commicie.
- **Wszystkie testy `packages/app` i `packages/ui`:** 2222 z 2222. Po tym przebiegu zmieniła się jeszcze droga strzałek do komunikatu; po niej poszły wszystkie testy `packages/ui`, test okien aplikacji i pełne bramki.
- **Zegar dźwięku w karcie w tle:** sam test, kod bez zmian.
- Złoty hash i schemat zapisu bez zmian. Zapadka `code-health` dla `main.tsx` spadła ze 144 na 133.

## Czas testów w CI (część G-2002)
`arm-clip.test.ts` z #2162 trwał w CI 492 s i nie miał zapisanego czasu, więc podział kładł go na końcu części z drugim najdłuższym plikiem i ta część przekraczała 20 minut. Teraz są trzy pliki (ciało, ubrania, przejścia między tempami) z tymi samymi 142 przypadkami i progami, a `file-times.json` ma zmierzone czasy nowych i wyraźnie wolniejszych plików.

## Nie sprawdzono
- Prawdziwego telefonu, prawdziwego pada (próba szła na podstawionym) i dźwięku.
- Karty rozliczenia w metrze w prawdziwym układzie strony (nad rozmową sprawdziła ją niezależna kontrola).
- Testów e2e; puści je CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
