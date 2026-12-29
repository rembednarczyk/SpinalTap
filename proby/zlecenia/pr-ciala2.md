Naprawia: G-2195, G-2194

Część G-2193: skóra leżącego na ziemi. Zostają: lewa dłoń ogłuszonego przy biodrze u szerokich postaci (12 z 39, kciuk do 8,5 cm w ziemi; poza rąk wymaga zgody użytkownika) oraz spódnice i włosy na sprężynach.

**Dla gracza**
- Zabity w locie: ciało w symulacji opadało już wcześniej, ale łup w ciele i upuszczona broń zostawały na wysokości trafienia. Teraz leżą tam, gdzie ciało. Rysunek idzie za ciałem symulacji, więc zabity na ławce leży na ławce, nie na ulicy pod nią.
- Zabity w trakcie powalenia układa się poza ścianą, tą samą sondą co upadek z miejsca.
- Leżący zabici i ogłuszeni: najniższy punkt skóry od -3 do +3 cm od ziemi (poza lewą dłonią ogłuszonych); przedtem od -12 do +8 cm.

**Dowód**
- `corpse-in-air.test.ts`, `death-drop.test.ts`, `death-walls.test.ts`: `pnpm dowod` pada bez zmiany, przechodzi z nią.
- `lying-skin.test.ts`: 10 postaci × 5 sposobów leżenia; pada, gdy podniesienie wyłączyć (mutacja „leżący bez podniesienia”).
- `death-drop.test.ts`: ciało symulacji w teście teraz spada, jak w grze (wcześniej stało w powietrzu); progi bez zmian.

**Nie sprawdzono**: podglądu na żywo i zdjęć, ciał fabularnych wracających z kaflem.

Schemat zapisu bez zmian.
