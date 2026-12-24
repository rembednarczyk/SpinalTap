## Co było źle
- Hełm rósł z wysokością głowy nad ziemią, choć czaszki modeli są prawie równe. Na Kaito i `ganger.vrm` był za duży i odstawał z tyłu o ok. 5 cm (G-2029).
- Strażnik z czapką z wariantu wyglądu nosił ją pod hełmem i daszek wystawał (G-2027).
- Przez chustę Kiku i Setsuko wychodziły włosy i czoło (G-2028).
- Skaner nie podświetlał włosów przyciętych do hełmu (G-2030).
- Hełm założony przy bliskiej kamerze zostawał pełny na zanikającej postaci (G-2031).
- Broń, która przy śmierci wypadła z ręki w trakcie zanikania, leżała dalej w kropkach (G-2031).

## Zmiana
- Rozmiar nakrycia to najmniejsza skorupa, w której mieści się czaszka modelu z zapasem 3 mm, a tył hełmu dosuwa się do głowy albo do włosów na karku. Pomiar jest jeden na plik modelu (`hat-shell.ts`).
- Czapka i chusta są osobną siatką, a garderoba zdejmuje je na czas hełmu.
- Chusta ma rozmiar z głowy i tnie włosy tak jak hełm. Samo cięcie nie wystarczało, bo wychodziło też czoło.
- Skaner dostaje siatki takie, jakie są rysowane, a nowe siatki na postaci biorą jej bieżące zanikanie: hełm, wizjer, kamizelka, kurtka, implanty, broń i model. Broń, która wypada z ręki, wraca do pełnego obrazu.
- Cięcie włosów liczy się raz na plik modelu. Kolejne założenie zajmuje ok. 1 ms, wcześniej 4 do 29 ms.

Szpara z tyłu na wysokości brzegu, od włosów albo skóry: Kaito 49 mm przed, 0 po; `ganger.vrm` 55 i 13; `kurosawa.vrm` 32 i 8. Seki ma ten sam rozmiar hełmu, tył jest bliżej o 3 mm.

## Sprawdzone
- `hats-in-view.test.ts` (nowy) i `hair-under.test.ts`; `pnpm dowod`: pada bez zmiany, przechodzi z nią.
- `docs/mutacje/naglowie.json`: 33 mutacje, wszystkie padają (32 przed scaleniem main, ostatnia, o upuszczonej broni, po nim). Progi mają mutacje w obie strony.
- `pnpm gates` na e7fa80a1, po scaleniu main z #2039: zielone. Pełne testy pakietów i całe e2e puszcza CI.
- `e2e/w3-cover.spec.ts` zielony (przed scaleniem main z #2039). Jego migawka pokazuje strażnika z czapką pod hełmem, więc jest odświeżona. Podłoga jest na niej minimalnie jaśniejsza niż na starej, tak samo jak na `main`.
- Arkusz przed i po z 8 stron, w staniu: Kaito, Seki, strażnik z czapką, Kiku, Setsuko, `ganger.vrm`. W biegu obejrzane tylko po zmianie. Zdjęcia po zmianie powtórzone po scaleniu main, bez różnic.

## Zostaje
Czapka z wariantu nadal bierze rozmiar ze wzrostu i na wysokich mężczyznach (Sabu) siedzi za wysoko. Tak było przed zmianą.

Skaner nie podświetla samego hełmu ani czapki i chusty z wariantu, tylko postać. Na `main` jest tak samo, do osobnego wpisu w rejestrze.

Skaner i zanikanie sprawdzone testami na silniku bez obrazu, nie w działającej grze.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
