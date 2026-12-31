**Dla gracza:** przewrót przerwany w połowie (zejście z krawędzi, dojście do auta, skok zaraz po twardym lądowaniu) przechodzi do następnego ruchu, zamiast przeskoczyć w jednej klatce. Tak samo strzelec za osłoną, gdy zawraca w pół drogi albo zostaje w niej złapany lub ogłuszony.

**Najdalszy ruch głowy na klatkę, przed i po** (Seki, ganger, policjant; pełny ruch i `?ruch=dawny`):
- G-2273, zejście z krawędzi: 0,61 → 0,11 m (60 kl./s), 0,62 → 0,23 m (30 kl./s); cały przewrót ma 0,14 i 0,29.
- Skok z przewrotu po lądowaniu: 1,39 → 0,24 m (60 kl./s).
- G-1387, zawrót przed końcem wejścia (30 kl./s): 0,13 → 0,10 m. Dawne 0,68 m usunął już G-2062.
- G-1388, osłona znika (30 kl./s): 0,73 → 0,09 m; ogłuszenie 0,56 → 0,08, chwyt 0,54 → 0,13.

Wczytanie zapisu i przeniesienie w trakcie przewrotu o ponad 2 m zostają natychmiastowe. Sim, zapis i złote ślady bez zmian.

**Dowód:** testy `roll-cut`, `roll-arms`, `cover-turned`; mutacje `docs/mutacje/oslona-ruch.json`; film w S/pm/oslona-ruch/przed-po.mp4. Nowy czas zamiast dawnego skoku: `full-motion-cuts` (biodra), `cover-boots` (stopy w 0,4 s).

**Poza celem 0,1 m:** 30 kl./s z głową w dół (niżej trzeba by ok. 1 s przejścia), pełne wejście za osłonę (0,15-0,19 m, wygląd klipu), potrącenie autem w osłonie (0,57 m). Przedramię gangera wchodzi w ciało do 3 cm na klatkę lub dwie, a z bronią w dłoni dłoń albo przedramię Seki do ok. 4 cm przez ułamek sekundy (na main w tych samych przejściach zwykle do 1 cm).
**Nie sprawdzono:** samej broni względem ciała, wsiadania do auta stojącego tuż obok (sprawdzone tylko dojście) i osobno kosztu klatki. E2E zielone w CI.
