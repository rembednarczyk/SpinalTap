## Co
Animacje Mixamo, etap B, część 1 (decyzja użytkownika 16.12). Tylko renderer (`clips/`), bez zmian w sim i kontraktach.
- Klęk z pistoletem: „Pistol Kneeling Idle” i „Pistol Kneel To Stand” (kandydat 1).
- Karabin w gotowości: nogi z „rifle aiming idle”.
- Przeładowanie: obrót klatki i głowy do broni, przy strzelbie przez całą serię.
- Przewrót przy lądowaniu w biegu (od 2,5 m/s) klipem `dodgeRoll` z ADR-0126.
- ADR-0090 p. 16, kandydaci animacji 5–7, plik w `changelog.d/`.

## Sprawdzone
`pnpm dowod` dla klęku, broni i lądowania; typecheck, lint, depcheck, code-health, test:related, hashes:check, build. Złote hasze bez zmian.

## Niesprawdzone
Wygląd w grze (przeładowanie, przewrót po lądowaniu), e2e w CI.

## Zostaje na część 2
Pistolet w ruchu, drabina (wyjście górą, zeskok: potrzebny ADR), skrzynie i targ (czynność w `ActivityId`), osłona (stan w `Transform`, ADR-0089).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
