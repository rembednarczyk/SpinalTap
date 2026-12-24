Mrok dla kierunku „pełna moc”: ulica i partery jak na szkicu „mrok 1”, piętra, dachy i niebo jak na „mrok 2”. Całość jest za `?look=mrok` i w `?look=full`. Bez parametru gra się nie zmienia.

## Co widać
- **Noc:** światło tworzy wyspy. Ulica zachowuje 0,68 światła nieba, piętra i dachy ok. 0,3. Pule lamp są ciaśniejsze i jaśniejsze, a witryny świecą na ścianę wokół siebie. Pastelowe elewacje schodzą do średniego tonu, neony zostają w pełnym kolorze.
- Pali się 0,6 dzisiejszych okien. Co trzecie z nich jest zasłonięte, a 6% ma słabą lampę, która gaśnie powoli i płytko, nigdy cała ściana.
- Poświata nad dachami jest 1,6–1,7 razy jaśniejsza niż dziś.
- **Dzień:** pochmurny i przygaszony, z ciemnymi szybami i bramami, nadal czytelny jako dzień.
- **Czytelność:** postacie mają jasny kontur, a zabytki i drzwi trzymają dzisiejsze światło. Wnętrza i podziemia zostają bez zmian. Przy miejscach pamięci i kultu żadna lampa nie miga.

## Jak to działa
- `npr/dusk-look.ts`: wszystkie stałe i GLSL. `npr/toon-dusk.ts`: jeden uniform `duskNow` na materiał i zegar lamp. Kod wchodzi do shadera tylko z definicją `DUSK`.
- `renderer/dusk-roof.ts` i `dusk-calm.ts`: czy oko jest pod dachem albo pod ziemią i czy stoi przy miejscu pamięci.
- `landmarks/monument-light.ts` i `mapcity/door-light.ts` oznaczają wierzchołki zabytków i drzwi w istniejących atrybutach, tylko pod mrokiem.
- Malowane powierzchnie z `toon-shader.ts` przeszły do `toon-surface.ts`, bo plik był przy limicie 500 linii.

## Pomiary (dziś → po)
| Miara | Wynik |
| --- | --- |
| cień nocą w deszczu (cel 55–65%) | deptak 49 → 62%, Rynek 34 → 59%, Kowalska 51 → 58%, hala 51 → 63%, Grafa 54 → 57%; pięć innych kadrów poza zakresem |
| światło nocą (cel 8–12%) | w zakresie 1 z 10 kadrów |
| cień w dzień | w 10 z 10 kadrów nie mniejszy niż dziś |
| kontrast sylwetek z 5, 15 i 30 m | 15 z 15 pomiarów nie niższy niż dziś |
| kontrast drzwi | 10 z 12 nie niższy; w najciemniejszym miejscu wszystkie |
| zmienione piksele między klatkami w ruchu, P1 → P1 z mrokiem | deptak 9,3 → 7,3%, Grodzka 11,7 → 9,9% |
| wywołania rysowania | 570, 247 i 417, bez zmian |
| programy shaderów bez parametru | 0 różnych z 1600 układów |

## Czego nie spełnia
- **Światło 8–12%** ma tylko jeden kadr. Pozostałe ulice mają mało neonów, a etap nie dodaje nowych.
- **Drzwi z 15 m** na deptaku i w bloku: rama 0,34 → 0,20 i 0,39 → 0,25. Rama ma tam 2 piksele i przykrywa ją kreska. Skrzydło odcina się od ściany lepiej niż dziś.
- **Hełm Bramy Krakowskiej:** mrok zabiera 4% kontrastu względem P1, ale samo P1 zabrało wcześniej 45%, więc wobec gry bez parametru limit 20% jest przekroczony. Na zdjęciu hełm jest czytelny.

## Sprawdzone
- Test pada bez zmiany i przechodzi z nią. Mutacje: stałe wyglądu z obu stron i 25 z 25 mutacji podpięcia padają.
- `pnpm gates`: wszystkie lokalne bramki zielone, złoty hash bez zmian. Pełne testy pakietów robi CI.
- `e2e/npr-perf.spec.ts`: trzy migawki NPR bez parametru bez zmian, budżety scen w limicie. Pierwszy przebieg (load 4,6 na starcie) dał 13 z 16, trzy testy przekroczyły limit 90 s przed porównaniem obrazu. Powtórzone przeszły, klatka odniesienia dopiero przy load 3,4.

## Nie sprawdzone
- Prawdziwy telefon i niska jakość na urządzeniu. Czas procesora mierzony tylko przy zmiennym obciążeniu maszyny.
- Kadry z nadbudowami z P3b: powtórzyć po jego scaleniu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
