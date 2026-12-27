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


## Dopisek 27.12: braki światła na bruku z P1d-2b (decyzja użytkownika: poprawić razem z mokrą ulicą)
Zakres P1c obejmuje je w całości, z tymi liczbami docelowymi. Oceny do poprawienia: bruk 6 i zgodność z wizją 6, cel co najmniej 8. Bruk i odbicia oceniaj razem, bo leżą na tym samym pikselu.
- 1. Bruk pod różowymi witrynami OBRĄCZKI I SYGNETY (najważniejsza, widać ją w zwykłym marszu deptakiem). Wielkie różowe szyby świecą, a bruk 1 m od nich nie ma różu: L 0,17, h269, nas. 0,37, czyli ten sam fiolet co 4 m dalej (L 0,14, h263, nas. 0,42). Z kamery za Seki jest tam szaro: L 0,19, h250, nas. 0,28. Widać to też w klatkach 240 i 280 paska biegu. Dla porównania turkusowe witryny KOI barwią bruk wyraźnie, więc ulica wygląda niespójnie. Propozycja: różowa witryna ma działać na bruk jak turkusowa. Pas 0-2,5 m: h320-335, nas. 0,40-0,45, L 0,17-0,21, z wygaszeniem do fioletu na 4 m.
- 2. Szara plama na prawo od OBRĄCZEK, pod żółtą witryną: L 0,27, nas. 0,08, z białawymi smugami. Druga taka przed SREBRNĄ KROPLĄ: L 0,19, h240, nas. 0,15, szarozielona przy żółtych szybach. Światło żółte i fioletowe znoszą się tam do szarości. We wzorze bruk nie jest nigdzie tak szary i jasny. Propozycja: nas. co najmniej 0,30, L do 0,18; przed KROPLĄ h30-40, przy OBRĄCZKACH h300-330.
- 3. NEON KOI, bruk przy drzwiach: szyld jest mocno różowy, a pod nim zostaje brudny, brązowawy róż. 1 m od drzwi L 0,23, h310, nas. 0,25; 2-4 m dalej L 0,12, h328, nas. 0,43; na 5 m już fiolet h274. Najbliżej szyldu barwa jest najsłabsza, a powinna być najmocniejsza. Propozycja: h325-335, nas. 0,42-0,48, L 0,17-0,20 od progu do 3 m.
- 4. RAMEN, bruk: ton oliwkowobrązowy zamiast bursztynu neonu, L 0,21, h38, nas. 0,41. Czyta się jak brudny kamień, a nie światło szyldu. Propozycja: nas. 0,50-0,55 w promieniu 2,5 m od szyldu, L bez zmian 0,20-0,22, dalej szybszy spadek do fioletu.
- 5. Dół kadru kliniki jest za jednolity i za jasny: mediana L 0,15 wobec 0,11 w szkicu, cienie w całym kadrze 34% (moja miara bez górnego paska) wobec 42% w szkicu. Szeroka zieleń h197 zajmuje cały pas przed kliniką, a w szkicu bruk jest tam fioletowy h262 z węższymi plamami. Propozycja: bruk między światłami L 0,09-0,11, zieleń KLINIKI najwyżej 3 m od ściany.
- 6. Bruk pod latarniami i środek deptaka z kamery gracza: L 0,19 wobec ok. 0,10-0,14 we wzorze, szeroka blada plama bez kształtu. Propozycja: 0,12-0,14, barwa h265-285 z nas. 0,40.
- 7. Low (telefon): mgła jest piaskowobrązowa. Klinika L 0,36, h42, nas. 0,37 przy wzorze ok. h340-15, nas. 0,25-0,29, L 0,20-0,26. Deptak h26, nas. 0,39 przy wzorze h347, nas. 0,25. Koniec ulicy wygląda jak pył, a nie barwna mgła. Propozycja: nas. do 0,28, odcień 340-10, L w klinice do 0,30.
- 8. Mgła na high ma dobrą średnią, ale brakuje jaśniejszych kłębów przy światłach: na końcu deptaka p90 L 0,37 (w środku 0,34) wobec 0,50-0,62 w szkicu. Dlatego daleka ulica jest równą zasłoną. Propozycja: p90 0,45-0,50 przy latarniach i kurtynach, mediana bez zmian (0,29). Wada mniejsza, nie blokuje.
- 9. Koniec deptaka z wysokości gracza (kamera za Seki) oraz okolice Bramy Krakowskiej mają mgłę piaskową, h26-29, nas. 0,37-0,40. Róż i fiolet kurtyn prawie do niej nie wchodzą. Propozycja: przesunąć odcień do 345-10 i nas. do 0,30. Wada mniejsza.
- 10. Skok na nowe miejsce: przez ok. 20 klatek widać ciemny płat mokrej jezdni o ostrych brzegach, w klatce 30 już go nie ma. Dotyczy tylko teleportu i wczytania, nie marszu. Propozycja: światło bruku w pierwszych 10 klatkach albo zaczernienie przejścia. Wada mała.
- 11. Inny etap (P1c, bez wpływu na ocenę): zygzaki odblasku szyldu przed RAMEN i przed drzewem na placu, z prostym, uciętym brzegiem na bruku. Były już przed zmianą, ale bez dawnych owali widać je bardziej; w P1c trzeba je usunąć w pierwszej kolejności.
- 12. Inny etap (P1c, bez wpływu): brak odbić witryn i szyldów na mokrej ulicy, stąd p90 bruku deptaka 0,115 wobec 0,31 w szkicu. To największa różnica w odbiorze całego kadru, nie wliczam jej do oceny.

