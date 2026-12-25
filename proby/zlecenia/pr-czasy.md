Dziś dwa z trzech pełnych przebiegów `main` (e3378df2, b147dcbe) i PR #2085 miały po jednej części testów jednostkowych przerwanej na limicie 20 minut. Za każdym razem na maszynie AMD EPYC 7763, najwolniejszej z puli GitHuba. W #2085 wszystkie 373 pliki już przeszły, przerwanie przyszło sekundę później.

- `ci.yml`: sześć części zamiast pięciu. Limit 20 minut zostaje, żaden test nie jest pomijany.
- `file-times.json`: mediana z pięciu ostatnich przebiegów `main`. Poprzednia była z 22.12 i nie znała m.in. `arm-room.test.ts` (200 s). Według wydruku narzędzia najcięższa część (suma czasów plików) maleje w przebiegach w pięciu częściach z 48-50 do 40-47 min, jeszcze przed dodaniem szóstej.

Sprawdzone: testy `tools/test-time` i `tools/ci-scope` (88) zielone. Czas części na wolnej maszynie pokaże dopiero CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
