Naprawia: G-2195, G-2194

Część G-2193: skóra leżącego na ziemi. Zostają: lewa dłoń ogłuszonego (12 z 39 postaci, do 8,5 cm w ziemi; poza rąk wymaga zgody użytkownika), spódnice i włosy na sprężynach, plecak leżącego na plecach (Hina, do 12 cm).

**Dla gracza**
- Zabity w locie: łup i broń leżą tam, gdzie ciało, a nie na wysokości trafienia. Rysunek idzie za ciałem symulacji, więc zabity na ławce leży na ławce.
- Zabity w trakcie powalenia układa się poza ścianą, tą samą sondą co upadek z miejsca.
- Leżący zabici i ogłuszeni: najniższy punkt skóry od -3 do +2 cm od ziemi (poza lewą dłonią ogłuszonych); przedtem od -12 do +8 cm. Ogłuszony ma tułów wyżej o 4,6°, mocniej zgięte lewe kolano i buty wzdłuż ziemi.

**Dowód**
- `corpse-in-air`, `death-drop`, `death-walls`, `lying-skin` (10 postaci × 5 sposobów leżenia): `pnpm dowod` pada bez zmiany, przechodzi z nią.
- Mutacje na GitHubie (`docs/mutacje/ciala-reszta.json`, `--auto-linie --auto-progi`): 81 z 85 zgodnych w ostatnim przebiegu, 4 pozostałe zamknięte testami (4 z 4 lokalnie).
- `pnpm gates`: 7 z 7 OK, złote hashe bez zmian.
- Pasek z areny obejrzany: trzech Hebi (zabity strzałem, ogłuszony, zabity w trakcie powalenia) leży na ziemi.
- `death-drop.test.ts`: ciało symulacji w teście teraz spada, jak w grze; progi bez zmian.

**Nie sprawdzono**: wyglądu innych postaci niż Hebi, ciał fabularnych wracających z kaflem, e2e.

Schemat zapisu bez zmian.
