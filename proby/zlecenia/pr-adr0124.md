## Co
ADR-0124 i etap E1: odpowiedź w dialogu leci kwestia po kwestii (polecenie użytkownika 13.12). Wybór opcji bez zmian.

- kwestia = jedna linia ink; czas 0,4 s + znaki/tempo (pl 14, en 15 znaków/s), w granicach 1,5–9 s (`LINE_PACE` w `packages/app/src/controllers/line-pace.ts`, test progu); po nagraniach (E2) czas z długości nagrania;
- zegar w `app` (krok pętli sesji), `core` i `sim` bez zmian; kwestie stoją w pauzie;
- pomijanie: E, Enter, Spacja, klik lub dotyk napisów, przycisk „Dalej”; przytrzymanie od 0,5 s przewija do końca kroku; każde pominięcie odpala istniejący glitch interfejsu (180/240 ms; wyłączony przy „Mniej błysków”);
- opcje po wysyceniu kwestii; stanu kwestii nie zapisujemy;
- teksty en/pl, `changelog.d/`, helper `sayAll` w e2e.

Do decyzji użytkownika (praca wg rekomendacji): ustawienie tempa i tryb ręczny (E3), glitch obrazu 3D (nie), dzielenie długich linii (nie teraz), wcześniejsze kwestie przygaszone nad bieżącą.

## Dowód
13 z 20 nowych testów pada na źródłach z main; mutacje granic tempa i puszczenia klawisza łapane. `pnpm gates` 7/7, 78 testów dialogu zielonych. Smoke e2e lokalnie nie doszedł do rozmowy (start gry > 90 s pod obciążeniem), wynik z CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
