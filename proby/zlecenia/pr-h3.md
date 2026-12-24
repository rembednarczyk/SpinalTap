Sześć poprawek po wspólnej funkcji obrażeń (H3), według decyzji użytkownika z 22.12: liczy się ostatni cios, wybuch to przestępstwo jak strzał, pancerz osłabia wybuch, trafiony przez obcego rozgląda się. Jeden PR, bo pierwsza część bez drugiej gubiłaby sprawcę przy zapisie w kroku wybuchu.

## 1. Ostatni cios (G-1964, G-1172, G-1969)
- **G-1964:** auto zapisuje sprawcę zawsze (bez niej za kierownicą id auta) i czyści styl. Śmiertelne koło w ślizgu przejmuje śmierć rzutu, w obie strony. Trafienie już martwego nie zmienia sprawcy, stylu ani przyczyny. Gang nie mści się za cudze auto (`territory-system` czyta to samo pole). `keepKiller`, styl `"keep"`, `StrikeRun.driver` i `runDriver` znikają.
- **G-1172:** wybuch zapisuje tego, kto podłożył ładunek, a bez niego samą ofiarę, i nie zostawia stylu.
- **G-1969:** reputację zmienia tylko śmierć z jej ręki, nie pusty sprawca.

Testy: `last-blow.test.ts` (nowy), `deal-damage-sites` (wiersze G-1964 i G-1172 odwrócone; w wierszach auta i wybuchu znika styl z wcześniejszego trafienia), `reputation.test.ts`. Testy, które zabijały wpisaniem zera zdrowia i liczyły koszt reputacji, podają teraz sprawcę, także `e2e/w3-cover.spec.ts`; oczekiwane liczby bez zmian. Mutacje: `docs/mutacje/h3-a-ostatni-cios.json`, 7/7.

## 2. Wybuch jak strzał (G-1966, G-1967)
- **G-1966:** kto z Seki nie walczył, to napaść, a zabity morderstwo, jeśli ktoś ją widział. Strażnik w walce: nic.
- **Zapis:** wybuch pada po systemach śmierci i przestępstw, więc zapis w jego kroku gubił sprawcę i zgłoszenie (wykrył to test G-891). `calmForSave` rozstrzyga je przed zapisem.
- **G-1967:** Seki dostaje obrażenia po pancerzu tułowia i `damageTaken`; inni pełne; upadek bez zmian.

Pomiar W-3 głośną drogą (3 ładunki, ziarna 1-4, 10 s po wybuchu):
- z dziedzińca, przed oczami ochrony: napaści 0 -> 3, zgłoszenia 0 -> 3, poszukiwania 0 -> poziom 1, cywile 0 -> -3;
- z wnętrza hali, bez świadka: napaści 0 -> 3, zgłoszenia 0 -> 0.
- ładunek 3 m od niej (39 pełnych): 39 na każdym poziomie -> 19 / 37 / 52, w kamizelce 16 / 32 / 45.

Testy: `w3-blast.test.ts` (nowy), wiersze wybuchu w `deal-damage-sites`. Mutacje: `docs/mutacje/h3-b-wybuch.json`, 6/6.

## 3. Cudze trafienie (G-1968)
Alarm trafienia ma trzy wartości: `"fight"` (jej trafienie), `"search"` (cudze auto, cudza kula i Short Circuit: 6 s rozglądania tam, gdzie stoi, bez położenia Seki) i `"none"`. `blow()` w `strike.ts` używa tej samej funkcji. Szukanie jest w `world/look-around.ts`, bez kopii w skanerze.

Skutki: potrącony cudzym autem wraca po szukaniu na posterunek, jej późniejszy cios jest znów napaścią, a gang z terytorium nie jest sprowokowany (uraza 5 -> 0).

Testy: `foreign-hit.test.ts` (nowy), `last-blow.test.ts` (prowokacja i uraza). Mutacje: `docs/mutacje/h3-c-cudze-trafienie.json`, 7/7.

Poza zakresem: hałas cudzego strzału (`alertNearbyGangers`, `combat-system.ts`) nadal alarmuje obcą frakcję w zasięgu.

## Weryfikacja
Niezależny weryfikator przyjął wszystkie sześć. Złoty hash bez zmian. Uwagi nieblokujące trafiły do rejestru: dwie napaści, gdy pracownik jest w zasięgu dwóch ładunków, i hałas cudzego strzału. E2E `w3-cover` sprawdza dopiero CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
