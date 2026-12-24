## Co

Testy e2e w pięciu grupach wyrównanych czasem zamiast czterech. Joby E2E dochodziły do limitu 25 min: #1771 E2E(1) ucięty po 25:18 (16/18 zielonych), E2E(3) 23:28; wcześniej #1782 E2E(1) ucięty; na main E2E(3) do 21,3 min. Mapa rośnie z każdą dzielnicą.

- `playwright.config.ts`: grupy przez `grep`/`grepInvert` po plikach i tytułach; grupa 5 zbiera wszystko niewymienione.
- `ci.yml`: `shard: [1..5]`.
- ADR-0046 (akapit „Piąta grupa”), `docs/decyzje.md`.
- Limit jobu 25 min, `retries` i testy bez zmian.

Szacunek z czasów 4 zielonych runów main i #1771: najdłuższa grupa ok. 800 s testów, ok. 14 min jobu na medianowym runnerze (dziś do 25 min).

## Sprawdzone

- `pnpm gates` zielone; `playwright --list` dla każdej grupy: 55 testów łącznie, bez duplikatów i braków.

## Nie sprawdzone

- Realny przebieg w CI (ten PR go da); po pierwszym runie main ewentualna korekta podziału.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
