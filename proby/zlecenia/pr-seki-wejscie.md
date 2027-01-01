# feat: nowa Seki wchodzi do gry (ADR-0132 E8s)

Seki ma nowy model według wzoru użytkownika: bob, twarz z szarymi oczami, wszczepy na głowie, krtani i karku, szerokie spodnie z ochraniaczami i nowe buty. Stara Seki wychodzi z gry w całości, razem z ikoną. Mori po przebudzeniu mówi o trzech parach portów, płycie na krtani i czujnikach nad uszami.

Dla gracza zmienia się też:
- włosy w biegu unoszą się łagodniej i widać porty na karku;
- kamizelka balistyczna to osobna bryła z płytami i taśmami;
- ubranie Seki wgniata się pod ręką, a długa broń przy biodrze omija klatkę piersiową.

Zapis (schemat 70) i złoty hash bez zmian.

**Koszt** (ta sama ulica, main i gałąź na przemian): wywołania 417 → 401, trójkąty 4,90 → 4,87 mln, tekstury 346 → 320, czas klatki bez różnicy większej niż szum.

**Dowód.** Własna lista mutacji: 60 z 60 w ostatniej rundzie (przebiegi 53113588279 i 53117173443), typy i lint: 0 błędów. Migawki Rynku wymienione, zmienia się w nich tylko Seki.

**Czerwone:** `arm-limp` Seki, lewa dłoń od spodni przy utykaniu 2,45 i 2,65 m/s: 60,5 i 64,3 mm przy limicie 57.

**Luźniejsze niż na main, do zgody:** `garment-assets` (0,97 zamiast 0,99), `fpp-hands` (dłoń od 300 punktów zamiast 500, 2 siatki zamiast 1), `model-textures` (ponad 4 tekstury zamiast ponad 5), `arm-flung` (dłonie z karabinem do 8 cm dalej).

**Zostaje:** w kurtce Hebi czarne kropki i kreska pod pachą w sprincie. **Nie sprawdzono:** prawdziwy telefon.
