# Brief: PR docs, rejestr glitchy i decyzja 13.12

Rola: pomocnik orkiestratora (tylko dokumentacja). Gałąź `docs/rejestr-13-12` od origin/main, w swoim worktree. Raport do 1000 znaków. Budżet startu 20 tys.

## Do zrobienia
1. Nowe wpisy w `docs/glitches.md` przez `python3 -I tools/rejestry/rej.py g-new` (szablon i pola jak w sąsiednich wpisach, skala ważności: umiejętność glitch-triage). PRZED g-new sprawdź najwyższe G na origin/main i w otwartych PR-ach (`gh api "repos/rembednarczyk/SpinalTap/pulls?state=open"`, potem `git fetch origin <gałąź>` i grep `G-1[23][0-9][0-9]` w `docs/glitches.md` każdej gałęzi). Bierz numery powyżej najwyższego z nich i zostaw zapas 3 numerów (agent G-1268 dopisze swoje).
   a. sim/policja: `packages/sim/src/systems/crime-system.ts:420` przy heacie 0 stojąca załoga radiowozu blokuje zerowanie `watch.sent` (`left.every`), numeracja posiłków (G-179) rośnie dalej w czasie wezwania. Źródło: weryfikacja v1709b. S4.
   b. QA/policja: test Hebi w `packages/sim/test/police-crew*.test.ts` sprawdza tylko próbę posiłku (`watch.reinforce > 0`), nie wejście posiłku Hebi do gry (koło Grafy bez wejścia poza wzrokiem graczki). Źródło: v1709b. S4.
   c. QA/auta: `car:probe` nie ma rodziny z wąskim przejściem (szczelina, słupki, szczelina na stopniu), gałąź `alongFace` wzdłuż auta poza pomiarem rutynowym. Źródło: v1711. S4.
   d. sim/auta: przejście węższe od auta o 2 mm (1 mm na bok) między słupkami 0,05-0,1 m: auto przejeżdża (main 14, po G-1265 16 przypadków na ~772). Do decyzji, czy to tolerancja. Źródło: v1711. S4.
   e. docs/ADR: ADR-0120 D3 nie opisuje przypadku `up = Infinity` (twarz od nieba), który po G-1265 daje wyjście wzdłuż auta zamiast `null`; rodzina `roof` bez zmian. Źródło: v1711. S4.
2. `docs/decyzje.md`: wpis 13.12 (format jak sąsiednie): „Sesja główna orkiestratora czyta minimum: CI, logi jobów, diffy i szczegółowe raporty czytają agenci (lekki agent, odpowiedź do 5 linii). Do użytkownika króciutkie briefy (3-5 punktów).” Oraz wpis 12.12, jeśli go brak (grep „ściany tekstu”): „ograniczaj briefy do krótkiej czytelnej dla mnie formy zamiast ściany tekstu. Dopiero na żądanie kiedy trzeba coś wyjaśnić, będziemy dokładniej omawiać zagadnienie”.
3. `python3 -I tools/rejestry/rej.py index`, commit (Conventional Commits po polsku, stopka z `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopka.txt`), bez pusha. W raporcie: worktree, sha, nadane numery G.

Tylko nowe commity, bez amend/reset. Bez npx. Nie przełączaj gałęzi w cudzych worktree. Nie kończ z „czekam na wynik”.
