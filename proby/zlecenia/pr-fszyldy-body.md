**Dla gracza, z `?look=full`:** na Krakowskiem od kliniki po wylot deptaka wisi 19 pionowych neonowych szyldów po obu stronach, z własnym światłem i poświatą na murze. Litery NEON KOI są grubsze, a widziane z ponad 15 m rosną do 17 cm. Kurtyny w głębi mają też zieleń i magentę, na telefonie rysuje je po jednej płaszczyźnie z prętami.

**Także bez parametru (zwykłe błędy):** butla przy RAMEN i torba Ume nie świecą, płotek ogródka jest stonowany, tablica lokalu nie wystaje spod neonu RAMEN. Hologram 24 H z rogu kliniki znika tylko z `look=full`.

**Dowód:**
- arkusz wzór | przyjęty | po poprawkach: `S/pm/fszyldy/ark-koniec.png`
- testy: `street-blades`, `rod-sheets`, `plate-room`, `street-trifles`, `koi-far-tube`, `koi-sign`, `neon-curtain`, `facade2077-cell`
- mutacje: `docs/mutacje/adr0143-fragment-szyldy.json`, drugi przebieg `S/fszyldy-mut2`: wszystkie z listy padają; z automatycznych zostają trzy bez skutku dla gracza (dwa numery rozpoznawcze czytane z tej samej stałej po obu stronach i kolejność wtyczki)
- koszt (`S/pm/fszyldy/ci6`): komputer: wywołania bez zmian (196, 379, 417), trójkąty +1,4 tys. przy 4,8-7,1 mln; telefon: +1,3 do +2,8 tys. trójkątów przy 0,9-1,2 mln i **o jedno wywołanie więcej w kadrze ulica-wsch (259 -> 260)**: nowych siatek miasta nie ma, a płachty kurtyn poszerzają pudełka istniejących, więc w innych miejscach ulicy bywa +1, wyjątkowo +2 (model z pudełek siatek); czas klatki w granicach rozrzutu. Pomiar z `look=full,elewacje`

**Nie sprawdzono:** prawdziwego telefonu ani karty graficznej (zdjęcia i czasy z renderera programowego). Pełne e2e przeszło w CI na 270e4073b, wzorce obrazu bez zmian. Pod samym `look=full` planista dronów nie zna jeszcze nowych kurtyn; dziś tory przy ulicy mijają pręty o ponad 2 m.

