## Co
Światła w mieście przestają się skokowo zapalać, gdy Seki podchodzi (ADR-0047, dopisek 4.12).
- Światła toon wygasają płynnie przy krawędzi wyboru zamiast skakać z 0 do 1.
- Miejsca świateł są wybierane według ważności w fokusie 8 m przed kamerą, a nie według samej odległości. Ważność to intensywność × (1 − d/(2·range + 15 m))², tak jak sortuje światła forward renderer Unity (built-in).
- Lampy scen są rejestrowane z daleka (12 lamp według ważności, do 60 m), a odbicia latarń na mokrej ulicy wygasają płynnie.
- Aureola i plama światła lamp scen są widoczne z daleka.

## Wzorzec
Wybór świateł według ważności z forward renderera Unity (built-in, „pixel lights” sortowane po intensywności i zaniku), z wygaszaniem przy krawędzi wyboru zamiast twardego odcięcia. Różnice opisuje dopisek ADR-0047.

## Liczby
- **Klatka referencyjna:** lampa oświetlająca ścianę i drzwi Neon Koi miała wagę 0,53, teraz ma 1. Test w `toon-light-slots` pada na 9d7b561c i przechodzi teraz.
- **Największy skok wagi na krok 0,1 m:**
  - targ: 1,0 → 0,039;
  - Ruska: 0,9 → 0,052;
  - plac Zamkowy: 0,9 → 0,034;
  - smugi: 1,0 → 0,096.
- **Wywołania rysowania i aktywne siatki** są bez zmian w 12 miejscach nocnych. Przybyło 920 trójkątów (aureole lamp scen).
- **Migawka NPR** różni się od zatwierdzonej (3b5e0275) na 40,7% pikseli o ponad 8 poziomów, w tym na 5,5% o ponad 50. Na nowej klatce przed Seki widać plamę magenty od szyldu Koi stojącego 1,4 m od niej. Do potwierdzenia w weryfikacji.

## Sprawdzone
- typecheck, lint i depcheck.
- `test:rerun engine`: 2124 testy.
- `test:related`.
- `npr-perf` reference z nową migawką.

Pełne e2e puszcza CI. Nie sprawdzono na telefonie ani na prawdziwym GPU.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
