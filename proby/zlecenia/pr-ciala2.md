Naprawia: G-2195, G-2194

Część G-2193: skóra leżącego na ziemi. Zostają: lewa dłoń ogłuszonego (12 z 39 postaci, do 8,5 cm w ziemi; poza rąk wymaga zgody użytkownika), a u Goro i Sabu także prawa (do 5,2 cm), spódnice i włosy na sprężynach, plecak leżącego na plecach (Hina, do 12 cm); przechodnie bez własnego wiersza w tabeli podniesień (ogłuszony do 5,2 cm w ziemi, zabity od tyłu do 3,6 cm, bez lewej dłoni, zabity w trakcie powalenia do 11 cm; nie gorzej niż dotąd); u ogłuszonych Kiku i Sachiko lewy but wisi 4 cm.

**Dla gracza**
- Zabity w locie: łup i broń leżą tam, gdzie ciało, a nie na wysokości trafienia. Rysunek idzie za ciałem symulacji, więc zabity na ławce leży na ławce.
- Zabity w trakcie powalenia układa się poza ścianą, tą samą sondą co upadek z miejsca.
- Leżące postacie z nazwą (zabite i ogłuszone): najniższy punkt skóry od -3 do +2 cm od ziemi (poza dłońmi ogłuszonych); przedtem od -12 do +8 cm. Ogłuszony ma tułów wyżej o 4,6°, mocniej zgięte lewe kolano i buty wzdłuż ziemi.

**Dowód**
- `corpse-in-air`, `death-drop`, `death-walls`, `lying-skin` (10 postaci × 5 sposobów leżenia): `pnpm dowod` pada bez zmiany, przechodzi z nią.
- Mutacje na GitHubie (`docs/mutacje/ciala-reszta.json`, `--auto-linie --auto-progi`): 81 z 85 zgodnych w ostatnim przebiegu, 4 pozostałe zamknięte testami (4 z 4 lokalnie).
- `pnpm gates`: 7 z 7 OK, złote hashe bez zmian. `tools/map-przelicz` `tables.test.ts` zna nową tablicę (na b423dfae0 padał w CI).
- E2E w CI na b423dfae0: 5 z 5 części zielone.
- Pasek z areny obejrzany: trzech Hebi leży na ziemi.

**Sprawdziła kontrola**: Oyaji zabity w locie, zapisany albo uśpiony z kaflem w połowie lotu, ląduje na podłodze (12 prób z 12); kadr z areny z sześcioma innymi postaciami niż Hebi. **Nie sprawdzono**: innych postaci fabularnych wracających z kaflem, leżenia na pochyłym terenie w obrazie.

Schemat zapisu bez zmian.
