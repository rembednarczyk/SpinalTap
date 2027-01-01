# fix: przewrót na styku z ciosem, chwytem, twardym lądowaniem i potrąceniem

Naprawia: G-2300, G-2301, G-2302, G-2303.

- **Chwyt (G-2302).** W przewrocie i w ogłuszeniu nie ma podpowiedzi chwytu ani chwytu; od pierwszego kroku po nich są. W wolniejszym chodzie po twardym lądowaniu chwyt działa jak dotąd, tak samo jak cios.
- **Twarde lądowanie (G-2303).** Najniższy staw był 0,13 m pod ziemią u Seki i do 0,46 m u gangera, teraz najwyżej 0,02 m. Największy ruch głowy i bioder w klatce po zwolnieniu: Seki 0,20 -> 0,11 m, ganger 0,34 -> 0,13 m. Ręce nadal są z biegu, ale leżą na tułowiu z klipu, więc ramiona Seki odchylają się do 26° inaczej niż dotąd.
- **Cios (G-2301).** Gracz może zacząć cios dokładnie w klatce, w której przewrót się urywa. Głowa szła wtedy do 0,49 m na klatkę (60 kl./s) i 1,00 m (30 kl./s), teraz do 0,15 i 0,25 m razem z ruchem samego ciosu. Czas i chwila trafienia bez zmian; gdy głowa jest w dole, cios trafia, zanim postać wstanie.
- **Potrącenie (G-2300).** W klatce uderzenia ciało w osłonie przesuwało się o 0,57 m, teraz do 0,05 m. W pierwszych klatkach lotu jest do 0,04 m na klatkę więcej niż u potrąconego na stojąco, a czubek buta schodzi do 5 cm pod ziemię.

Test „at once to a blow” z #2240 żądał skoku z G-2301; zastępuje go `roll-blow.test.ts`.

Dowód: `takedown-roll`, `roll-landing`, `roll-blow`, `struck-cover`. Pomiary „przed”: `S/przewrot-probe1.txt`, `przewrot-probe5b.txt`, `przewrot-blows0.txt`, `przewrot-struck0.txt`.

Nie sprawdzono: obrazu w przeglądarce i na arenie, schodów i ściany, modeli z generatora, złotych śladów lokalnie (liczy CI).
