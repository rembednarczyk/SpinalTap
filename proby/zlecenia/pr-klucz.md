Punkt 2 usprawnień z 30.11: pomiar i skrócenie startu testów.

**Pomiar**
- Start pliku testów przy wolnej maszynie trwa 4–13 s.
- Import `sim` zajmuje ok. 8 s, z czego tablice Lublina tylko 0,5 s. Przepisanie tablic na JSON nic by nie dało.
- Około 100 s brała przebudowa całego miasta w `globalSetup` projektu shared (`warm-city`): 112 s przy obciążeniu.
- Klucz pamięci obejmował całe `packages/{core,sim,engine}/src`. Edycja dowolnego z 968 plików, nawet koloru w shaderze nieba, przebudowywała miasto przed następnym testem.

**Zmiana:** klucz bierze, jak dotąd, dane, plan i katalogi narzędzi importu. Z pakietów bierze już tylko domknięcie importów `city-make.ts`, liczone grafem z `tools/test-related`: 156 plików (cały core, 26 plików z sim, nic z engine). Wzorzec: klucz pamięci liczony z domknięcia zależności (content-addressed cache po grafie wejść, jak w Bazelu i Turborepo).

**Dowód**
- Po zmianie `atmosphere.ts` test `sky-cloud` trwa 3 s, po zmianie `street-props.ts` 1 s. Wcześniej oba przypadki kosztowały ok. 100 s przebudowy.
- Pamięć zostaje pod tym samym kluczem.
- Test `generator-sources.test.ts` pilnuje, że engine jest poza kluczem i że pliki generatora nie mają niedosłownych `import(…)`.
- CI bez zmian: jego pamięć i tak jest zawsze zimna.

Zmiana tylko w narzędziu testów, niskie ryzyko: scalenie po zielonym CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
