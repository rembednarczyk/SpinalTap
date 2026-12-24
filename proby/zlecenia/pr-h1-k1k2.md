# refactor(app): jedna tabela mówi, co każdy kontroler robi przy podmianie gry (H1, K1 i K2)

Gracz nic nie zauważy. To przygotowanie pod poprawki P1, P3 i P4 z planu H1.

## Co się zmienia
- **K1, `app/test/session-order.test.ts`:** zapisana kolejność nowej gry, wczytania i wyjścia do tytułu na prawdziwej sesji z atrapami portów. Każda linia mówi też, czy w tej chwili działa stara, czy nowa gra. Test powstał na niezmienionym kodzie i po K2 przechodzi bez edycji.
- **K2, `app/src/session-parts.ts`:** tabela `SESSION_PARTS` z wpisem dla każdego z 29 kontrolerów: `leave`, `reset`, `panel` albo `keeps` z powodem. Rodzaj wynika z metod klasy, więc brak wpisu, zły rodzaj i wpis po usuniętym kontrolerze się nie kompilują (9 przypadków `@ts-expect-error`).
- **Podmiana w fazach:** `leaveGame`, `renderSync.reset`, nowa symulacja, `takeGame(next)`, tryb kamery, toasty, `render(0)`. Narracja zostaje po klatce, jak dotąd.
- `wave1`, `wave2` i `gps` wychodzą z `HudSync.reset`, `wake.reset` to teraz `leave`, `difficulty` ma `reset`, znika drugie `inbox.clear()` razem z getterem `Wave1Hud.inbox`, którego nikt więcej nie wołał.

## Jedyna zmiana kolejności
Pamięć wysłanego stanu W-3 i hologramu fary (pola prywatne w `HudSync`) zeruje się po `wave1`, `wave2` i `gps`, a nie przed nimi. Żaden port ani store tego nie widzi.

## Odstępstwo od planu
Plan miał jeden rodzaj `part`. Tabela rozróżnia `leave` i `reset` (oraz `leave and reset`), bo `MetroController` ma prywatną metodę `leave` od kiosku: wybór po obecności metody w trakcie gry zawołałby ją przy każdej podmianie.

## Dowód
- K1 na starym kodzie: `clear` zamienione z `hud.reset` i `wake` po podmianie dają czerwony test (2/2).
- `docs/mutacje/h1-session-parts.json`: 8/8 mutacji pada; `--auto-progi`: 0 kandydatów (zmiana nie ma progów).
- `leave` nie buduje symulacji zza tytułu: test liczy utworzone gry (nowa gra 1, wczytanie 0, tytuł 0).

## Poza zakresem
Luki P1 do P4 zostają, w tym G-1987 (nowa gra nie zamyka paneli; komentarz w tabeli). Złote hashe, zapis, pola `Controllers`, `BabylonRenderer` i `CameraRig` bez zmian. Bez wpisu w `changelog.d`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