## Dopisek 27.12 (po scaleniu #2124)
13. **Domy z drzwiami:** 11 z 1795 świateł witryn ma złą barwę, a 18 świeci w otworze drzwi (brak 11 w ADR-0143, P1c). Cel: 0 i 0, z testem na domu z drzwiami. Przy okazji G-2133 (teren po świetle bez `neon.touch`) i G-2134 (światło na pomostach mostów).
Koszt P1d-2b na maszynie bez karty: high +15-18 %, low +10-11 % klatki wobec `?look=full` sprzed niej. Mokra ulica nie może tego powiększyć o więcej niż 5 % na `low`; gdy telefon nie wyrobi, pierwsza idzie mgła na `low`.

## Dopisek 27.12, 14:55 (start pracy)
- Worktree `mokro` jest gotowy od 13feca6fa, po `pnpm install`. Stan „przed” to `?look=full` z tego commita, stan „po” to `?look=full,mokro`. Do wartości `full` mokro wchodzi dopiero po przyjęciu obrazu, w domknięciu; bez parametru gra ma być identyczna.
- Zanim zaczniesz pisać, uruchom istniejące S/ark-bruk.py i S/ark-swiatlo.py jako wzór arkusza: na koniec KAŻDEJ rundy oddaj S/pm/mokro/ark-uzytkownik-<runda>.png (wzór z wizji / gra przed / gra po, kadry prog, zdobienia i mega, godzina 22 w deszczu, 1600 px szerokości) oraz krótki film marszu deptakiem przed/po. Orkiestrator pokazuje arkusz użytkownikowi po pierwszej rundzie.
- Trzeci obraz w drodze (#2113) i tańsza kreska (#2117) już są w main; telefon jeszcze nie zmierzony, więc koszt podawaj w % klatki na low, medium i high.
- Równolegle działa kontrola objazdu, paczka G-2138 (file-retry, preview-stage, garment-wear) i nogi (clips/*): plików wspólnych z Tobą nie ma. Przeglądarka i ciężkie polecenia tylko przez seki-heavy.
- Gałąź nie ma jeszcze lekcji ze scalonego #2124: przeczytaj jego sekcję „Znane” w docs/adr/0143-pelna-moc-kierunek-obrazu-miasta.md (P1d-2, brak 11) przed zmianą neon-field i neon-look.
