# fix: przewrót na styku z ciosem, chwytem, twardym lądowaniem i potrąceniem

Naprawia: G-2300, G-2301, G-2302, G-2303.

- **Chwyt (G-2302).** W przewrocie i w ogłuszeniu nie ma chwytu ani jego podpowiedzi; wracają od pierwszego kroku po nich. W wolniejszym chodzie po twardym lądowaniu chwyt działa jak dotąd.
- **Twarde lądowanie (G-2303).** Najniższy staw był 0,13 m pod ziemią u Seki i do 0,46 m u gangera, teraz do 0,02 m. Największy ruch głowy i bioder w klatce: Seki 0,20 -> 0,11 m, ganger 0,34 -> 0,13 m. Ramiona Seki odchylają się przy tym do 26° inaczej niż dotąd (do decyzji użytkownika).
- **Cios (G-2301).** Zaczęty w klatce, w której przewrót się urywa, przerzucał głowę do 0,49 m (60 kl./s) i 1,00 m (30 kl./s), teraz do 0,15 i 0,25 m. Chwila trafienia bez zmian. Trafiona w takim ciosie też wstaje bez skoku.
- **Potrącenie (G-2300).** W klatce uderzenia ciało w osłonie przesuwało się o 0,57 m, teraz do 0,05 m, także gdy uderzenie zabija albo ciało się w tej klatce obraca. Dalej do 0,04 m na klatkę więcej niż ze stania, czubek buta do 5 cm pod ziemią.

Test „at once to a blow” z #2240 żądał skoku z G-2301; zastępuje go `roll-blow.test.ts`.

Dowód: `takedown-roll`, `roll-landing`, `roll-blow`, `struck-cover`. Pomiary „przed”: `S/przewrot-probe1.txt`, `przewrot-probe5b.txt`, `przewrot-blows0.txt`, `przewrot-struck0.txt`.

Nie sprawdzono: obrazu w grze, schodów i ściany, modeli z generatora, złotych śladów (liczy CI).
