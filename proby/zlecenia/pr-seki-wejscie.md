# feat: nowa Seki wchodzi do gry (ADR-0132 E8s)

Seki ma nowy model według wzoru użytkownika: bob, twarz z szarymi oczami, wszczepy na głowie, krtani i karku, szerokie spodnie z ochraniaczami i nowe buty. Stara Seki wychodzi z gry w całości, razem z ikoną aplikacji. Mori po przebudzeniu mówi o trzech parach portów, płycie na krtani i czujnikach nad uszami.

Dla gracza zmienia się też:
- włosy w biegu unoszą się łagodniej, a na karku widać porty;
- kurtka Hebi nie wpuszcza bluzy, paska ani spodni, kołnierz bluzy znika pod nią cały;
- kamizelka balistyczna to osobna bryła z płytami i taśmami;
- długa broń przy biodrze omija klatkę piersiową, ręce wiszą obok szerokich spodni.

Zapis bez zmian (schemat 70), złoty hash bez zmian.

**Dowód.** Testy progów z obu stron: `garment-opening.test.ts`, `garment-assets.test.ts`, `chest-stock.test.ts`, `seki-trousers.test.ts`. Mutacje: `docs/mutacje/adr0132-e8s-wejscie.json`. <WYNIK MUTACJI I BRAMEK DO WPISANIA>

**Do decyzji przed scaleniem.** Część limitów w testach rąk Seki jest wyższa niż na main (spodnie zamiast spódnicy, szersze barki): przeładowanie w truchcie 20 na 32 mm, dłonie nad udami w siadzie 55 na 68 mm, ramię rannej 4 na 8°, przedramię w Hebi 5,5 na 7,5 mm i u rannej 5,5 na 8 mm, dłoń w nogawce przy utykaniu 6 na 8 mm, utykanie i marsz w `arm-jog` i `arm-limp`. `arm-close` „seki standing” pada: ramię 11,9° przy limicie 11°.

**Nie sprawdzono.** Prawdziwy telefon; gangerzy w Hebi w grze przed i po; czarne kropki na rękawach Hebi zostają.
