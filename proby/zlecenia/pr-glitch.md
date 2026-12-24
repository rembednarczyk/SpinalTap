## Co
Decyzja użytkownika 5.12: efekt awarii HUD z PodRcr (`src/ui/hud/hudEvents.css`, `MalfunctionView.ts`: rwanie skokami `steps(1)`, rozszczepienie barw czerwony i turkus, pasy zakłóceń) w małej skali jako odpowiedź interfejsu.
- Kliknięcie albo stuknięcie kontrolki (przycisk, pozycja menu, zakładka, wybór w rozmowie, link): błysk 180 ms na elemencie.
- Otwarcie okna (ekrany menu, ustawienia, okna dialogowe, sklep, ekwipunek, karta zlecenia, rozmowa): błysk 240 ms i pas zakłóceń na oknie.
- Przesunięcia do 4 px, rozszczepienie 1–3 px. Kontrolka wyłączona nie błyska.
- Opcja „Zakłócenia interfejsu” w dostępności (`uiGlitch`, domyślnie włączona; nowe pole, więc `SETTINGS_REV` bez zmian); „Ogranicz błyski i glitch” wyłącza efekt całkiem, a systemowe `prefers-reduced-motion` zostawia samo rozszczepienie barw, jak w PodRcr.

## Jak
`packages/ui/src/glitch/ui-glitch.ts`: jeden słuchacz kliknięć na dokumencie w fazie przechwytywania (event delegation) i `MutationObserver` dla okien, więc żaden panel nie musi o efekcie wiedzieć. Animacja przez Web Animations API z `composite: "add"`: dodaje się do własnych `translate`, `transform` i `filter` elementu (wyśrodkowane okna, animacje wejścia) i nie zostawia klasy. Pas to chwilowy element `fixed` nad oknem, usuwany po animacji. Bez kosztu dla sceny 3D.
Wzorzec: informacja zwrotna interfejsu w duchu „juice” (Jonasson i Purho, „Juice it or lose it”, 2012); różnica wobec PodRcr: zamiast klasy na całym HUD na kilka sekund krótka animacja na jednym elemencie.

## Testy
- `packages/ui/test/ui-glitch.test.tsx` (6): klik daje błysk `HIT_MS` z `composite: "add"`, otwarcie pauzy błysk `OPEN_MS`, wyłączenie i „Ogranicz błyski” bez efektu, kontrolka wyłączona bez efektu, ograniczenie ruchu tylko rozszczepienie, ruch do 4 px i powrót do zera. Bez montażu efektu padają 3 z 6.
- Lokalnie: typecheck, lint, depcheck, build, testy ui (55 plików, 431) i ustawień app.
- Zrzut w Chromium (SwiftShader, animacja zatrzymana na 25%): klik „Settings” na ekranie tytułowym błyska przyciskiem i oknem ustawień (rozszczepienie widać na krawędziach okna). Zrzut pokazał, że ustawienia to widok wewnątrz ekranu, nie nowe okno, stąd drugi commit.

## Nie sprawdzone
Telefon i pad na prawdziwym urządzeniu; płynność na słabym telefonie (efekt to `filter` na oknie przez 240 ms).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
