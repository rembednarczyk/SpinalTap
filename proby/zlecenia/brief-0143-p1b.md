# ADR-0143 P1b: mrok (budowa)
S=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad
Zasady: S/brief-rules.md. ADR: docs/adr/0143-pelna-moc-kierunek-obrazu-miasta.md (punkt 2 decyzji, wiersz P1b, „Test przyjęcia P1”). Gałąź `feat/adr0143-p1b-mrok`, worktree /home/user/SpinalTap/.claude/worktrees/mrok od origin/main (P1, P3a-2 już są w main).

## Cel (użytkownik)
„Świetnie - wydaje mi się, że przydałoby się umrocznić styl”, a potem „Mrok 1 i 2 jak napisałeś”: ulica i partery jak **mrok 1**, piętra, dachy i niebo jak **mrok 2**.
Wzór: S/wizja/shots/mrok/ark-mrok.png. To obróbka zrzutu; w grze robi to światło, mgła, paleta dzielnicy i udział zapalonych okien. Wizja jest inspiracją klimatu, gra ma być od niej mroczniejsza.

## Zakres
1. Nowa część `mrok` w `CityLook` i `?look=` (także w `full`). Bez parametru 0 różnych pikseli.
2. Wyspy światła: ulica i partery czytelne przy lampach i witrynach, wyższe piętra i dachy prawie czarne. Między wyspami kolory chłodne i przygaszone, neon zachowuje pełną barwę.
3. Mniej zapalonych okien w mieszkaniach, część zasłonięta albo z migającą lampą (wolno i słabo, nigdy błysk całej ściany).
4. Łuna nad horyzontem dachów ok. 1,7 raza jaśniejsza niż dziś, zmierzona: bez niej nadbudowy od północnej strony ulicy wiszą na czarnym niebie (S/gen22/nadbudowy/projekt.md, ark-noc-po.png). Mediana wzoru w skali 0-255: ściana 31, niebo 39.
5. Pastelowe elewacje nocą ciemniejsze od nadbudów, wzrok idzie w dół. Kurtyny neonów i barwy wież w palecie dzielnicy.
6. Udział cieni: P1 go obniżył (nocą do -0,9 pkt, w dzień 8,2 → 3,4% z oczu gracza). Z mrokiem ma wrócić co najmniej do poziomu gry bez `?look=`.
7. Dzień pochmurny i przygaszony, ciężki cień w bramach, ale dalej dzień.
8. Kontur światła (rim) postaci.

## Warunki przyjęcia
1. Nocą w deszczu cień (jasność < 0,12) 55-65% obrazu, neon i lampy 8-12%, w czterech dzielnicach, z oczu gracza; odstępstwo kadru opisane z powodem. Dzień: cień nie niżej niż w grze bez parametru.
2. Czytelność ważniejsza od mroku: kontrast sylwetki Seki, przeciwnika i policjanta oraz drzwi z 5, 15 i 30 m w najciemniejszym miejscu nie niższy niż dziś, liczby w raporcie. Skaner i HUD bez zmian.
3. Hełm Bramy Krakowskiej zostaje czytelny z Szambelańskiej (spadek kontrastu najwyżej 20% w deszczu, 10% na sucho).
4. Wnętrza bez zmian. Miejsca kultu i pamięci: bez migających lamp i bez nowych neonów.
5. Zero nowych przebiegów, wywołań rysowania, modeli i tekstur. Telefon ogranicza procesor (ADR-0079, pomiar 24.12): podaj liczbę wywołań i czas procesora przed i po.
6. Migotanie w ruchu nie większe niż w P1 bez mroku.
7. Progi z obu stron i mutacje obu stron. Bez zmian w core, sim, zapisie, złotym hashu, budżetach. Migawki NPR bez parametru bez zmian.

## Kolizje
P3b (worktree `nadbudowy`, ten sam `?look=elewacje`: geometria dachów, `canyon-signs.ts`) i odchudzanie cienia (#2065: `npr/moon-shadow.ts`, `shadow-maps.ts`): nie ruszaj tych plików. Klipy postaci (`renderer/clips`) są u innych. Jeśli P3b wejdzie do main w trakcie, scal i powtórz kadry z nadbudowami.
P3a-3 (malunek i zużycie elewacji) jest osobnym etapem: sadzy, zacieków i odpadającego tynku tu nie robisz.

## Oddanie
Zrzuty i raport: S/pm/mrok (arkusz „przed | po” noc i dzień: `ark-noc.png`, `ark-dzien.png`, `ark-sylwetki.png`, tabela w `raport.md`); kamery i narzędzia z S/pm (`lib*.mjs`, `swiatlo.py`, `cis.py`, `licz.py`) i S/pm/p3a2. PR: S/pr-p1b.md bez nagłówka z tytułem. Na dysku jest ok. 6 GB: po zdjęciach usuń swój dist.
