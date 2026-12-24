Naprawia czerwony main po #2035.

## Co się stało
`hair-under.test.ts` podmienia `fetch` i go nie oddaje. Testy z projektu `shared` idą jeden po drugim w tym samym procesie, więc w niekorzystnej kolejności padały `fpp-weapon-model.test.ts` i `seated-walk.test.ts`. W CI kolejność była inna, dlatego PR był zielony. Gra działa bez zmian, problem dotyczył tylko testów.

## Zmiana
Oddanie podmienionych funkcji jest w `packages/engine/test/free-engines.ts`, uruchamianym po każdym pliku wspólnego procesu. Pojedynczy test nie może już o tym zapomnieć.

Przy okazji test czaszki pod hełmem ma osobny przypadek na każdy model. Wcześniej wczytywał pięć naraz i pod obciążeniem trwał 17,7 s przy limicie 20 s, teraz najdłuższy przypadek trwa 1,1 s. Progi bez zmian.

## Sprawdzone
Para `hair-under`, `fpp-weapon-model` w jednym procesie i w tej kolejności: bez zmiany pada 9 z 18 testów, ze zmianą przechodzi 18 z 18. Wszystkie 23 pliki, które dały czerwony main: 290 z 290 przed podziałem testu czaszki, a sam plik `hair-under` jeszcze raz po nim.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
