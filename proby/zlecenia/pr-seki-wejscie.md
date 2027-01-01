# feat: nowa Seki wchodzi do gry (ADR-0132 E8s)

Seki ma nowy model według wzoru użytkownika: bob, twarz z szarymi oczami, wszczepy na głowie, krtani i karku, szerokie spodnie z ochraniaczami i nowe buty. Stara Seki wychodzi z gry w całości, razem z ikoną aplikacji. Mori po przebudzeniu mówi o trzech parach portów, płycie na krtani i czujnikach nad uszami.

Dla gracza zmienia się też:
- włosy w biegu unoszą się łagodniej, a na karku widać porty;
- kurtka Hebi nie wpuszcza bluzy, paska ani spodni, kołnierz bluzy znika pod nią cały;
- kamizelka balistyczna to osobna bryła z płytami i taśmami;
- długa broń przy biodrze omija klatkę piersiową, ręce wiszą obok szerokich spodni.

Zapis bez zmian (schemat 70), złoty hash bez zmian.

**Dowód.** Testy progów z obu stron: `garment-opening.test.ts`, `garment-assets.test.ts`, `chest-stock.test.ts`, `seki-trousers.test.ts`. Mutacje: `docs/mutacje/adr0132-e8s-wejscie.json`. <WYNIK MUTACJI I BRAMEK DO WPISANIA>

**Limity testów rąk** są jak na main: ubranie Seki wgniata się pod ręką w każdej pozie. Czerwone zostają dwa przypadki `arm-limp` (utykanie 2,45 i 2,65 m/s): lewa dłoń 61 i 64 mm od spodni przy limicie 57.

**Nie sprawdzono.** Prawdziwy telefon; gangerzy w Hebi w grze przed i po; czarne kropki na rękawach Hebi zostają.
