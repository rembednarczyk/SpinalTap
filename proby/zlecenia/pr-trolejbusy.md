Trolejbusy jadą dalej, zamiast stać na końcu trasy w pasie aut, a auto dostawcze odjeżdża od ludzi za sobą (G-2326, G-1638, G-2325).

## Zmiany
- **Al. Tysiąclecia na zachód** skręca w prawo w linię Lubartowskiej na północ, łukiem od 8 m.
- **Al. Unii Lubelskiej** jedzie wschodnią stroną ronda Dmowskiego w Lwowską, do krawędzi mapy, pod przewodami z OSM.
- **Auto dostawcze** nie staje dla kogoś za swoją tylną ścianą. Gdy stoi na dobre, ludzie dalej je obchodzą.

Liczba trolejbusów bez zmian (16), zmieniły się 2 trasy ze 129.

## Dowód
- 7 końców tras z najechaniami, po 3 ziarna: 20 → 1, na trolejbus stojący na końcu trasy 20 → 0 (`S/trolejbusy/przed.txt`, `po1.txt`). Wszystkie 41 końców: 20 → 1 w 123 przebiegach (`po41.txt`).
- Grodzka, ziarno 42: auto przejeżdża 12 m w 13,7 s, wcześniej 9,8 m w 90 s (`tyl-przed.txt`, `tyl-po.txt`).
- Przebieg nowych odcinków wobec OSM: `kurator.txt`.

## Do decyzji
- **Złote ślady:** 6 z 23 scen `traffic-golden` zmienia się, więc ten test pada do czasu wpisania wartości. Lista i przyczyny: `S/trolejbusy/slady.txt`.
- **G-2327 zostaje otwarty:** najechania na rondzie 36 → 0, ale zator ponad 40 s jest nadal w 5 z 14 ziaren. Przyczyna to krąg trzech czekających na wlocie al. Tysiąclecia (`g2327.txt`); potrzebna reguła pierwszeństwa na rondzie.

## Nie sprawdzono
- e2e i wyglądu w grze.
- Jednego najechania auta na trolejbus na przystanku na al. Tysiąclecia, (704; 348).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
