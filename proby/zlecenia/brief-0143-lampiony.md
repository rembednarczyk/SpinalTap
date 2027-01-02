# ADR-0143, lampiony na deptaku i ich odbicia w mokrym bruku
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md. Kod: `packages/engine/src/renderer/mapcity/{street-lanterns,lantern-shader,neon-curtain}.ts`, `packages/engine/src/npr/wet-mirror{,-pass}.ts`. Rejestr (docs/glitches.md, tylko czytać): G-2152, G-2223, G-2214.

## Cel
Lampiony wyglądają na każdej wysokości kamery i o każdej porze tak dobrze, jak w przyjętym kadrze. To dopracowanie przyjętego wyglądu, bez nowych lamp i bez nowego stylu.

## Lista (sprawdź na dzisiejszym main, czy wada jeszcze jest; gdy nie, napisz i pomiń)
1. G-2152, najważniejsze: przy kamerze pochylonej o 14-22 stopni odbicia lampionów i kurtyn gasną do gładkiego fioletu, a z lewej widać jasne skośne strzępy. Kierunek z oceny: siła odbicia do 0 na ostatnich 15 % wysokości kadru źródła, a w to miejsce smuga w barwie źródła o sile co najmniej 0,4. Linia `leaves.x` w `wet-mirror.ts` nie ma testu i daje fałszywe próbki przy ścianie 3 m od oka.
2. G-2223: kabel przechodzi przez szyję i dłoń muralu z 15 m od wschodu. Muralu nie przesuwaj.
3. G-2214: koniec kabla zaczepia o róg szyldu NEON KOI (zwykły wygląd i full bez elewacji).
4. Najniższe kable x 346-369 wyżej o 0,4-0,6 m; dwa sznury sprzed szyldu CEBULARZ przesunięte tak, by napis był czytelny.
5. Lampion w dzień i w południe jest za ciemny: wartości startowe z oceny dzień 0,52 -> 0,62, południe 0,15 -> 0,35, `ember.white` 0,5 -> 0,65, `frameless` [8,17] -> [11,22]. Zdecyduj na zdjęciach.

Poza porcją: kolizja masztu (G-2112), nowe lampiony, mgła, ściany, niebo, drzewa. Podłoże zostaje przy przyjętym mroku.

## Przyjęcie
- Odbicia: seria pochyleń 5, 10, 14, 18, 22, 30 stopni, przed i po, bez zaniku i bez strzępów; w obrocie i w marszu nic nie miga (film 3 s).
- Migotanie w kadrze `mega` do 0,40 % (dziś 0,397): nie pogarszaj.
- Kable nie przecinają murali, szyldów ani okien kadrów z listy; mocowanie ma oba końce.
- Koszt na `low` i `high` podany, przyrost do 0,5 %; trójkąty bez wzrostu. Limity i budżety testów zostają.

## Kadry
Arkusz przed | po: pochylenia 14, 18 i 22 w deszczu nocą, mural z 15 m, CEBULARZ, NEON KOI, deptak w dzień i w południe, jeden kadr na `low`. Całe kadry, bez wycinków.

## Kolizje i maszyna
Równolegle: #2273 (`npr/fewer-pixels.ts`, `grading.ts`, `line-art.ts`, `stage.ts`), wady cieniowania (`toon-shader*`, `outline`, `fringe-shade`), kucanie (`clips/*`), ciało Seki. Omijaj te pliki. Jedna przeglądarka naraz, VITEST_MAX_WORKERS=1, dysku ok. 5 GB: `dist` i klatki usuwaj po sobie. Nie pushujesz: zdjęcia rób lokalnie `pnpm podglad` (S/podglad-zywo.md), najpierw dwa kadry do wyboru liczb, pełną serię raz na końcu.
