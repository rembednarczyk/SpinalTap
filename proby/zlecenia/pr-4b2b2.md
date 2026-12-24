**W grze**
- Za myjnią, na Rynku i przy Dworcu jeden członek grupy to teraz `hebi_thug`: bije się na pięści. Liczba osób bez zmian (28).
- Raz na walkę, 2-6 m od Seki, staje na 1,5 s i mówi „No chodź. Bez zabawek.” / „Come on then. No toys.” z gestem „Taunt”.
- Przerywa mu to cios, strzał, jego garda i ogłuszenie. Gdy Seki wejdzie w zasięg pięści, bije zamiast mówić dalej.
- Po wczytaniu w trakcie walki zaczepka się nie powtarza. Zapis bez zmian; w starym zapisie ten członek grupy wczytuje się jako osiłek, tak samo ranny jak był (50/109 PŻ daje 56/122).

**Kontrakt**
- `NpcReaction` ma `"taunt"`. Port renderera bez zmian: gest idzie istniejącym efektem `talk`, a NPC, który mówi z podniesionymi pięściami, gra „Taunt”.

**Obraz**
- Niższa stopa 0-1,5 cm nad ziemią, staw najwyżej 15 cm na klatkę, także przy przerwaniu ogłuszeniem, strzałem, gardą i ruszeniem.
- Osiłek zatrzymany z biegu przechodzi z ostatniej pozy; bez tego kostka skakała do 61 cm w klatce.
- Poza walką osiłek ma ręce opuszczone, pięści podnosi dopiero w walce; na pierwszym zrzucie z Rynku chodził w gardzie boksera.

**Trudność** (Rynek, poziom 1, ziarna 1-5, próg 60 PŻ)
- Cios co 0,7 s bez gardy: mediana 26 PŻ, 5 z 5 wygranych. Co 0,35 s: 13 PŻ.
- Cios co 1 s bez gardy: mediana 91 PŻ i 2 przegrane z 5. Z gardą na jego zamach: 35 PŻ.
- Kontrola: przy ciosie co 0,8 s mediana 65 PŻ, 4 z 5 wygranych. Liczby osiłka zostają (tryb nocny): wolny rytm bez gardy ma boleć. Gdyby był za trudny, propozycje: przerwa między jego ciosami 0,45 s albo mniej PŻ (dziś 90).

**Znane**
- Zwykły prosty NPC przenosi pięść o 16 cm w jednej klatce, kopnięcie o 23 cm, tak samo na main. Zaczepka tego nie zmienia.
- Każda postać zatrzymana z biegu poza zaczepką dalej przeskakuje nogami w jednej klatce, tak samo na main.

**Sprawdzone**
- `pnpm dowod` (3 pliki testów, 6 plików src): pada bez zmiany, przechodzi z nią.
- Mutacje `docs/mutacje/adr0125-4b2b2.json`: każda z 40 pada (pierwszy przebieg 32 z 37, po dopisaniu testów powtórzone 5 ocalałych i 2 nowe).
- `pnpm gates` na HEAD po scaleniu #2063: zielone, padło 0 z 7 (test:rerun zostaje dla CI), złoty hash bez zmian.
- Zrzuty z gry z trzech miejsc i arkusze zaczepki obejrzane. Bez próby na telefonie; napisu zaczepki na zrzutach nie widać, pilnuje go test sesji.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
