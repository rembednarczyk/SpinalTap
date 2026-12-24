# fix(sim): wybuch ładunku jak strzał: przestępstwo, pancerz, trudność (G-1966, G-1967)

Na gałęzi `fix/h3-a-ostatni-cios` (scalić po niej). Decyzje użytkownika 22.12.

- **G-1966:** kto z Seki nie walczył, to napaść, a zabity morderstwo, jeśli ktoś ją widział. Strażnik w walce: nic.
- **Zapis:** wybuch pada po systemach śmierci i przestępstw, więc zapis w jego kroku gubił sprawcę i zgłoszenie (wykrył to test G-891). `calmForSave` rozstrzyga je przed zapisem.
- **G-1967:** Seki dostaje obrażenia po pancerzu tułowia i `damageTaken`; inni pełne; upadek bez zmian.

Pomiar W-3 głośną drogą (3 ładunki, ziarna 1-4, 10 s po wybuchu):
- z dziedzińca, przed oczami ochrony: napaści 0 -> 3, zgłoszenia 0 -> 3, poszukiwania 0 -> poziom 1, cywile 0 -> -3;
- z wnętrza hali, bez świadka: napaści 0 -> 3, zgłoszenia 0 -> 0.
- ładunek 3 m od niej (39 pełnych): 39 na każdym poziomie -> 19 / 37 / 52, w kamizelce 16 / 32 / 45.

Testy: `w3-blast.test.ts` (nowy), wiersze wybuchu w `deal-damage-sites`. Mutacje: `docs/mutacje/h3-b-wybuch.json`, 6/6.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
