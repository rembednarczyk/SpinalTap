**Dla gracza.** Na zboczach ziemia nie przykrywa stopni, szerokie schody mają równe stopnie na całej szerokości, na zakrętach są podesty, a latarnia przy schodach zamkowych stoi obok biegu.

**Jak.** Grunt pod biegiem jest poziomy w poprzek (`step-bands.ts`), na zakręcie jest podest (`step-landings.ts`). Pasy czytają grunt na jednej osi. Latarnia nie staje w pasie schodów ani 2,5 m za nim. Dziurę pod niższym rogiem biegu zamyka ścianka.

**Dowód.** Stopnie pod ziemią: 0,025% powierzchni, nierówne styki 0 z 4568. Przechodnie: 24 z 24 przejść, main 22; policjant 10, main 9. `pnpm dowod` dla trzech ID: pada bez zmiany, przechodzi z nią. Mutacje: przeżywają tylko równoważne.

**Złote ślady.** 11 scen do wpisania, do czasu niezależnej kontroli CI jest na nich czerwone. Rusza się zaokrąglenie wysokości auta (7e-15 m) i numery rekwizytów po jednej usuniętej latarni. Tory jazdy i patrole te same.

**Do oceny.** Baza skanu: 6 nowych miejsc, 2 stare zniknęły. Przy (-232; -19) stopień stoi 0,67 m nad ziemią po niższej stronie, bo grunt trzyma tam ścieżkę drożną. Na bokach zakrętów zygzaka (757; -149) zostały progi do 0,27 m na 0,1 m. Ogrodzenie zygzaka zeszło niżej razem z gruntem.

**Nie sprawdzono.** Trójkąty na telefonie (`phone-low`) policzy e2e w CI. Teren czeka na kuratora topografii.
