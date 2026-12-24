# fix(sim): ostatni cios liczy się sprawcy śmierci (G-1964, G-1172, G-1969)

Decyzja użytkownika 22.12: „Ostatni cios”. Cudze auto kasuje udział Seki.

- **G-1964:** auto zapisuje sprawcę zawsze (bez niej za kierownicą id auta) i czyści styl. Śmiertelne koło w ślizgu przejmuje śmierć rzutu, w obie strony. Trafienie już martwego nie zmienia sprawcy, stylu ani przyczyny. Gang nie mści się za cudze auto (`territory-system` czyta to samo pole). `keepKiller`, styl `"keep"`, `StrikeRun.driver` i `runDriver` znikają.
- **G-1172:** wybuch zapisuje tego, kto podłożył ładunek, a bez niego samą ofiarę, i nie zostawia stylu.
- **G-1969:** reputację zmienia tylko śmierć z jej ręki, nie pusty sprawca.

Testy: `last-blow.test.ts` (nowy), `deal-damage-sites` (wiersze G-1964 i G-1172 odwrócone; w wierszach auta i wybuchu znika styl z wcześniejszego trafienia), `reputation.test.ts`. Testy, które zabijały wpisaniem zera zdrowia i liczyły koszt reputacji, podają teraz sprawcę, także `e2e/w3-cover.spec.ts`; oczekiwane liczby bez zmian. Mutacje: `docs/mutacje/h3-a-ostatni-cios.json`, 7/7.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
