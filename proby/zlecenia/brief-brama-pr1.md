# G-2084, Brama Krakowska PR 1: prawdziwe wysokości, oś przejazdu i elewacje
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Naprawia: G-2084.
Czytaj najpierw (git show origin/rejestr-1374:<ścieżka>): docs/plany/brama-krakowska-odczyt.md (wymiary, układ u/v/d/h), docs/plany/brama-krakowska-dziedziniec.md (etapy, lista miejsc do zmiany po przesunięciu osi), docs/plany/brama-krakowska.md część „Poprawka ze zdjęć”, docs/topografia.md T-445 oraz T-007, T-013, T-032, T-033, T-034, docs/lokacje/brama-krakowska.md. Rysunki z miar: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brama/zdjecia/elewacja-zachod.png, elewacja-bramowa.png. Zdjęć użytkownika nie dostajesz i nie szukaj ich.
Gałąź fix/g2084-brama-bryla, worktree /home/user/SpinalTap/.claude/worktrees/brama od origin/main.

## Zakres
1. Wysokości i szerokości z tabeli „Najważniejsze”: przedbramie, wieżyczki, okap wieży, ośmiobok, hełm, szczyt.
2. Oś przejazdu przez środki obu prawdziwych łuków, od (458,6; −98,2) do (487,4; −84,4), łuki 4,15 × 3,9 m i 4,2 × 4,65 m. Jeden przejazd zostaje jednym do PR 2.
3. Elewacje według różnic 1–9: trzy okrągłe wieżyczki, skośne przypory, obraz w ramie z daszkiem (Matka Boska, bez zmian treści), strzelnice w ramkach, stopień z daszkami i dwa ganki zegara, hełm grafitowy, kratka tylko na wieży od zachodu, szachownica i okna od Bramowej, szyld muzeum na Jezuickiej 3.
4. Kontener i skrytka Tetsu za południową przyporę, od strony deptaka (decyzja użytkownika 24.12); reflektor sprzed łuku obok osi. Skrytka dostępna, w zapisie ta sama; scena i dialogi Tetsu działają.
5. Wszystko z listy zależnej od osi: skaner Hebi, latarnie przejazdu, posterunek i jego punkt „mouth”, trasy tłumu, GATE_WALK, robopsy, props-site.ts, testy i glitch-scan z planu.
Poza zakresem: dziedziniec (PR 2), ganki drewniane, brona, pająk, rysa, snopy, usunięcie neonów T-034.

## Warunki przyjęcia
- Wysokości ±0,5 m, elementy elewacji ±0,2 m od odczytu, test czyta je z siatki, nie z przepisu. Przejazd na osi łuków ±0,2 m, prześwit całej szerokości dla gracza, AI, robopsa i auta, jeśli dziś przejeżdża.
- Stary zapis z graczem, ciałem i autem w dawnym przejeździe wczytuje się w wolnym miejscu. SAVE_SCHEMA_VERSION bez zmian; identyfikatory brył kafla bez zmian.
- Złoty hash: jeśli się rusza, podaj stary, nowy i pierwsze zdarzenie, które go rusza; sam go nie aktualizuj.
- Najwyżej +1,5 tys. trójkątów, 0 nowych wywołań rysowania; wersja daleka i sylwetka z daleka mają tę samą wysokość co bliska.
- Skan: nowa kontrola landmark-height (szczyt zabytku wobec NMPT, próg 15%) z bazą; wypisz inne zabytki, które ją przekraczają, nie naprawiaj ich.
- Kadry przed i po, noc w deszczu i dzień: z Królewskiej, z placu, od Bramowej z bliska i z 60 m, z Krakowskiego 150 m, z Szambelańskiej (467,5; −30). Do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm/brama1/. Migawka e2e/npr-perf.spec.ts tylko, jeśli brama jest w jej kadrze; obejrzana.
- Karta docs/lokacje/brama-krakowska.md i pnpm mapa:index. Rejestru i topografii nie edytujesz.
- Mutacje docs/mutacje/g2084-brama.json w obie strony, raz pnpm gates. changelog.d po polsku. PR: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-brama1.md bez nagłówka z tytułem, pierwsza linia „Naprawia: G-2084”.
Potem: ocena obrazu (niezależna, próg 7), kontrola kodu i kurator topografii.

## Kolizje
Nadbudowy P3b i mrok P1b ruszają mapcity i światło zabytków (P1b: zabytki trzymają światło nocą): zacznij od main po ich scaleniu albo scal main przed kadrami. Dane mapy po zmianie osi generuj narzędziem, nigdy ręcznie.
