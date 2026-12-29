Dwie przyczyny przerwanego przebiegu testów w #2173.

- **Plecak (#2174):** nazwa modelu była wycinana z adresu wzorcem, którego czas rośnie z kwadratem długości. W grze adres ma kilkadziesiąt znaków, więc gracz nic nie zauważy. Testy wpisują w adres cały model i pierwsza postać z plecakiem czekała 5 s. `model-figure-grip` przekroczył przez to swój limit na wolnej maszynie. Teraz nazwa jest wycinana po znakach `/`, `?` i `#`; wybór kroju zostaje ten sam.
- **Osiem części testów zamiast siedmiu:** na najwolniejszych maszynach GitHuba części trwały 18,4-19,1 z 20 minut.

**Dowód:** nowy przypadek w `backpack.test.ts` pada na starym kodzie (3,2 s przy progu 1 s), na nowym trwa 11 ms. Przypadek z `model-figure-grip` zszedł lokalnie z ok. 5,4 do 2,2 s.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
