## Co
Bramka „Unit test time” na main 8e40ed0d padła na 8 testach, z czego 7 nie miało odniesienia. Poprawka wyboru odniesienia i oprawa miasta w trzech plikach testów.

## Przyczyna
- `ci.yml` brał odniesienie tylko z zielonych przebiegów main wśród ostatnich 30. Scalenia samej dokumentacji są zielone, ale bez czasów, a scalenia kodu od 5.12 były czerwone, choć ich zdane shardy wysłały czasy.
- Odniesienie malało 5 → 2 → 1 → 0, a poniżej 3 przebiegów znika tempo shardu (skala 1,00). Shardy 8e40ed0d szły w tempie 1,26 i 1,31.
- Pętla: czerwona bramka trzyma main na czerwono, czerwony main odbiera bramce odniesienie.

## Zmiany
- `tools/test-time/src/reference.ts`, wspólny dla `ci.yml` i `test-time:refresh`: odniesieniem jest każdy zakończony przebieg main (push i nocny) z artefaktem `unit-times-*`, także czerwony, w oknie 100 przebiegów. Czasy wysyła tylko zdany shard.
- Test `reference.test.ts` na prawdziwych 100 przebiegach sprzed 8e40ed0d: stara reguła znajduje 0, nowa 5; z warunkiem „tylko zielone” test pada.
- Oprawa miasta w `beforeAll` (wzorzec z #1446): alchemia-market, alchemia-ramp-pass (app), traffic-bodies-beside (sim). Asercje bez zmian.
- ADR-0083 (przyczyna, liczby, wzorzec oprawy), poprawiona linia ADR-0046.

## Dowody
- Bramka odtworzona lokalnie na artefaktach CI: dla 8e40ed0d nowa reguła daje 1 przekroczenie zamiast 8 (alchemia-market 77%), dla ce488e09 zero.
- Pierwszy test pliku lokalnie (3 przeplatane pary): alchemia-market 6,0–6,5 → 4,3–4,5 s; alchemia-ramp-pass 3,5–4,7 → 2,2–2,6 s; traffic-bodies-beside 4,2–4,4 → 3,0–3,2 s.
- typecheck, lint, depcheck; `vitest run tools/test-time tools/code-health` 51/51; `test:related` 40 plików, 173 testy.

## Czego nie sprawdzono
- Nowy krok `ci.yml` uruchomi dopiero CI (skrypt sprawdzony na żywym API: 5 przebiegów w 16 s).
- Pełne `test:coverage` i build lokalnie.

## Ryzyka
- Odniesienie może zawierać czerwony przebieg z wolniejszym kodem; progi 50% i 75% bez zmian.
- alchemia-market blisko progu 75% na wolnym shardzie.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
