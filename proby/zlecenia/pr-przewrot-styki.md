# fix: przewrót na styku z ciosem, chwytem, twardym lądowaniem i potrąceniem

Naprawia: G-2300, G-2301, G-2302, G-2303.

- **Chwyt (G-2302).** W przewrocie i w ogłuszeniu nie ma chwytu ani jego podpowiedzi; wracają od pierwszego kroku po nich. W wolniejszym chodzie po twardym lądowaniu chwyt działa jak dotąd.
- **Twarde lądowanie (G-2303).** W biegu po płaskim ramię wchodziło Seki 0,17 m w ziemię, teraz nic nie wchodzi. Największy ruch głowy i bioder w klatce po lądowaniu: 0,18 -> 0,12 m (60 kl./s), 0,40 -> 0,25 m (30 kl./s). Nie ma podskoku przed przewrotem, także przy 120 kl./s. Ramiona w przewrocie układają się inaczej niż dotąd (do decyzji użytkownika).
- **Cios (G-2301).** Zaczęty w klatce, w której przewrót się urywa, przerzucał głowę do 0,49 m (60 kl./s) i 1,00 m (30 kl./s), teraz do 0,15 i 0,25 m. Chwila trafienia bez zmian. Trafiona w takim ciosie też wstaje bez skoku.
- **Potrącenie (G-2300).** W klatce uderzenia ciało w osłonie przesuwało się o 0,57 m, teraz do 0,05 m, także gdy uderzenie zabija albo ciało się w tej klatce obraca. Dalej do 0,04 m na klatkę więcej niż ze stania, czubek buta do 5 cm pod ziemią.

Test „at once to a blow” z #2240 żądał skoku z G-2301; zastępuje go `roll-blow.test.ts`.

Dowód: `takedown-roll`, `roll-landing`, `roll-blow`, `struck-cover`. Pomiary „przed”: `S/przewrot-probe1.txt`, `przewrot-probe5b.txt`, `przewrot-blows0.txt`, `przewrot-struck0.txt`, lądowanie w symulacji: `v-prz/sim-przed.txt`, `przewrot-r2-sim.txt`.

Nie sprawdzono: obrazu w grze, modeli z generatora, złotych śladów (liczy CI). Na schodach palce stopy nadal wchodzą w stopień, po lądowaniu do 0,26 m (osobny wpis w rejestrze).
