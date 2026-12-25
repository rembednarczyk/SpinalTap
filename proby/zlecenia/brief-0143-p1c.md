# ADR-0143 P1c: mokra ulica z odbiciami (łączy się z ADR-0084)
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. ADR-y tylko do odczytu: docs/adr/0084-woda-na-ulicach.md oraz /home/user/SpinalTap/.claude/worktrees/rejestr-1374/docs/adr/0143-pelna-moc-kierunek-obrazu-miasta.md (P1c, bramka zgodności z wizją).
Start: po scaleniu P1, z najnowszego origin/main, wartość mokro w ?look=.

## Zmiana 24.12 (użytkownik zgodził się na nowe przebiegi obrazu i gotowe liczby z wizji)
Start po P1d-1 (farba). Buduj od razu drogę C z liczbami z S/karta-wizji.md (blok „zloz” w post.js) i sondą z 2b jako zapasem poza kadrem; dróg A i B nie porównuj, chyba że C nie spełni warunków. Odbicia wchodzą przed farbą. Cel oceny 8/10 obok S/wizja/shots, kadry prog, mega i zdobienia, z listą różnic. S = /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad.

## Cel
Bruk i jezdnia odbijają to, co naprawdę stoi po drugiej stronie: witryny, okna, szyldy, lampiony, latarnie. Wzór: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/shots/pelna-moc-prog-pion.png (pionowe smugi witryn Koi) i pelna-moc-mega.png (ulica).

## Stan dziś (main, sprawdzony w kodzie)
- npr/wet-reflection.ts i toon-environment.ts: jedna statyczna sonda 128 px na dzielnicę, bez korekcji położenia, 6 stopni jasności. Neon odbija się w przypadkowym miejscu; low nie ma sondy.
- npr/lamp-streaks.ts: smugi 8 najbliższych latarni, liczone we wspólnym shaderze gruntu. Dobry wzór dla okien i szyldów.
- Odbicia w przestrzeni ekranu (SSR) są znów dopuszczone (użytkownik, 22.12: „Możemy odkreślić decyzję jeśli ułatwi wdrożenie wizji”). SSR Babylona nie działa z materiałami toon; własny przebieg może czytać głębię i normalne z bufora kreski (npr/line-art.ts, contact-shade-pass.ts), który jest tylko na medium i high.

## Drogi do porównania
0. **Punkt odniesienia:** etapy 2a, 2b i 2c z ADR-0084 (kadr testowy z kałużą, sonda z korekcją paralaksy na pudełku ulicy, Fresnel). Zrób 2a jako pierwszy commit. Jeśli sama 2b wystarcza do wyglądu z wizji, droższych dróg nie buduj. P1c zastępuje 2a, 2b i 2c, więc nikt inny ich nie robi.
A. **Płaszczyzny fasad:** promień odbity trafia w ścianę po drugiej stronie; jej okna, witryny i szyldy liczone z danych albo z małej tekstury komórki. Bez dodatkowego przebiegu.
B. **Drugi przebieg w małej rozdzielczości:** lustrzana kamera, tylko grube bryły i świecące części, co najwyżej jedna czwarta rozdzielczości, zamrażany przy bezruchu.
C. **Własne odbicia w przestrzeni ekranu:** jak w wizji (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/src/variants/pelna-moc/post.js, blok „zloz”), połowa rozdzielczości, tylko piksele mokrego gruntu, mało kroków. Znane braki do rozwiązania: źródło poza kadrem albo zasłonięte przez postać (przejście płynne do sondy z 2b, bez dziury i skoku), brak na low. Sprawdź kolejność wobec kreski, mgły i poświaty.
Kolejność: 0, potem C (wizja działała tą drogą), A i B tylko gdy C nie wystarczy wyglądem albo kosztem. Liczby i zrzuty, wybór z uzasadnieniem. Na telefon (low) musi istnieć tania wersja, choćby smugi witryn i szyldów wzorem lampStreak.

## Wygląd
- Odbicie rozciągnięte w pionie i pocięte poziomymi pasmami, jak pociągnięcie płaskim pędzlem; w kałuży ostrzejsze, na samym mokrym bruku słabsze i szersze.
- Twarde koła światła latarni zostają czytelne na wierzchu odbicia (w wizji ginęły, to jej znana wada).
- Ilość wody i wysychanie bez zmian (wetness z ADR-0084); sucha ulica bez odbić.
- Sylwetki Seki, przeciwnika i policjanta czytelne na tle odbić z 5, 15 i 30 m.

## Warunki przyjęcia
- Odbicie znanego źródła leży do 5° od kierunku lustrzanego (próg z ADR-0084) w co najmniej 6 punktach ulicy, w tym dla witryny, szyldu i lampionu.
- Bez parametru 0 różnych pikseli. Budżety w tools/perf-budgets.json tylko odczytujesz; podaj wywołania, trójkąty, pamięć tekstur i czas klatki przed i po dla high, medium i low.
- Dwie sąsiednie klatki przy marszu i obrocie: odbicie nie skacze bardziej niż dzisiejsze.
- Mutacje, które muszą paść: źródło przesunięte o 2 m, odbicie w suchej ulicy, brak kół latarni, zła strona ulicy.
- Arkusz wizja / gra przed / gra po z kamer zdobienia, prog, mega, noc w deszczu, noc po deszczu, dzień w deszczu. Zapis: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm/mokro.

## Kolizje
P1 i P3a-3 (npr/toon-city.ts), P1b (światło i paleta), ADR-0142 (cieniowanie postaci). Nie zmieniaj ich plików poza wspólnym shaderem gruntu.

## Uzupełnienie 25.12 (oddanie)
Worktree: /home/user/SpinalTap/.claude/worktrees/mokro, gałąź feat/adr0143-p1c-mokro, z origin/main po scaleniu P1b i P1d-1; najpierw `pnpm install --offline --frozen-lockfile`. Wszystko za wartością `mokro` w ?look=. P1b zmienił kałuże i chmury (npr/dusk-look.ts, npr/toon-wet-ground.ts): kałuże nie mogą wrócić do szarobiałych plam, sprawdź to liczbą z opisu PR P1b.
Równolegle może iść P1d-2 (worktree swiatlo: światło neonów na bruku, ten sam shader gruntu): odbicia trzymaj w osobnym pliku, a w shaderze gruntu dodaj jedno wywołanie; w raporcie napisz, jakie linie wspólnych plików ruszasz.
Postacie: wygląd bez zmian (użytkownik, 24.12); odbicie postaci w kałuży wolno, malowanie po postaci nie.
Opis PR: S/pr-p1c.md (bez linii z tytułem, stopka jak w S/pr-g2011.md albo S/pr-0136-e4a.md). Mutacje: docs/mutacje/adr0143-p1c.json, progi w obie strony. ADR-0084: dopisz, że P1c zastępuje 2a, 2b i 2c.
