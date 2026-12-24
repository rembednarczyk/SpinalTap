# ADR-0143: nadbudowy 2077 (pierwszy krok P3b, przesunięty zaraz po P3a-2)

Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad)

## Decyzja użytkownika (22.12, dosłownie)
„Obecne nadbudowy nie do końca mi się podobają więc masz tam swobodę twórczą aby dopasować to klimatem - niektóre z nich kończyły się jako nieforemne nakładki brył - klimat z wizji znacznie bardziej mi odpowiada i ma wpasowane nadbudowy, również te "przytłaczające"”

## Przyczyna (sprawdzona w kodzie, main a9e7b052)
packages/engine/src/renderer/mapcity/vertical-plan.ts, `planTiers`:
- wielkość (`su`, `sv`), przesunięcie (`cu`, `cv`), rodzaj i kolor każdej warstwy są losowane osobno, więc warstwy się nie zgadzają ze sobą ani z kamienicą;
- warstwa bywa szersza od tej pod nią, a nic jej nie podpiera;
- prostokąt jest liczony w pudełku budynku, z zapasem 0,9 m od obrysu, nie z linii frontu, osi okien ani gzymsu;
- warstwa to cztery ściany i płyta: bez pomostu, balustrady, dachu, wsporników i sprzętu na bokach; barwy to nasycone kontenery.

## Wzór z wizji (kod i obrazy)
- /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/src/kit/dachy.js, `nadbudowa(...)`: stalowy ruszt ze słupami i łukami w osiach frontu, pomost ze wspornikami, balustrada kuta, piętra „skrzynia” (arkada, gzyms), „oranzeria” (świecące szkło), „taras” (pergola, zieleń), wieżyczka, maszt, zbiornik; każde następne piętro węższe i cofnięte.
- Obrazy: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/shots/pelna-moc-{prog,dachy,mega,zdobienia}.png oraz *-pion.png; w grze dziś: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/shots/dzis i /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm/_ark-pierzeja-polnocna.png.
Wymiary i pomysły tak, kod nie do skopiowania (ma za dużo trójkątów).

## Cel
Nadbudowa ma wyglądać jak dobudowana do tej kamienicy przez ludzi z 2077: stoi na widocznej konstrukcji, trzyma oś i linię frontu, ma rodzinę zgodną z elewacją, dach i życie. Dwa rodzaje:
- **wpasowane** (1–3 piętra): oranżeria, taras z pergolą, stalowa kamienica z arkadą, warsztat, gołębnik, szklarnia, kapsuły w rzędzie;
- **przytłaczające** (4–8 pięter): mają ciążyć nad ulicą celowo: wielka konstrukcja nośna, wysunięte piętra na wspornikach i zastrzałach, powtarzalny rytm, jeden mocny motyw i mało świateł. Masa ma być czytelna jako jeden pomysł, nigdy jako stos przypadkowych pudeł.

## Granice
- `rise` z sim (wysokość bryły i zderzeń) zostaje; bez zmian w core, sim, zapisie i złotym hashu. Rysunek mieści się w obrysie i wysokości, wyjątki: wysięg nad ulicą do 0,95 m powyżej 2,9 m nad chodnikiem, maszty i zbiorniki jak dziś.
- Odstęp 5 m od zabytków (G-050) i sylwetki zabytków bez zmian. Rynek bez nadbudów.
- Kable, kładki, billboardy, szyldy (`canyon-signs.ts`), talerz `dish-big` i sprzęt dachowy muszą nadal trafiać w ścianę albo dach. Powierzchnia, po której gracz może chodzić, bez nowych przeszkód; sprawdź, które dachy są dostępne.
- Nieregularne i małe obrysy mają dostać mniejszą, foremną nadbudowę albo sam osprzęt, nigdy przycięty kawałek.
- Prawdziwe firmy i marki: żadnych. Tekst dla gracza nie powstaje.
- Budżety w tools/perf-budgets.json i limity testów tylko odczytujesz.

## Zakres tego etapu
9 domów przy klinice (w67499280, w67499274, w67499276, w67499277 klinika, w67499278, w66330644 Koi, w66330638 Hotel Vanilla, w67498760, r1156579) za `?look=elewacje`. Reszta miasta z tego samego zestawu w następnych krokach P3b.

## Warunki przyjęcia
- Każda warstwa ma podparcie: 100% jej rzutu poza warstwą niżej trzyma wspornik, słup albo zastrzał (test na wszystkich nadbudowach zestawu).
- Oś warstwy zgodna z osią frontu albo z osiami okien; linia frontu równoległa do ściany ulicy; każde wyższe piętro równe albo węższe, chyba że to nazwany wspornik.
- Jedna rodzina, jedna paleta (dwa materiały i jeden akcent) na budynek; sąsiedzi się nie powtarzają.
- Sylwetka: z 20 i 50 m w czerni niezależny oceniający odróżnia co najmniej 6 z 9 domów i nie nazywa żadnego „stosem pudeł”.
- Nocą świeci najwyżej tyle okien co dziś; górne piętra i dachy w zasadzie „mrok 2”.
- Bez parametru 0 różnych pikseli.
- Zrzuty przed i po z kamer wizji, z dachu i z ulicy; ocena wobec wizji po cechach z ADR-0143, głębia i sylwetka co najmniej 7/10.

## Dopisek 22.12, 23:15: wzór układu wskazany przez użytkownika
„Ten układ ze screena powyżej jest świetny, ma dużą warstwowość i angażuje - to nasze dotychczasowe sprzed wizji były niedoskonałe”. Chodzi o obraz /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/nadbudowy/wzor-uzytkownika.png (dachy z kamery `prog`, ulica z kamery `mega`, kadr pionowy `prog`).
Warstwy, które składają się na ten układ, od gracza w głąb:
1. kable i lampiony nad ulicą;
2. gzyms z cienką linią neonu, szczyty, attyki, szyldy na ścianie;
3. ciemny dach z tarasem i świecącą oranżerią, cofnięty za szczyt;
4. wyższe stalowe piętro z arkadą i balustradą, jeszcze węższe;
5. maszty, zbiorniki i reklamy na stelażach;
6. dalekie wieżowce z drobnymi oknami i niebo.
Warunki: w kadrze ulicy (oczy gracza, 80°) i w kadrze dachów czytelnych jest co najmniej 5 z 6 warstw; ciemna masa dachu rozdziela światło ulicy od światła nadbudowy; każda warstwa ma inną wielkość okien i świateł; kable nie zasłaniają jednego mocnego motywu nadbudowy.
Projekt porównuje się z tym obrazem. Krytyk liczy warstwy na arkuszu dla stanu dzisiejszego, wzoru i projektu. Fan Tessenu z kadru `mega` nie jest wzorem (megabudowle zostają dzisiejsze).
