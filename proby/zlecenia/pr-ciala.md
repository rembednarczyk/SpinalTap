Naprawia: G-1152, G-481, G-1301, G-2155, G-2160
Część G-1169: po otwarciu strony od nowa zwłoki leżą w ostatniej klatce klipu „Death”. G-1153 (stopy suną w upadku) wyjęty, wraca do rejestru.

- Golenie i buty zabitego leżą na ziemi (były do 17 cm pod nią).
- Ręka nie przechodzi przez udo przez 0,25 s po strzale: 0–1 mm, było do 105 mm.
- Ciało obraca się i odsuwa od ścian i krawędzi dachu; zabity w skoku spada na grunt.
- Broń leży tam, gdzie upadła, a zwłoki po powrocie kawałka mapy tak, jak leżały.

Tylko `packages/engine`; złote hashe bez zmian.

**Dowód:** te same 840 upadków przed i po (10 postaci, trzy strzały, stanie, chód, bieg, 30/60/120 kl./s), `ciala3/baza*.jsonl` i `bez*.jsonl`; na ostatnim commicie powtórzone 90 (`final60.jsonl`). Testy patrzą na dłonie i nogi przez cały upadek.

**Ograniczenia**
- Później dłoń bywa w spódnicy do 7 cm, jak przed zmianą (w 2 próbach o 7 mm głębiej). Hana w biegu: raz 21 mm zaraz po strzale. Po strzale z tyłu nogi Ume mijają się o 9–10 cm (było 11), a dziecka (Hina) o 6,6 cm (było 10; po strzale w głowę 6,6 cm już przed zmianą).
- Na samym narożniku dachu (0,25 m od obu krawędzi) kończyna wystaje do 0,7 m (przed zmianą do 1,4 m), a 0,15 m od prostej krawędzi do 0,27 m (przed zmianą do 1,5 m).
- Ogłuszony przy krawędzi dachu i w rogu też układa się inaczej: nie wystaje już za krawędź (przed zmianą do 0,5 m), a w rogu wchodzi w ścianę do 6 cm zamiast 21.

**Nie sprawdzono:** przeglądarki z GPU i telefonu. E2e i testy pakietów przeszły w CI na 38489f6be.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
