Naprawia: G-2300, G-2301, G-2302.

- **Chwyt (G-2302).** W przewrocie i w ogłuszeniu nie ma chwytu ani jego podpowiedzi; wracają od pierwszego kroku po nich. W wolniejszym chodzie po twardym lądowaniu chwyt działa jak dotąd.
- **Cios (G-2301).** Zaczęty w klatce, w której przewrót się urywa, przerzucał głowę albo biodra o ponad 0,6 m (60 kl./s, kopnięcie) i do 1,00 m (30 kl./s), teraz do 0,15 i 0,25 m. Chwila trafienia bez zmian. Trafiona w takim ciosie też wstaje bez skoku.
- **Potrącenie (G-2300).** W klatce uderzenia ciało w osłonie przesuwało się o 0,57 m, teraz do 0,05 m, także gdy uderzenie zabija albo ciało się w tej klatce obraca. Dalej do 0,04 m na klatkę więcej niż ze stania, czubek buta do 5 cm pod ziemią.

Twarde lądowanie z przewrotem (G-2303) wyjęte: zmienia ruch ramion, więc czeka na decyzję użytkownika na gałęzi `fix/ladowanie-przewrot`.

Test „at once to a blow” z #2240 żądał skoku z G-2301; zastępuje go `roll-blow.test.ts`.

Dowód: `takedown-roll`, `roll-blow` i `struck-cover` padają bez zmiany i przechodzą z nią. Niezależna kontrola sprawdziła w symulacji areny przewrót przy krawędzi, na schodach i przy ścianie, a po nim cios, strzał, osłonę, skok i chwyt.

Nie sprawdzono: obrazu w pełnej grze, modeli z generatora poza jednym.
