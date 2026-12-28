# G-2163 i G-2168: drzewa, słupy i zaparkowane auta stojące w pasie ruchu
Zasady: S/brief-rules.md, umiejętność glitch-triage, docs/topografia.md (nagłówek kuratora), docs/zasady-lokacji.md, docs/agenci-kroki/bramki.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/pas, gałąź fix/pas-ruchu z origin/main. Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2163` (tylko odczyt). Praca LEKKA: jeden vitest naraz, bez przeglądarki poza najwyżej dwoma zdjęciami na koniec.

## Najpierw lista, potem reguła
1. **Pomiar całej mapy:** dla każdej trasy i łącznika ruchu (pas po pasie, co 1 m) najmniejszy odstęp osi pasa od pnia, słupa, mebla, ściany i zaparkowanego auta. Wóz ma pół szerokości 1,12 m. Lista miejsc z odstępem poniżej 1,12 m (uderzenie) i 1,12-1,35 m (ciasno), z trasą, S, obiektem i pochodzeniem obiektu (OSM, generator, ręcznie). Znane: Niecała trasa 29 S ok. 111 i drzewo (63,5; 313,5); Dolna Panny Marii S 70-76; Bajkowskiego S 0-3; Szkolna S 138; łącznik 101 na 96, hatchback (2381, 422).
2. **Która strona ustępuje.** Rozstrzygaj źródłem, nie na oko: drzewo z OSM albo ortofoto stoi tam, gdzie w Lublinie, więc przesuwa się wtedy oś pasa w granicach prawdziwej jezdni; obiekt dostawiony przez generator albo ręcznie ustępuje pasowi. Gdy jezdnia w danych jest za wąska wobec OSM, popraw szerokość. Zabytków i obrysów nie ruszasz.
3. **Reguła zamiast łat:** jeśli generator drzew, parkowania albo tras może tego pilnować sam, popraw go tam, a wyjątki ręczne zostaw tylko tam, gdzie reguły nie da się zapisać. Kolejność i liczba obiektów na innych kafelkach zostaje: id obiektów mapy są w zapisach gry (testy tile-ids, chunk-prop-ids).
4. **Strażnik:** test albo rodzaj w glitch-scan, który pada, gdy na osi dowolnego pasa zostaje mniej niż 1,12 m; miejsca świadomie zostawione z uzasadnieniem i liczbą, bez milczącego pomijania. Czas w połowie limitu, w razie potrzeby podział na dzielnice.

## Warunki
Złoty hash może się zmienić wyłącznie przez inne położenie obiektów i tras: wykaż, od czego, i podmień ręcznie z powodem w commicie. Złote radiowozów i ruchu tak samo. Skany glitchy bez nowych wpisów w bazie. Jedna komórka mapy, jeden cel na commit. Karty mapy: `pnpm mapa:index`.
Sprawdź w symulacji radiowozem na wezwaniu ziarna 731-738 na Niecałej (dziś 7 z 8 uderza, 12,6-20,4 kJ) i po trzy ziarna na pozostałych miejscach: przed i po.

## Dowód
Test pada bez poprawki. Mutacje docs/mutacje/pas-ruchu.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-pas.md: pierwszy wiersz „Naprawia: …” tylko domknięte, tabela miejsc przed i po, zakończenie jak w S/pr-pauza.md; plik w changelog.d. Wpis do docs/topografia.md, gdy oś, szerokość albo obiekt odchodzi od źródła lub do niego wraca.

## Kolizje
`malunek` i `koi` zmieniają elewacje i szyld Neon Koi w `content/interiors.ts`; PR #2163 zmienia `traffic-push.ts` i `beside-car.ts`. Kodu kierowcy radiowozu nie ruszaj (świeżo po #2158). Rejestru nie edytujesz; znaleziska poboczne w raporcie.
