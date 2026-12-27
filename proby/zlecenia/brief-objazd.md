# G-1802 i G-2135, trzecia, wąska próba: objazd tylko tam, gdzie nikt nie jeździ z przeciwka
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/radiowoz, gałąź fix/radiowoz-przeszkody (709609426, kopia: proby/radiowoz-objazd). Zacznij od scalenia origin/main: jest w nim albo zaraz będzie samo G-1805 (PR „radiowóz staje 2,5 m…”); w plikach wspólnych (`police-gap`, `police-stop-short`, `police-way-scene`, `docs/mutacje/g1805.json`) wygrywa main. Poprzednie zlecenie S/brief-radiowoz.md, pomiary i opis S/pr-radiowoz.md, wyniki kontroli S/v2-rad-*.txt, sondy S/v2-rad-sondy (kopiuj, nie pisz od nowa). Praca LEKKA: tylko symulacja, jeden proces vitest naraz, bez przeglądarki.

## Decyzja użytkownika (27.12)
„Tak, zrób tę węższą próbę objazdu wraku”: objazd tylko tam, gdzie nikt nie jeździ z przeciwka, i tylko gdy lewy pas jest wolny aż do powrotu na swój. Na ulicach dwukierunkowych radiowóz czeka za wrakiem jak dziś. To jedna runda i jedna poprawka po kontroli; gdy trzecia kontrola nie przyjmie, próba zostaje na gałęzi, a wpis czeka.

## Dwa błędy z kontroli do usunięcia
1. **Nos w nos na ulicy dwukierunkowej** (Prusa trasa 106, wrak S 122-140, patrol z przeciwka; Biernackiego trasa 70, S 400, 105,7 s postoju). Reguła ma wynikać z mapy, a nie z tego, czy ktoś akurat jedzie: objazd tylko wtedy, gdy na całym odcinku od wyjazdu do powrotu na pas żaden pas ruchu w przeciwną stronę nie leży w miejscu, którym radiowóz pojedzie. Źródło: trasy ruchu albo dane ulic (`oneway`, jezdnie rozdzielone); wybierz jedno i sprawdź je na wszystkich trasach: lista ulic, na których objazd wolno, w raporcie, przejrzana pod kątem Prusa, Biernackiego, Chmielnej i 3 Maja (nie wolno).
2. **Uderzenie w auto stojące na lewym pasie za wrakiem** (Grafa S 270, auto 14-30 m dalej, 4,5-8,4 kJ, 5 z 5). Przed wyjazdem lewy pas ma być wolny na całej drodze aż do pełnego powrotu na swój, z drogą powrotu przy `BACK_RATE` i `PASS_SPEED` policzoną, nie zgadniętą; liczą się auta stojące, dojeżdżające do kolejki i jadące za radiowozem na lewym pasie. Gdy już jedzie obok wraku i ktoś stanie mu na drodze powrotu, zwalnia i staje przed nim na 2,5 m, bez uderzenia.

**G-2135:** ta sama reguła dla zaparkowanego radiowozu (G-1799), bo ma te same dwa błędy na main. Skutek: na ulicy dwukierunkowej radiowóz nie objeżdża zaparkowanego radiowozu. Zmierz, co to robi z wezwaniami na takich ulicach: czas dojazdu i ile wezwań kończy się postojem ponad 60 s, przed i po, 8 ziaren. Gdy wezwania wyraźnie na tym tracą, zostaw G-1799 bez zmian i napisz to z liczbami; decyzja należy wtedy do użytkownika.

## Warunki
- Na Grafa wynik nie gorszy niż w poprzedniej rundzie (wrak S 290: 6 z 8, sedan 8 z 8, bez przeszkody 16 z 16 przy 34,8 s), środek auta zawsze na jezdni przy objeździe, zderzeń w objeździe 0.
- Na ulicach dwukierunkowych zachowanie przy wraku takie jak na main, krok po kroku.
- Zostają zasady z rundy 2: ostry zakręt do 30 m za przeszkodą, kolejka, auto w poprzek, auto Seki w pościgu.
- `determinism` i `traffic-golden` bez zmian; `police-unit-golden` tylko z przyczyną, osobny commit.

## Dowód
Testy z obu stron dla obu błędów na prawdziwych ulicach (Grafa, Prusa, Biernackiego), z autem z przeciwka i bez niego: sam brak auta nie wystarcza, żeby pojechać. Tabela przed i po na Grafa, Prusa i Biernackiego z ruchem. Mutacje docs/mutacje/radiowoz-przeszkody.json bez tych, które są w g1805.json, `--ci` (S/mutacje-ci.md). Wszystkie `packages/sim/test/{police,traffic,determinism}*` przez seki-heavy. Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Opis PR S/pr-objazd.md od nowa, pierwszy wiersz „Naprawia: …” tylko z tym, co naprawdę domknięte; changelog.d (sam objazd, odstęp ma już swój plik).

## Kolizje
Nogi i tułów nie dotykają policji. Rejestru nie edytujesz; znaleziska poboczne w raporcie.

## Dopisek 27.12, 10:20
Zderzenia w scenach licz przez `hitsOf(sim)` z `crash-pace-scene.ts` (dodane w PR #2125). Nie dopisuj kolejnego pliku z napisem "VehicleHit": powyżej 20 plików `tools/test-related/test/select.test.ts` pada w CI. Puść ten test przed oddaniem, bramki go nie obejmują.

## Dopisek 27.12, 10:45
PR #2125 (G-1805) jest scalony: main 055dcf8e6. Zacznij od scalenia tego main do gałęzi. W częściach dotyczących G-1805 (odstęp, `gapAhead`, `police-stop-short.test.ts`, `docs/mutacje/g1805.json`, changelog odstępu) zostaje wersja z main.
