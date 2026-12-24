## Co
ADR-0125 etap 2: broń biała (decyzja użytkownika 16.12). Pałka i ostrze biorą postawę, gardę i ciosy z klipów Mixamo.
- Pałka: Pro Melee Axe (standing idle, block idle, cios w poprzek, od dołu, z góry na koniec combo).
- Ostrze: postawa i garda jak pałka, cięcia z paczki miecza (slash, slash (3), slash (5) na koniec), lewa ręka z postawy.
- Importer: `"grip": true` czyta knykcie prawej dłoni, renderer kładzie rękojeść wzdłuż nich. Okna 1,2 s wokół trafienia.
- ADR-0125: p. 7 i 8, tabela; dawne etapy 2 i 3 są teraz 3 i 4. Plik w `changelog.d/`.
- NPC gangów z pałką albo ostrzem dostają te same ciosy.

## Sprawdzone
`pnpm gates` 7/7; mutacje `docs/mutacje/feat-walka-wrecz-2.json` 9/9. Sim bez zmian, złoty hash i schemat zapisu bez zmian.

## Niesprawdzone
Wygląd w TPP (garda, chwyt, cios z góry, obrót ostrza wokół rękojeści), e2e w CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
